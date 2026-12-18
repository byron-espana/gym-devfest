# Despliegue de la demo en Google Cloud

En Google, servicios administrados. Docker compose queda para local.
El mismo script despliega desde tu equipo y desde GitHub Actions.

```
Navegador ──HTTPS──▶ Cloud Run gym-devfest: sitio y panel (público, *.run.app)
                          │  token de identidad (IAM)
                          ▼
                     Cloud Run mensualia-api: API (privada)
                          │  conector de Cloud SQL (IAM)
                          ▼
                     Cloud SQL: Postgres 17
Secret Manager ─▶ claves montadas en cada servicio
```

- **Sitio y panel**: única pieza pública, un servicio por negocio con el nombre de su slug (`gym-devfest`). Otro negocio es otro servicio con el mismo código (`BUSINESS_SLUG=academia-demo infra/gcp/deploy.sh`).
- La **API** y la **base** son de Mensualia: las comparten todos los negocios.
- **API**: Cloud Run la rechaza (403) si la llamada no trae un token de la cuenta del panel.
- **Postgres**: sin redes autorizadas. Solo entra el conector de Cloud SQL de las cuentas con permiso.
- **Claves**: en Secret Manager. No están en el repo, ni en tu equipo, ni en GitHub.

## Piezas

| Archivo | Qué hace |
|---|---|
| `infra/gcp/create-infra.sh` | Una vez: registro de imágenes, Cloud SQL, secretos y cuentas de servicio |
| `infra/gcp/deploy.sh` | Cada despliegue: migraciones (job), API y panel |
| `infra/gcp/cloudbuild.yaml` | Construye las imágenes en Google con el Dockerfile de siempre (`api`, `admin` y `tools`), con caché de capas en el registro |
| `infra/gcp/github-wif.sh` | Una vez, con el repo en GitHub: permiso para Actions sin llaves guardadas |
| `apps/api/prisma/ensure-app-role.ts` | Crea el rol `mensualia_app` sin privilegios, para que Postgres le aplique RLS |

Cada servicio corre con su propia cuenta y solo ve sus secretos. El panel no ve la base. La API no ve la contraseña del dueño de las tablas.

## Desde tu equipo

```bash
gcloud auth login
infra/gcp/create-infra.sh                  # una vez (Cloud SQL tarda unos 10 minutos)
infra/gcp/deploy.sh --build --seed     # primera vez: imágenes y datos de la demo
infra/gcp/deploy.sh --build            # después: solo código nuevo
```

Solo despliega código con commit; la imagen lleva el SHA como tag.
La contraseña de los usuarios de la demo: `gcloud secrets versions access latest --secret seed-password`.

## Desde GitHub Actions

`deploy.yml` construye las imágenes y `deploy-env.yml` corre `deploy.sh`.
Para activarlo, cuando el repo exista en GitHub: correr `github-wif.sh <dueño>/<repo>`, cargar las variables que indica y definir `CD_ENABLED=true`.

## ¿Multinube?

Portable, no multinube. La app son contenedores estándar y Postgres: corre igual en Docker local.
Lo propio de Google está en `infra/gcp` (Cloud Run, Cloud SQL, Secret Manager) y en un solo archivo de la app: el token de servicio (`apps/admin/src/lib/service-auth.ts`), que solo se activa con `API_AUDIENCE`.
Mudarse a otra nube es reescribir `infra/gcp` para sus equivalentes. Correr en dos nubes a la vez pediría replicar la base y el DNS: para esta demo no hace falta.

## Costo y escala

- Cloud SQL `db-f1-micro`: unos USD 10 al mes, encendida o no.
- Cloud Run: se cobra por uso y se apaga sin tráfico. La primera visita tras un rato tarda unos segundos en despertar.
  Para una demostración conviene dejar una instancia despierta:
  `gcloud run services update gym-devfest --region us-east1 --min-instances 1` (y lo mismo para `mensualia-api`).
- La API escala hasta 2 instancias: la base chica acepta unas 25 conexiones.

Para borrarlo todo: `gcloud sql instances delete mensualia` y `gcloud run services delete gym-devfest mensualia-api --region us-east1`.
