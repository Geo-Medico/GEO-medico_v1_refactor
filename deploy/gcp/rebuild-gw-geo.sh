#!/usr/bin/env bash
set -e
echo "=== Copying api-gateway files ==="
cd /opt/healthcare
cp /tmp/api-gateway-index.js services/api-gateway/src/index.js

echo "=== Building api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache api-gateway

echo "=== Starting api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate api-gateway

sleep 5
docker ps --filter name=healthcare-api-gateway-1
echo "=== api-gateway DONE ==="
