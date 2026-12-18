#!/usr/bin/env bash
# Crea, UNA sola vez, los servicios de la demo en Google Cloud. Si algo ya existe, lo salta.
# Uso: infra/gcp/create-infra.sh        (requiere gcloud autenticado y el proyecto con facturación)
#
# Qué crea:
#   - Artifact Registry: imágenes de la API y del panel.
#   - Cloud SQL (Postgres 17, la instancia más chica): sin redes autorizadas; solo se entra
#     con el conector de Cloud SQL y permisos de IAM.
#   - Secret Manager: contraseñas y claves aleatorias. Nunca salen de Google ni se imprimen.
#   - Tres cuentas de servicio, cada una con lo mínimo: api, admin (panel) y migrate (migraciones).
# Los servicios de Cloud Run los crea deploy.sh.
set -euo pipefail

PROJECT=${GCP_PROJECT:-mensualia-demo}
REGION=${GCP_REGION:-us-east1}
SQL=${GCP_SQL_INSTANCE:-mensualia}
DB=mensualia
REPO=mensualia

g() { gcloud --project "$PROJECT" --quiet "$@"; }
exists() { "$@" >/dev/null 2>&1; }
sa() { echo "mensualia-$1@$PROJECT.iam.gserviceaccount.com"; }

# Crea el secreto solo si no existe; el valor llega por stdin, nunca como argumento visible.
secret() {
  local name=$1 value=$2
  exists g secrets describe "$name" || printf '%s' "$value" | g secrets create "$name" --data-file=- --replication-policy=automatic >/dev/null
}
read_secret() { g secrets versions access latest --secret "$1"; }
grant_secret() {
  g secrets add-iam-policy-binding "$1" --member "serviceAccount:$(sa "$2")" --role roles/secretmanager.secretAccessor >/dev/null
}

echo "== 1/6 APIs"
g services enable run.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com \
  artifactregistry.googleapis.com cloudbuild.googleapis.com iam.googleapis.com

echo "== 2/6 Registro de imágenes ($REGION)"
exists g artifacts repositories describe "$REPO" --location "$REGION" \
  || g artifacts repositories create "$REPO" --location "$REGION" --repository-format docker \
       --description "Imágenes de Mensualia"

echo "== 3/6 Cloud SQL $SQL (tarda unos 10 minutos la primera vez)"
# Edición Enterprise explícita: en Postgres 17 la opción por defecto es Enterprise Plus, mucho más cara.
exists g sql instances describe "$SQL" \
  || g sql instances create "$SQL" --database-version POSTGRES_17 --edition ENTERPRISE \
       --tier db-f1-micro --region "$REGION" --availability-type zonal \
       --storage-type SSD --storage-size 10 --storage-auto-increase \
       --backup-start-time 08:00
exists g sql databases describe "$DB" --instance "$SQL" || g sql databases create "$DB" --instance "$SQL"

echo "== 4/6 Secretos"
secret db-owner-password "$(openssl rand -hex 24)"
secret db-app-password "$(openssl rand -hex 24)"
secret jwt-secret "$(openssl rand -hex 32)"
secret internal-api-key "$(openssl rand -hex 32)"
secret seed-password "$(openssl rand -hex 8)"
# Dueño de las tablas (migraciones). El rol de la API (mensualia_app) lo crea el job de migraciones
# por SQL, para que no herede los privilegios de cloudsqlsuperuser.
if exists g sql users describe mensualia --instance "$SQL"; then
  g sql users set-password mensualia --instance "$SQL" --password "$(read_secret db-owner-password)" >/dev/null
else
  g sql users create mensualia --instance "$SQL" --password "$(read_secret db-owner-password)" >/dev/null
fi
CONN=$(g sql instances describe "$SQL" --format 'value(connectionName)')
secret migration-database-url "postgresql://mensualia:$(read_secret db-owner-password)@localhost/$DB?host=/cloudsql/$CONN"
secret database-url "postgresql://mensualia_app:$(read_secret db-app-password)@localhost/$DB?host=/cloudsql/$CONN"

echo "== 5/6 Cuentas de servicio"
for name in api admin migrate; do
  exists g iam service-accounts describe "$(sa $name)" \
    || { g iam service-accounts create "mensualia-$name" --display-name "Mensualia $name" && sleep 10; }
done

echo "== 6/6 Permisos (lo mínimo para cada una)"
for name in api migrate; do
  g projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$(sa $name)" \
    --role roles/cloudsql.client --condition None >/dev/null
done
for s in database-url jwt-secret internal-api-key; do grant_secret "$s" api; done
grant_secret internal-api-key admin
for s in migration-database-url db-app-password seed-password; do grant_secret "$s" migrate; done
# El panel puede llamar a la API: lo da deploy.sh sobre el servicio mensualia-api, no sobre todo el proyecto.

echo
echo "Listo. Siguiente paso: infra/gcp/deploy.sh --build --seed"
