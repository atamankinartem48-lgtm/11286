#!/bin/bash
# Railway start script: picks the right Prisma schema based on DATABASE_URL,
# pushes the schema to the DB, then starts the Next.js standalone server.
set -e

# Determine which Prisma schema to use based on the DATABASE_URL scheme.
if [[ "$DATABASE_URL" == postgresql://* || "$DATABASE_URL" == postgres://* ]]; then
  echo "› Using PostgreSQL schema"
  cp prisma/schema.postgres.prisma prisma/schema.prisma
else
  echo "› Using SQLite schema"
fi

echo "› Generating Prisma client"
bun run db:generate

echo "› Pushing schema to database"
bunx prisma db push --accept-data-loss

echo "› Starting Next.js server"
exec bun .next/standalone/server.js
