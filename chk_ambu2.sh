#!/bin/bash
echo "=== Ambulance frontend nginx config ==="
sudo docker exec ambulance-frontend-1 cat /etc/nginx/conf.d/default.conf 2>/dev/null

echo ""
echo "=== Ambulance frontend dist structure ==="
sudo docker exec ambulance-frontend-1 ls /usr/share/nginx/html/ 2>/dev/null
sudo docker exec ambulance-frontend-1 ls /usr/share/nginx/html/assets/ 2>/dev/null | head -10

echo ""
echo "=== Test ambulance at /ambulance/ ==="
curl -s -o /dev/null -w "HTTP %{http_code}: /ambulance/\n" http://127.0.0.1:5000/ambulance/
curl -s -o /dev/null -w "HTTP %{http_code}: /\n" http://127.0.0.1:5000/

echo ""
echo "=== Ambulance vite config locally ==="
cat /opt/ambulance/frontend/vite.config.js 2>/dev/null || cat /opt/ambulance/vite.config.js 2>/dev/null || echo "not found on disk"