#!/usr/bin/env bash
# Rol con el que corre la API. No es dueño de las tablas ni superusuario,
# así que Postgres le aplica Row Level Security (RLS).
# Las migraciones corren con el rol dueño (POSTGRES_USER).
# La contraseña sale de APP_DB_PASSWORD (el .env de la raíz); nunca va en el repo.
# En otros ambientes el rol lo crea la infraestructura.
set -euo pipefail
: "${APP_DB_PASSWORD:?Falta APP_DB_PASSWORD}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_password="$APP_DB_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE mensualia_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mensualia_app')
\gexec
SQL
