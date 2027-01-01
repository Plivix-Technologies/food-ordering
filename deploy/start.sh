#!/bin/sh
set -e
# The database password and login secret are generated on the server's first start
# and kept in a volume, so nobody has to type or store them anywhere.
export AUTH_SECRET="$(cat /secrets/auth_secret)"
export DATABASE_URL="postgres://app:$(cat /secrets/db_password)@db:5432/food"
export APP_URL="${APP_URL:-https://food.plivix.tech}"

pnpm migrate
pnpm first-admin
# Dummy data is added only once, so deleting it is permanent. Remove it all with: pnpm demo --remove
if [ "$SEED_DEMO" = "true" ] && [ ! -f /app/media/.demo-v2 ]; then
  pnpm demo
  touch /app/media/.demo-v2
fi
exec pnpm start
