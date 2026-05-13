#!/usr/bin/env bash
set -e
echo "=== Find Dockerfile ==="
find /opt/healthcare -name Dockerfile 2>/dev/null | grep -i gateway || echo "no gateway dockerfile"

echo ""
echo "=== docker-compose service definition for api-gateway ==="
grep -A 15 "api-gateway:" /opt/healthcare/docker-compose.yml | head -25

echo ""
echo "=== Line 395-410 of gateway index.js ==="
sed -n '395,410p' /opt/healthcare/services/api-gateway/src/index.js

echo ""
echo "=== image used by gateway container ==="
docker inspect healthcare-api-gateway-1 --format "Image: {{.Config.Image}} Created: {{.Created}}" 2>&1
