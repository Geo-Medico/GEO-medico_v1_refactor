#!/usr/bin/env bash
set -euo pipefail

cd /opt/healthcare

POSTGRES_USER=$(grep '^POSTGRES_USER=' .env.production | head -1 | cut -d'=' -f2- | tr -d '\r')
POSTGRES_PASSWORD=$(grep '^POSTGRES_PASSWORD=' .env.production | head -1 | cut -d'=' -f2- | tr -d '\r')
POSTGRES_DB=$(grep '^POSTGRES_DB=' .env.production | head -1 | cut -d'=' -f2- | tr -d '\r')

if [[ -z "$POSTGRES_USER" || -z "$POSTGRES_PASSWORD" || -z "$POSTGRES_DB" ]]; then
  echo "Missing Postgres env vars in .env.production"
  exit 1
fi

docker exec -e PGPASSWORD="$POSTGRES_PASSWORD" healthcare-postgres-1 \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_id VARCHAR(24);" \
  -c "CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_appointment_id ON appointments(appointment_id) WHERE appointment_id IS NOT NULL;"

echo "appointment_id schema patch applied"
