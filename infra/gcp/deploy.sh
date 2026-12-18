#!/usr/bin/env bash
# Despliega Mensualia en Cloud Run. El MISMO script sirve desde tu equipo y desde GitHub Actions.
#
# Desde tu equipo:   infra/gcp/deploy.sh --build [--seed]
#   Construye las imágenes en Cloud Build con el commit actual y despliega.
# Desde GitHub:      deploy-env.yml lo llama con IMAGE_TAG (las imágenes ya las construyó deploy.yml).
#
#   --build  construye y publica las imágenes en Artifact Registry (Cloud Build, en Google).
#   --seed   carga los datos de la demo (Gym DevFest). Solo la primera vez o tras reiniciar la base.
#
# Orden: migraciones (job) -> API (privada) -> panel (público). Las claves viven en Secret Manager:
# este script no las lee ni las imprime, solo le dice a Cloud Run qué secreto montar.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)

build=false
seed=false
for arg in "$@"; do
  case "$arg" in
    --build) build=true ;;
    --seed) seed=true ;;
    *) echo "Opción desconocida: $arg" >&2; exit 2 ;;
  esac
done

PROJECT=${GCP_PROJECT:-mensualia-demo}
REGION=${GCP_REGION:-us-east1}
SQL=${GCP_SQL_INSTANCE:-mensualia}
BUSINESS_SLUG=${BUSINESS_SLUG:-gym-devfest}
# El sitio y el panel son de UN negocio: el servicio lleva su slug (gym-devfest-….run.app).
# La API y la base son de Mensualia y sirven a todos los negocios.
SITE_SERVICE=$BUSINESS_SLUG
IMAGE_REPO=${IMAGE_REPO:-$REGION-docker.pkg.dev/$PROJECT/mensualia}

if [ -z "${IMAGE_TAG:-}" ]; then
  if [ -n "$(git -C "$ROOT" status --porcelain)" ]; then
    echo "Hay cambios sin commit. Solo se despliega código commiteado." >&2
    exit 1
  fi
  IMAGE_TAG=$(git -C "$ROOT" rev-parse --short=12 HEAD)
fi

g() { gcloud --project "$PROJECT" --quiet "$@"; }
sa() { echo "mensualia-$1@$PROJECT.iam.gserviceaccount.com"; }

if [ "$build" = true ]; then
  echo "== Imágenes $IMAGE_TAG (Cloud Build)"
  (cd "$ROOT" && g builds submit --config infra/gcp/cloudbuild.yaml \
    --substitutions "_IMAGE_REPO=$IMAGE_REPO,_TAG=$IMAGE_TAG" .)
fi

CONN=$(g sql instances describe "$SQL" --format 'value(connectionName)')
API_IMAGE=$IMAGE_REPO/api:$IMAGE_TAG
TOOLS_IMAGE=$IMAGE_REPO/tools:$IMAGE_TAG
ADMIN_IMAGE=$IMAGE_REPO/admin:$IMAGE_TAG

# Un job de Cloud Run: corre una vez y termina. --wait falla si el proceso falla, y el despliegue se detiene.
run_job() {
  local name=$1 secrets=$2 command=$3
  g run jobs deploy "$name" --region "$REGION" --image "$TOOLS_IMAGE" \
    --service-account "$(sa migrate)" --set-cloudsql-instances "$CONN" \
    --set-secrets "$secrets" --command sh --args=-c,"$command" \
    --max-retries 0 --task-timeout 10m >/dev/null
  g run jobs execute "$name" --region "$REGION" --wait
}

echo "== Migraciones"
# Primero el rol de la API, luego las migraciones (que le dan permisos a ese rol).
run_job mensualia-migrate \
  "MIGRATION_DATABASE_URL=migration-database-url:latest,APP_DB_PASSWORD=db-app-password:latest" \
  "pnpm exec tsx prisma/ensure-app-role.ts && pnpm exec prisma migrate deploy"

if [ "$seed" = true ]; then
  echo "== Datos de la demo"
  run_job mensualia-seed \
    "MIGRATION_DATABASE_URL=migration-database-url:latest,SEED_PASSWORD=seed-password:latest" \
    "pnpm exec prisma db seed"
fi

echo "== API (privada: solo el panel puede llamarla)"
g run deploy mensualia-api --region "$REGION" --image "$API_IMAGE" \
  --service-account "$(sa api)" --no-allow-unauthenticated --port 3000 \
  --set-cloudsql-instances "$CONN" \
  --set-secrets "DATABASE_URL=database-url:latest,JWT_SECRET=jwt-secret:latest,INTERNAL_API_KEY=internal-api-key:latest" \
  --cpu 1 --memory 512Mi --min-instances 0 --max-instances 2
# db-f1-micro acepta unas 25 conexiones: 2 instancias x 10 del pool de pg caben.
API_URL=$(g run services describe mensualia-api --region "$REGION" --format 'value(status.url)')
g run services add-iam-policy-binding mensualia-api --region "$REGION" \
  --member "serviceAccount:$(sa admin)" --role roles/run.invoker >/dev/null

echo "== Sitio y panel de $BUSINESS_SLUG (público)"
g run deploy "$SITE_SERVICE" --region "$REGION" --image "$ADMIN_IMAGE" \
  --service-account "$(sa admin)" --allow-unauthenticated --port 3001 \
  --set-env-vars "API_URL=$API_URL/v1,API_AUDIENCE=$API_URL,BUSINESS_SLUG=$BUSINESS_SLUG" \
  --set-secrets "INTERNAL_API_KEY=internal-api-key:latest" \
  --cpu 1 --memory 1Gi --min-instances 0 --max-instances 5
URL=$(g run services describe "$SITE_SERVICE" --region "$REGION" --format 'value(status.url)')

echo "== Prueba de humo"
curl -fsS --retry 5 --retry-delay 5 --retry-all-errors -o /dev/null "$URL/login"
echo "Listo: $URL"
