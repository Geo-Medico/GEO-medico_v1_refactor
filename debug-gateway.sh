#!/usr/bin/env bash
set -e
echo "=== abha in gateway container ==="
docker exec healthcare-api-gateway-1 grep abha /app/src/index.js 2>&1 || echo "ABHA NOT IN CONTAINER"
echo ""
echo "=== gateway 404 debug: /api/abha/status ==="
curl -v http://localhost:8080/api/abha/status 2>&1 | grep -E "< HTTP|Location|error|abha"
echo ""
echo "=== all registered routes in gateway (look for /api/abha) ==="
docker exec healthcare-api-gateway-1 node -e "
const app = require('./src/index.js');
" 2>&1 | head -20 || echo "cant introspect"
