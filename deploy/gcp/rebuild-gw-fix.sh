#!/usr/bin/env bash
set -e
echo "=== Verifying /tmp/api-gateway-index.js has geo-admin ==="
grep geo-admin /tmp/api-gateway-index.js || { echo "MISSING"; exit 1; }

echo "=== Copying to correct build path (api-gateway/, not services/api-gateway/) ==="
cd /opt/healthcare
cp /tmp/api-gateway-index.js api-gateway/src/index.js

echo "=== Verifying on disk ==="
grep -n geo-admin api-gateway/src/index.js

echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache api-gateway

echo "=== Recreating container ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate api-gateway

sleep 5
echo "=== Verifying inside container ==="
docker exec healthcare-api-gateway-1 grep geo-admin /app/src/index.js

docker ps | grep api-gateway
echo "=== DONE ==="
