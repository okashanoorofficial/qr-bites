#!/bin/sh
# Production entrypoint for a single long-running Node server
# (Railway, Render, Fly.io, a VPS, Docker…).
#
#   DATABASE_URL   file: URL for the SQLite database
#                  - Railway volume:  file:/data/qr-bites.db
#                  - Render (free):   file:./prisma/prod.db
#   PORT           injected by most hosts; defaults to 3000
#
# On the very first boot (empty/missing database) it applies the migrations
# and seeds the demo menu, then starts the app. Later boots leave the data
# alone — real orders are never wiped on restart.
set -eu

PORT="${PORT:-3000}"
DATABASE_URL="${DATABASE_URL:-}"

case "$DATABASE_URL" in
  file:*) ;;
  *)
    echo "start-production: DATABASE_URL must be a SQLite file: URL (got: ${DATABASE_URL:-unset})" >&2
    exit 1
    ;;
esac

DB_PATH="${DATABASE_URL#file:}"
mkdir -p "$(dirname "$DB_PATH")"

if [ ! -s "$DB_PATH" ]; then
  echo "start-production: fresh database at $DB_PATH — applying migrations"
  pnpm exec prisma migrate deploy

  echo "start-production: seeding the demo menu and tables"
  pnpm exec tsx prisma/seed.ts
fi

echo "start-production: starting Next.js on port $PORT"
exec pnpm exec next start --port "$PORT"
