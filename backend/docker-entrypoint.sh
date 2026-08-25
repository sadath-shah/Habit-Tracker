#!/bin/sh
# Docker Compose entrypoint: use the PostgreSQL schema variant, push it to
# the `db` service (creating the database-level unique constraint that
# enforces one check-in per habit per local day), then start the API.
set -e

cp prisma/schema.postgres.prisma prisma/schema.prisma
npx prisma generate
npx prisma db push --skip-generate --accept-data-loss
exec node dist/index.js
