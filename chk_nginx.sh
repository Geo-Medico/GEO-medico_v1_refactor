#!/bin/bash
echo '=== Running containers ==='; sudo docker ps --format 'table {{.Names}}\t{{.Ports}}'
echo '=== nginx config ==='; sudo docker exec $(sudo docker ps --filter name=nginx -q | head -1) cat /etc/nginx/nginx.conf 2>/dev/null || sudo docker exec $(sudo docker ps --filter name=nginx -q | head -1) cat /etc/nginx/conf.d/default.conf 2>/dev/null
