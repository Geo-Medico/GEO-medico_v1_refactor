#!/usr/bin/env bash
set -e
echo "=== Verifying /tmp/api-gateway-index.js has geo-admin ==="
grep geo-admin /tmp/api-gateway-index.js || { echo "MISSING - re-check SCP"; exit 1; }

echo "=== Copying api-gateway index ==="
cd /opt/healthcare
cp /tmp/api-gateway-index.js services/api-gateway/src/index.js

echo "=== Verifying file on disk ==="
grep -n geo-admin services/api-gateway/src/index.js

echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache api-gateway

echo "=== Recreating api-gateway container ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate api-gateway

sleep 5
echo "=== Verifying inside container ==="
docker exec healthcare-api-gateway-1 grep -n geo-admin /app/src/index.js

docker ps | grep api-gateway
echo "=== DONE ==="
