#!/bin/sh
set -e
echo "[entrypoint] ensuring database schema and seed data..."
node scripts/ensure-db.mjs || echo "[entrypoint] ensure-db failed, continuing"
echo "[entrypoint] starting next server..."
exec node server.js
