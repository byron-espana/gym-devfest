#!/usr/bin/env bash
# Permite que GitHub Actions despliegue en Google Cloud SIN llaves guardadas (Workload Identity Federation).
# GitHub firma un token que dice "soy el repo X"; Google lo canjea por un permiso temporal.
# Correr UNA vez, cuando el repo exista en GitHub:  infra/gcp/github-wif.sh <dueño>/<repo>
set -euo pipefail
REPO_SLUG=${1:?Uso: github-wif.sh <dueño>/<repo>}
PROJECT=${GCP_PROJECT:-mensualia-demo}
REGION=${GCP_REGION:-us-east1}
POOL=github
PROVIDER=github
SA=mensualia-deployer@$PROJECT.iam.gserviceaccount.com

g() { gcloud --project "$PROJECT" --quiet "$@"; }
exists() { "$@" >/dev/null 2>&1; }
NUMBER=$(g projects describe "$PROJECT" --format 'value(projectNumber)')

exists g iam workload-identity-pools describe "$POOL" --location global \
  || g iam workload-identity-pools create "$POOL" --location global --display-name "GitHub Actions"

# Solo los tokens de ESTE repo pasan; cualquier otro repo de GitHub queda fuera.
exists g iam workload-identity-pools providers describe "$PROVIDER" --location global --workload-identity-pool "$POOL" \
  || g iam workload-identity-pools providers create-oidc "$PROVIDER" --location global --workload-identity-pool "$POOL" \
       --issuer-uri https://token.actions.githubusercontent.com \
       --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository" \
       --attribute-condition "assertion.repository == '$REPO_SLUG'"

if ! exists g iam service-accounts describe "$SA"; then
  g iam service-accounts create mensualia-deployer --display-name "Despliegue desde GitHub Actions"
  sleep 15
fi

# Lo mínimo para: publicar imágenes, desplegar en Cloud Run (servicios y jobs, con su permiso de invocación),
# leer el nombre de conexión de Cloud SQL y correr los servicios con sus cuentas. No lee secretos.
g artifacts repositories add-iam-policy-binding mensualia --location "$REGION" \
  --member "serviceAccount:$SA" --role roles/artifactregistry.writer >/dev/null
for role in roles/run.admin roles/cloudsql.viewer; do
  g projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$SA" --role "$role" --condition None >/dev/null
done
for runtime in api admin migrate; do
  g iam service-accounts add-iam-policy-binding "mensualia-$runtime@$PROJECT.iam.gserviceaccount.com" \
    --member "serviceAccount:$SA" --role roles/iam.serviceAccountUser >/dev/null
done
g iam service-accounts add-iam-policy-binding "$SA" \
  --member "principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository/$REPO_SLUG" \
  --role roles/iam.workloadIdentityUser >/dev/null

echo
echo "Listo. Variables de repo en GitHub (Settings > Secrets and variables > Actions > Variables):"
echo "  GCP_WIF_PROVIDER = projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/providers/$PROVIDER"
echo "  GCP_DEPLOY_SA    = $SA"
echo "  GCP_PROJECT      = $PROJECT"
echo "  IMAGE_REPO       = $REGION-docker.pkg.dev/$PROJECT/mensualia"
