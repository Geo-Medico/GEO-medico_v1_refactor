#!/usr/bin/env bash
set -e
cd /opt/healthcare

echo "=== Copying api-gateway index.js ==="
cp /tmp/gw_index.js api-gateway/src/index.js

echo "=== Building api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache api-gateway

echo "=== Restarting api-gateway ==="
docker stop healthcare-api-gateway-1 || true
docker rm   healthcare-api-gateway-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d api-gateway
sleep 4
docker ps --format "{{.Names}}|{{.Status}}" | grep api-gateway

echo "=== Verifying route ==="
docker exec healthcare-api-gateway-1 grep -c virtual /app/src/index.js
echo "=== DONE ==="
