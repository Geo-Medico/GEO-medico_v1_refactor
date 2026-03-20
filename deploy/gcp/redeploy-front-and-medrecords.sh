#!/usr/bin/env bash
set -euo pipefail

cd /opt/healthcare

cp /tmp/Appointments.jsx frontend/src/pages/Appointments.jsx
cp /tmp/records.js services/medical-records-service/src/routes/records.js
cp /tmp/database.js services/medical-records-service/src/config/database.js
cp /tmp/MedicalRecord.js services/medical-records-service/src/models/MedicalRecord.js
cp /tmp/Prescription.js services/medical-records-service/src/models/Prescription.js
cp /tmp/Lab.js services/medical-records-service/src/models/Lab.js
cp /tmp/Vital.js services/medical-records-service/src/models/Vital.js
cp /tmp/providerAlias.js services/medical-records-service/src/utils/providerAlias.js

compose_args=(-f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production)

docker compose "${compose_args[@]}" build --no-cache frontend medical-records-service
docker compose "${compose_args[@]}" up -d --force-recreate frontend medical-records-service

docker compose "${compose_args[@]}" ps frontend medical-records-service
