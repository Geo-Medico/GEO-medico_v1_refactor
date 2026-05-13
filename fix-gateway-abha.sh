#!/usr/bin/env bash
set -e
echo "=== abha in BUILD context (api-gateway/src/index.js) ==="
grep -n abha /opt/healthcare/api-gateway/src/index.js 2>&1 || echo "NOT PRESENT"
echo ""
echo "=== copy from services/api-gateway -> api-gateway then rebuild ==="
cp /opt/healthcare/services/api-gateway/src/index.js /opt/healthcare/api-gateway/src/index.js
echo "Copied. Verifying..."
grep -n abha /opt/healthcare/api-gateway/src/index.js 2>&1
echo ""
cd /opt/healthcare
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  build --no-cache api-gateway 2>&1 | tail -5
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  up -d --no-deps api-gateway
sleep 4
docker ps --filter name=healthcare-api-gateway --format "{{.Names}} {{.Status}}"
echo ""
echo "=== Verify abha route in NEW container ==="
docker exec healthcare-api-gateway-1 grep -n abha /app/src/index.js 2>&1
