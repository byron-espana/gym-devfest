# Mensualia

Suscripciones y mensualidades para negocios: gimnasios, academias, coworkings.
El negocio de ejemplo es **Gym DevFest** (ficticio).

## Estructura

| Carpeta | Qué es |
|---|---|
| `apps/api` | Backend NestJS + Prisma + Postgres |
| `apps/admin` | Panel de administración Next.js + shadcn/ui |
| `packages/shared` | Reglas compartidas: dinero e IVA en centavos |
| `infra` | Postgres local, la imagen Docker y el despliegue en Google Cloud (`infra/gcp`) |
| `docs/adr` | Decisiones de arquitectura |

## Levantarlo en local con Docker

Es la forma más rápida de ver el sistema completo: sitio público, panel, API y base de datos.
No necesitas Node ni pnpm.

**Requisitos:** Docker con Compose v2 (Docker Desktop, OrbStack o Docker Engine) y `openssl`
(viene en macOS y Linux; en Windows usa WSL o Git Bash). Usa los puertos **4000** (sitio y panel) y **5432** (Postgres): si están ocupados, mira "Si algo falla".

```bash
git clone <url-del-repo> && cd <carpeta-del-repo>
./infra/docker/create-env.sh                  # 1. crea el .env con claves aleatorias
docker compose --profile app up -d --build    # 2. construye y levanta todo
```

La primera vez tarda unos minutos (descarga imágenes y compila). Cuando termine:

| Qué | Dónde |
|---|---|
| Sitio público de Gym DevFest | http://localhost:4000 |
| Panel de administración | http://localhost:4000/panel |
| Usuario | `admin@gymdevfest.test` (más usuarios abajo) |
| Contraseña | la que imprimió el paso 1; para verla otra vez: `grep SEED_PASSWORD .env` |

La API y la base no se publican hacia afuera: el navegador solo habla con el servidor de Next.js
(la base queda en `127.0.0.1:5432`, solo para este equipo).

**Qué hace cada paso**
1. `create-env.sh` escribe en `.env` (no va a git) las contraseñas de Postgres, el secreto de las
   sesiones, la clave interna entre el panel y la API, y la contraseña de la demo. Puedes correrlo
   otra vez sin miedo: solo agrega lo que falte, nunca cambia lo que ya está.
2. `docker compose` arranca Postgres, crea la base `mensualia_demo`, aplica las migraciones, carga
   los datos de la demo y levanta la API y el panel. Si falta una clave, se detiene y te dice cuál.

**Del día a día**

| Para | Comando |
|---|---|
| Ver el estado | `docker compose --profile app ps -a` |
| Ver los logs | `docker compose --profile app logs -f migrate api admin` |
| Apagar (los datos quedan) | `docker compose --profile app down` |
| Volver a levantar | `docker compose --profile app up -d` (agrega `--build` si cambió el código) |
| Volver a la demo inicial | `docker compose exec db psql -U mensualia -c 'DROP DATABASE mensualia_demo WITH (FORCE)'` y vuelve a levantar |
| Borrar todo, base incluida | `docker compose --profile app down -v` |

**Si algo falla**
- *`port is already allocated`* o *`address already in use`*: otro programa usa el 4000 o el 5432
  (por ejemplo, un Postgres instalado en tu equipo). Elige otros puertos en `.env`, por ejemplo
  `APP_PORT=4001` y `DB_PORT=5433`, y levanta de nuevo. El sitio queda en http://localhost:4001.
- *`service "db-setup" didn't complete successfully`* (y en `docker compose logs db-setup` dice
  `password authentication failed`): la base se creó con otras contraseñas porque borraste o
  cambiaste el `.env`. Si no te importan los datos locales: `docker compose --profile app down -v`
  y levanta de nuevo.
- *`Falta … en el .env de la raíz`*: corre `./infra/docker/create-env.sh`.
- *El login dice que la contraseña es incorrecta*: usa la de `grep SEED_PASSWORD .env`. Si cambiaste
  `SEED_PASSWORD`, vuelve a sembrar con `docker compose --profile app up -d --force-recreate migrate`.

## Desarrollo local

