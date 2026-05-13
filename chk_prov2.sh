#!/bin/bash
echo '=== Provider container status ==='; sudo docker ps --filter name=healthcare-provider-service-1
echo '=== Provider logs (last 20) ==='; sudo docker logs healthcare-provider-service-1 --tail=20 2>&1
echo '=== API-Gateway can reach provider? ==='; sudo docker exec healthcare-api-gateway-1 curl -s -w 'STATUS:%{http_code}' http://provider-service:3002/api/providers 2>&1 | tail -5
