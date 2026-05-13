#!/bin/bash
echo "=== Backend network ==="
sudo docker inspect asha-backend-1 --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}'
echo ""
echo "=== Gateway can reach asha-backend ==="
sudo docker exec healthcare-api-gateway-1 wget -qO- http://asha-backend:3010/health 2>&1 || \
  sudo docker exec healthcare-api-gateway-1 curl -m5 -s http://asha-backend:3010/health 2>&1 || echo "UNREACHABLE"
echo ""
echo "=== Gateway asha env ==="
sudo docker exec healthcare-api-gateway-1 env | grep -i asha
echo ""
echo "=== Gateway networks ==="
sudo docker inspect healthcare-api-gateway-1 --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}'
