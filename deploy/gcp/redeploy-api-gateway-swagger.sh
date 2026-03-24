#!/bin/bash
set -e
echo "=== Deploying api-gateway with Swagger ==="
cp /tmp/gw-index.js /opt/healthcare/api-gateway/src/index.js
cp /tmp/gw-package.json /opt/healthcare/api-gateway/package.json
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache api-gateway
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate api-gateway
sleep 3
echo "=== Container status ==="
docker ps --format "{{.Names}}|{{.Status}}" | grep api-gateway || echo "api-gateway not found"
echo "=== Last 20 log lines ==="
docker logs --tail 20 healthcare-api-gateway-1 2>&1 || docker logs --tail 20 $(docker ps -qf "name=api-gateway") 2>&1 || true
