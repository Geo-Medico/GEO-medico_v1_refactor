#!/bin/bash
# Rebuild gateway with ASHA route — copies updated index.js into the running gateway
set -e

echo "=== Patching gateway index.js ==="
sudo docker cp /tmp/gw-index-asha.js healthcare-api-gateway-1:/app/src/index.js

echo "=== Restarting gateway container ==="
sudo docker restart healthcare-api-gateway-1

echo "=== Wait for gateway to come up ==="
sleep 5
curl -sf http://localhost:8080/health && echo "" && echo "Gateway UP!" || echo "Gateway health check failed"

echo ""
echo "=== Verify ASHA route accessible via gateway ==="
curl -sf http://localhost:8080/api/asha/health && echo "" && echo "ASHA route reachable via gateway!" || echo "ASHA route not yet reachable (backend may still be starting)"
