#!/bin/bash
set -e
docker cp /tmp/gw-index.js healthcare-api-gateway-1:/app/src/index.js
docker restart healthcare-api-gateway-1
echo "api-gateway restarted"
