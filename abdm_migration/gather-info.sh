#!/usr/bin/env bash
echo "=== Running containers ==="
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"

echo ""
echo "=== .env.production (masked secrets) ==="
cat /opt/healthcare/.env.production | sed 's/=.*/=***/' 2>/dev/null || echo "NOT FOUND"

echo ""
echo "=== Nginx sites-enabled ==="
ls /etc/nginx/sites-enabled/ 2>/dev/null
cat /etc/nginx/sites-enabled/*.conf 2>/dev/null || cat /etc/nginx/sites-enabled/* 2>/dev/null | head -80

echo ""
echo "=== Certbot certs ==="
certbot certificates 2>/dev/null | grep -E "Domains:|Expiry|Certificate Path" || echo "no certbot"

echo ""
echo "=== docker-compose.abdm.yml ==="
cat /opt/healthcare/docker-compose.abdm.yml 2>/dev/null || echo "NOT FOUND"

echo ""
echo "=== docker images ==="
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

echo ""
echo "=== disk usage ==="
df -h / | tail -1
du -sh /opt/healthcare 2>/dev/null
