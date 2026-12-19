#!/bin/sh
# Aplica el esquema Prisma a SQLite antes de levantar Next.
# Con migraciones (prisma/migrations) usa migrate deploy; sin ellas, db push.
# Si falla, el contenedor no arranca y Coolify mantiene la versión anterior.
set -e
cd /migrator
if [ -d prisma/migrations ]; then
  node node_modules/prisma/build/index.js migrate deploy
else
  node node_modules/prisma/build/index.js db push
fi
cd /app
exec "$@"
