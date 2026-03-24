#!/bin/bash
set -e
cd /opt/healthcare

echo "=== Copying ALL provider-service source files from /tmp ==="
cp /tmp/database.js         services/provider-service/src/config/database.js
cp /tmp/DepartmentRolePolicy.js services/provider-service/src/models/DepartmentRolePolicy.js
cp /tmp/hospitalAdmin.js    services/provider-service/src/routes/hospitalAdmin.js
echo "Files copied OK"

echo "=== Verifying files are in place ==="
ls -la services/provider-service/src/models/DepartmentRolePolicy.js
ls -la services/provider-service/src/routes/hospitalAdmin.js
ls -la services/provider-service/src/config/database.js

echo "=== Rebuilding provider-service image (no cache) ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache provider-service

echo "=== Restarting provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate provider-service

sleep 5

echo "=== Container status ==="
docker ps | grep provider

echo "=== Startup logs ==="
docker logs healthcare-provider-service-1 --tail 20 2>&1

echo "=== Checking DB table exists ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb \
  -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'department_role%';"

echo "=== DONE ==="
