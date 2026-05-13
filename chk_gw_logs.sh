#!/bin/bash
echo '=== API Gateway last 50 logs ==='; sudo docker logs healthcare-api-gateway-1 --tail=50 2>&1
