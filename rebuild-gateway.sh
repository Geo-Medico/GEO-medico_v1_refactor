#!/usr/bin/env bash
set -e
cd /opt/healthcare
echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  build --no-cache api-gateway 2>&1 | tail -6
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  up -d --no-deps api-gateway
sleep 4
docker ps --filter name=healthcare-api-gateway --format "{{.Names}} {{.Status}}"
echo ""
echo "=== Verify abha route in new container ==="
docker exec healthcare-api-gateway-1 grep -n abha /app/src/index.js 2>&1
