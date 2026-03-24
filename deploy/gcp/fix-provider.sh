#!/bin/bash
set -e
cd /opt/healthcare
echo "=== Copying fixed database.js ==="
cp /tmp/database.js services/provider-service/src/config/database.js
echo "=== Copying Department.js ==="
cp /tmp/Department.js services/provider-service/src/models/Department.js
echo "=== Rebuilding provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache provider-service
echo "=== Restarting provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate provider-service
sleep 5
docker ps | grep provider
echo "=== Startup logs ==="
docker logs healthcare-provider-service-1 --tail 20 2>&1
echo "=== Done ==="
