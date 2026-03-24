#!/usr/bin/env bash
set -e
echo "=== Building fresh api-gateway image ==="
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache api-gateway

echo "=== Starting api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d api-gateway

echo "=== Waiting 5s for startup ==="
sleep 5

echo "=== Status ==="
docker ps --filter name=healthcare-api-gateway-1

echo "=== Checking /api/patients in new container ==="
docker exec healthcare-api-gateway-1 grep -c patients /app/src/index.js

echo "DONE"
