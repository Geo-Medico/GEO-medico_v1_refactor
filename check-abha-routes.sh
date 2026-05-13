#!/usr/bin/env bash
set -e
echo "=== Gateway container abha route ==="
docker exec healthcare-api-gateway-1 grep -n abha /app/src/index.js 2>&1 || echo "NOT FOUND - container is stale"

echo ""
echo "=== abha.js auth check ==="
grep -n 'authenticate\|router\.' /opt/healthcare/services/user-service/src/routes/abha.js | head -20
