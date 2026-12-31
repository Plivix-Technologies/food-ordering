#!/bin/sh
set -e
# The database password and Payload secret are generated on the server's first start
# and kept in a volume, so nobody has to type or store them anywhere.
export PAYLOAD_SECRET="$(cat /secrets/payload_secret)"
export DATABASE_URL="postgres://app:$(cat /secrets/db_password)@db:5432/food"

pnpm migrate
# Demo restaurants are added only once, so deleting them in the admin panel is permanent.
if [ "$SEED_DEMO" = "true" ] && [ ! -f /app/media/.seeded ]; then
  pnpm seed
  touch /app/media/.seeded
fi
exec pnpm start
