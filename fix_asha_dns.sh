#!/bin/bash
set -e
echo "=== Adding network alias 'asha-backend' to asha-backend-1 ==="
docker network disconnect healthcare_healthcare-network asha-backend-1 || true
docker network connect --alias asha-backend healthcare_healthcare-network asha-backend-1
echo "Done - testing DNS resolution from gateway..."
sleep 2
docker exec healthcare-api-gateway-1 wget -qO- http://asha-backend:3010/health && echo "REACHABLE" || echo "STILL UNREACHABLE"
