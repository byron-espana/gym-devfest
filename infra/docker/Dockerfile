# Imágenes de Mensualia, para docker compose en local y para Google Cloud. Un build, tres destinos:
#   api    La API para correr: solo dependencias de producción y el código compilado.
#   admin  El sitio y el panel: salida standalone de Next, solo lo que el servidor usa.
#   tools  Migraciones y datos de la demo: el monorepo con Prisma CLI y tsx.
# Las capas van de lo que casi no cambia (dependencias) a lo que cambia siempre (código):
# si solo cambia el código, la descarga de dependencias sale de la caché.
FROM node:24-bookworm-slim AS base
WORKDIR /repo
# Prisma CLI necesita OpenSSL para detectar su motor (solo en build y tools).
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.29.0

# 1. Descarga de dependencias: depende solo del lockfile.
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

# 2. Código: instalación sin red (desde lo descargado) y build de los tres paquetes.
FROM deps AS build
COPY . .
RUN pnpm install --frozen-lockfile --offline
RUN pnpm --filter @mensualia/shared build \
 && pnpm --filter @mensualia/api build \
 && pnpm --filter @mensualia/admin build
# La API con solo sus dependencias de producción, en /out (sin scripts: Prisma CLI no va).
RUN pnpm --filter @mensualia/api deploy --prod --ignore-scripts /out \
 && cp -r apps/api/dist /out/dist

FROM build AS tools
ENV NODE_ENV=production
WORKDIR /repo/apps/api
USER node

FROM node:24-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
CMD ["node", "dist/main"]

FROM node:24-bookworm-slim AS admin
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3001
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/admin/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=build --chown=node:node /repo/apps/admin/public ./apps/admin/public
USER node
EXPOSE 3001
CMD ["node", "apps/admin/server.js"]
