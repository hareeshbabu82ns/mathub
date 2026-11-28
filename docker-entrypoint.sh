#!/bin/sh
set -e
# Create collections / indexes for the Prisma schema (idempotent; MongoDB has no migrations).
if [ "${SKIP_DB_PUSH:-0}" != "1" ]; then
  prisma db push --skip-generate --schema ./prisma/schema.prisma || echo "⚠️  prisma db push failed — continuing"
fi
exec "$@"
