#!/bin/bash
echo "=== Nginx ambulance config ==="
grep -n -A20 'ambulance' /opt/healthcare/nginx.conf 2>/dev/null || grep -n -A20 'ambulance' /opt/healthcare/geomedico-ssl.nginx.conf 2>/dev/null

echo ""
echo "=== Active nginx config in container ==="
sudo docker exec healthcare-nginx-1 cat /etc/nginx/conf.d/default.conf 2>/dev/null | grep -A20 'ambulance' || sudo docker exec healthcare-frontend-1 cat /etc/nginx/conf.d/default.conf 2>/dev/null | grep -A20 'ambulance'

echo ""
echo "=== Ambulance build files on disk ==="
find /opt/healthcare -path '*/ambulance*' -name '*.js' 2>/dev/null | head -10
find /opt/healthcare -path '*/dist/ambulance*' 2>/dev/null | head -10
find /opt/healthcare -path '*/ambulance/dist*' 2>/dev/null | head -10

echo ""
echo "=== Frontend dist structure ==="
ls /opt/healthcare/frontend/dist/ 2>/dev/null | head -20