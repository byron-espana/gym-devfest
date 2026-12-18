#!/usr/bin/env bash
# Crea el .env de la raíz con claves aleatorias para levantar el sistema en local.
# Se puede correr las veces que quieras: solo agrega las claves que faltan y nunca cambia
# las que ya están (si cambiaran las de Postgres, la base que ya existe dejaría de aceptarlas).
# El .env no va a git. Uso: ./infra/docker/create-env.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

command -v openssl >/dev/null || { echo "Falta openssl (en Windows, usa WSL o Git Bash)." >&2; exit 1; }
touch .env
chmod 600 .env

add() {
  if grep -q "^$1=" .env; then
    echo "  $1: ya estaba, no se cambia"
  else
    echo "$1=$2" >> .env
    echo "  $1: creada"
  fi
}

echo "Claves en .env:"
add POSTGRES_PASSWORD "$(openssl rand -hex 24)"   # rol dueño de la base (migraciones)
add APP_DB_PASSWORD "$(openssl rand -hex 24)"     # rol de la API, sin privilegios (RLS)
add JWT_SECRET "$(openssl rand -base64 48)"       # firma de las sesiones
add INTERNAL_API_KEY "$(openssl rand -base64 48)" # el panel le pasa a la API la IP del navegador
add SEED_PASSWORD "$(openssl rand -hex 12)"       # contraseña de los usuarios de la demo

echo
echo "Contraseña de los usuarios de la demo: $(grep '^SEED_PASSWORD=' .env | cut -d= -f2-)"
