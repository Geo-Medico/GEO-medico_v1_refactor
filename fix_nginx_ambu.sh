#!/bin/bash
set -e
CONF=/etc/nginx/sites-enabled/geomedico-ssl

echo "=== Backing up nginx config ==="
sudo cp "$CONF" "${CONF}.bak-$(date +%Y%m%d%H%M%S)"

echo "=== Patching ambulance locations to use ^~ ==="
sudo sed -i 's|    location /ambulance/ {|    location ^~ /ambulance/ {|g' "$CONF"
sudo sed -i 's|    location /ambulance/api/ {|    location ^~ /ambulance/api/ {|g' "$CONF"
sudo sed -i 's|    location /ambulance-ws/ {|    location ^~ /ambulance-ws/ {|g' "$CONF"

echo "=== Adding ambulance.svg exact match ==="
sudo sed -i '/# CORS for static assets/i\    # Ambulance favicon - exact match to avoid regex interception\n    location = /ambulance.svg {\n        proxy_pass http:\/\/127.0.0.1:5000\/ambulance\/ambulance.svg;\n    }\n' "$CONF"

echo "=== Verifying changes ==="
grep -n 'ambulance' "$CONF" | grep -E 'location|\.svg'

echo "=== Testing nginx config ==="
sudo nginx -t

echo "=== Reloading nginx ==="
sudo nginx -s reload
echo "Done - nginx reloaded!"