Requisitos: Node 22 o superior, pnpm y Docker.

```bash
pnpm install
./infra/docker/create-env.sh                 # claves en .env (no va a git): Postgres, sesiones y demo
pnpm db:up                                   # Postgres en Docker
cp apps/api/.env.example apps/api/.env      # copia las contraseñas y SEED_PASSWORD del .env de la raíz
cp apps/admin/.env.example apps/admin/.env.local
pnpm --filter @mensualia/api exec prisma migrate deploy   # crea las tablas
pnpm --filter @mensualia/api db:seed         # carga Gym DevFest
pnpm dev:api                                 # http://localhost:3000/v1/health
pnpm dev:admin                               # http://localhost:4000
```

## Pruebas

```bash
pnpm test                                # unitarias de todo el monorepo
pnpm lint
cp apps/api/.env.test.example apps/api/.env.test   # con las contraseñas del .env de la raíz
pnpm --filter @mensualia/api test:e2e    # e2e contra la base mensualia_test
```

## CI/CD

**CI** (`.github/workflows/ci.yml`), en cada PR y push a `feature/**`: instalación con `--frozen-lockfile`, lint, tipos (`tsc` en los tres paquetes), unitarias de `shared`, `api` y `admin`, e2e de la API contra un Postgres 17 de servicio (migra con el rol dueño; la API corre como `mensualia_app`, sin privilegios, para que aplique RLS) y build de la API y el panel.

**CD** (`.github/workflows/deploy.yml`, borrador): construye las imágenes de `infra/docker/Dockerfile` (`api` y `admin` para correr, livianas; `tools` para migraciones y semilla), la publica en Artifact Registry de Google Cloud con el SHA como tag y despliega en Cloud Run con `infra/gcp/deploy.sh`, el mismo script que se usa desde local (ver `docs/gcp-deployment.md`). GitHub entra a Google sin llaves guardadas (Workload Identity Federation). Está apagado hasta definir `CD_ENABLED=true`.

| Ambiente | Cuándo | Aprobación |
|---|---|---|
| `testing` | Se abre o actualiza un PR | Automática si CI pasa |
| `sandbox` | El TL aprueba el PR | Automática |
| `production` | Se fusiona a `main` | Manual (TL o PO), en Settings > Environments |

**Secretos:** viven en Secret Manager de Google, no en GitHub ni en el repo. Cloud Run los monta en cada servicio, y cada cuenta de servicio solo ve los suyos.

| Secreto | Desde | Lo usa |
|---|---|---|
| `database-url` | hoy | API (rol `mensualia_app`, sin privilegios: le aplica RLS) |
| `migration-database-url`, `db-app-password` | hoy | Job de migraciones (rol dueño) |
| `jwt-secret` | hoy | API |
| `internal-api-key` | hoy | API y panel (la misma): con ella la API limita por la IP del navegador |
| `seed-password` | hoy | Job de datos de la demo |

Variables de repo en GitHub: `GCP_WIF_PROVIDER`, `GCP_DEPLOY_SA`, `GCP_PROJECT`, `IMAGE_REPO`. Por ambiente: `PUBLIC_BASE_URL`. Fuera de local no se define `COOKIE_SECURE` ni se siembra la demo desde CI.

**Revertir:** Actions > Deploy > Run workflow, con el ambiente y el SHA de la imagen anterior. Redespliega esa imagen sin reconstruir. Las migraciones no se deshacen: se corrige con una migración nueva, por eso cada migración debe funcionar también con la versión anterior de la API.

## Usuarios de la demo

| Correo | Rol | Negocio |
|---|---|---|
| `admin@gymdevfest.test` | Dueño | Gym DevFest |
| `seller@gymdevfest.test` | Recepción | Gym DevFest |
| `admin@academiademo.test` | Dueño | Academia Demo (para probar el aislamiento) |

El dueño ve los ingresos del negocio; recepción ve la operación y la caja del día, y no puede cancelar suscripciones.

Contraseña: la que pongas en `SEED_PASSWORD` (en `.env` con Docker, en `apps/api/.env` en local); no va al repo. Todos los datos son ficticios.
