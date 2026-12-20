# syntax=docker/dockerfile:1
FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
# OpenSSL: lo usa el motor de esquemas de Prisma (db push / migrate deploy).
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.6.0
WORKDIR /repo

# Dependencias y build del monorepo.
FROM base AS build
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/app-web/package.json packages/app-web/
COPY packages/agent/package.json packages/agent/
COPY packages/engine/package.json packages/engine/
COPY packages/db/package.json packages/db/
COPY packages/scheduler/package.json packages/scheduler/
COPY packages/db/prisma packages/db/prisma
COPY packages/db/prisma.config.ts packages/db/
COPY packages/db/src/database-url.ts packages/db/src/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm db:generate && pnpm --filter @reagenda/web build
# Paquete autónomo con Prisma CLI para aplicar el esquema al arrancar.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm --filter @reagenda/db deploy --legacy /migrator
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm --filter @reagenda/scheduler deploy --legacy /scheduler
# pnpm deploy no vuelve a correr el postinstall de @prisma/engines: copiar los motores ya descargados.
RUN cp /repo/node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines/schema-engine-* \
       /migrator/node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines/

# Imagen del worker diario; no contiene la aplicación web ni necesita Prisma.
FROM node:24-slim AS scheduler
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /scheduler ./
USER node
CMD ["node", "src/main.ts"]

# Imagen final: servidor standalone de Next + migrador.
FROM node:24-slim AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=4820 HOSTNAME=0.0.0.0 \
    DATABASE_URL=file:/data/reagenda.db LEADWAY_SEED_DEMO=1
# curl: lo usa el health check de Coolify.
RUN apt-get update && apt-get install -y --no-install-recommends openssl curl && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data && chown node:node /data
WORKDIR /app
COPY --from=build /migrator /migrator
# El cliente generado está excluido de Git y puede faltar en pnpm deploy.
COPY --from=build /repo/packages/db/src/generated /migrator/src/generated
COPY --from=build /repo/packages/app-web/.next/standalone ./
COPY packages/db/src/contracts/mocks/caso-cero-ptab/csv ./packages/db/src/contracts/mocks/caso-cero-ptab/csv
COPY --from=build /repo/packages/app-web/.next/static ./packages/app-web/.next/static
COPY --from=build /repo/packages/app-web/public ./packages/app-web/public
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
USER node
EXPOSE 4820
VOLUME /data
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD curl -fsS http://localhost:4820/api/health || exit 1
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "packages/app-web/server.js"]
