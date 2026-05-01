#!/bin/bash
echo "=== Dockerfile.frontend ==="
cat /opt/ambulance/Dockerfile.frontend

echo ""
echo "=== nginx config files in container ==="
sudo docker exec ambulance-frontend-1 ls /etc/nginx/conf.d/ 2>/dev/null
sudo docker exec ambulance-frontend-1 cat /etc/nginx/conf.d/default.conf 2>/dev/null
sudo docker exec ambulance-frontend-1 cat /etc/nginx/nginx.conf 2>/dev/null | head -40

echo ""
echo "=== Check if index.html exists in container ==="
sudo docker exec ambulance-frontend-1 ls /usr/share/nginx/html/ 2>/dev/null
