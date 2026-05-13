#!/bin/bash
set -e

CONF="/etc/nginx/sites-available/geomedico-ssl"

if grep -q "location /asha" "$CONF"; then
    echo "Already patched."
else
    echo "Adding /asha/ block to geomedico-ssl..."
    sudo python3 -c "
with open('$CONF', 'r') as f:
    content = f.read()

asha_block = '''    # ASHA Didi Frontend
    location /asha/ {
        proxy_pass         http://127.0.0.1:5001/;
        proxy_http_version 1.1;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
    }

    location /asha {
        return 301 /asha/;
    }

'''

# Insert before the /api/ location block
content = content.replace('    # API gateway\n    location /api/ {',
    asha_block + '    # API gateway\n    location /api/ {', 1)

with open('$CONF', 'w') as f:
    f.write(content)
print('Done')
"
fi

echo "Testing config..."
sudo nginx -t

echo "Reloading nginx..."
sudo systemctl reload nginx

sleep 2
echo "Testing /asha/..."
curl -sk https://localhost/asha/ | grep -o '<title>.*</title>'
echo ""
echo "Done."
