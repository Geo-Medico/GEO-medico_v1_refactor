#!/usr/bin/env bash
set -e

echo "=== Copying files ==="
cp /tmp/Patient.js            /opt/healthcare/services/user-service/src/models/Patient.js
cp /tmp/patients.js           /opt/healthcare/services/user-service/src/routes/patients.js
cp /tmp/database.js           /opt/healthcare/services/user-service/src/config/database.js
cp /tmp/index.js              /opt/healthcare/api-gateway/src/index.js
cp /tmp/PatientLookupField.jsx /opt/healthcare/frontend/src/components/PatientLookupField.jsx
cp /tmp/BookAppointmentDialog.jsx /opt/healthcare/frontend/src/components/BookAppointmentDialog.jsx

echo "=== Running DB migration ==="
# Copy SQL into container then run it
docker cp /tmp/add-patient-identity-cols.sql healthcare-postgres-1:/tmp/add-patient-identity-cols.sql
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -f /tmp/add-patient-identity-cols.sql
echo "DB migration done"

cd /opt/healthcare

echo "=== Rebuilding user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate user-service

echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache api-gateway
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate api-gateway

echo "=== Rebuilding frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend

echo "=== Container status ==="
docker ps --format "{{.Names}}|{{.Status}}" | grep -E "user-service|api-gateway|frontend"

echo "=== DEPLOY COMPLETE ==="
