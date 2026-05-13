#!/bin/bash
# Add /asha location block to nginx config for ASHA Didi frontend
set -e

NGINX_CONF="/etc/nginx/sites-available/healthcare"

# Check if already patched
if grep -q "location /asha" "$NGINX_CONF"; then
    echo "Already patched. Skipping."
    exit 0
fi

# Insert /asha location before the general /api/ block
sudo sed -i '/# ── General API Gateway/i\
    # ── ASHA Didi Frontend ────────────────────────────────────────────────────\
    location /asha {\
        limit_req zone=frontend burst=40 nodelay;\
        limit_req_status 429;\
        proxy_pass         http://127.0.0.1:5001;\
        proxy_http_version 1.1;\
        proxy_set_header   Host $host;\
        proxy_set_header   X-Real-IP $remote_addr;\
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;\
        proxy_set_header   X-Forwarded-Proto $scheme;\
    }\
\
    location /asha/ {\
        limit_req zone=frontend burst=40 nodelay;\
        limit_req_status 429;\
        proxy_pass         http://127.0.0.1:5001/;\
        proxy_http_version 1.1;\
        proxy_set_header   Host $host;\
        proxy_set_header   X-Real-IP $remote_addr;\
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;\
        proxy_set_header   X-Forwarded-Proto $scheme;\
    }\
' "$NGINX_CONF"

echo "Testing nginx config..."
sudo nginx -t

echo "Reloading nginx..."
sudo systemctl reload nginx

echo "Done! ASHA Didi accessible at https://geomedico.com/asha"
