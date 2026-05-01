#!/bin/bash
cd /opt/healthcare
docker compose up -d frontend
sleep 3
BUNDLE=$(ls /usr/share/nginx/html/assets/*.js 2>/dev/null || docker exec healthcare-frontend-1 ls /usr/share/nginx/html/assets/*.js)
echo "Bundle: $BUNDLE"
docker exec healthcare-frontend-1 sh -c 'grep -c upload-doc /usr/share/nginx/html/assets/*.js 2>/dev/null || echo "NOT FOUND"'
docker exec healthcare-frontend-1 sh -c 'ls -la /usr/share/nginx/html/assets/'
