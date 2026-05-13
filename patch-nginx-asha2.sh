#!/bin/bash
set -e

CONF="/etc/nginx/sites-available/healthcare"

# Check if already patched
if grep -q "location /asha" "$CONF"; then
    echo "Already patched."
else
    echo "Patching nginx..."
    # Insert before the "location /api/" block
    sudo python3 -c "
import re, sys

with open('$CONF', 'r') as f:
    content = f.read()

asha_block = '''
    # ASHA Didi Frontend
    location /asha/ {
        limit_req zone=frontend burst=40 nodelay;
        limit_req_status 429;
        proxy_pass         http://127.0.0.1:5001/;
        proxy_http_version 1.1;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
    }

'''

marker = '    # \xe2\x94\x80\xe2\x94\x80 General API Gateway'
if marker in content:
    content = content.replace(marker, asha_block + marker)
    with open('$CONF', 'w') as f:
        f.write(content)
    print('Inserted /asha/ block')
else:
    print('Marker not found, trying fallback...')
    # Fallback: insert before 'location /api/ {'
    content = content.replace('    location /api/ {', asha_block + '    location /api/ {', 1)
    with open('$CONF', 'w') as f:
        f.write(content)
    print('Inserted /asha/ block via fallback')
"
fi

echo "Testing config..."
sudo nginx -t

echo "Reloading nginx..."
sudo systemctl reload nginx

echo "Verifying..."
curl -sk https://localhost/asha/ | grep -o '<title>.*</title>' | head -1 || echo "No title found"
echo "Done."
