#!/bin/bash
set -e

SRC="/etc/nginx/sites-available/healthcare"
DST="/etc/nginx/sites-enabled/healthcare"

echo "Removing stray closing brace from end of config..."
# Remove the last standalone } that's outside any block
sudo python3 -c "
with open('$SRC', 'r') as f:
    content = f.read()

# Find the last } that's on its own line at the end (after the server block closes)
import re
# Remove trailing standalone } if it appears after the server block
# The server block closes with a single }, followed only by comments and a stray }
lines = content.rstrip().split('\n')
# Remove last line if it's just '}'
if lines[-1].strip() == '}':
    # Check if the second-to-last meaningful line is also a } (the real server block close)
    for i in range(len(lines)-2, -1, -1):
        stripped = lines[i].strip()
        if stripped and not stripped.startswith('#'):
            if stripped == '}':
                # The previous real line is also }, safe to remove the trailing one
                lines.pop()
                print('Removed trailing stray }')
            break

with open('$SRC', 'w') as f:
    f.write('\n'.join(lines) + '\n')
"

echo "Copying to sites-enabled..."
sudo cp "$SRC" "$DST"

echo "Testing nginx config..."
sudo nginx -t

echo "Reloading nginx..."
sudo systemctl reload nginx

sleep 2
echo "Testing /asha/..."
curl -sk https://localhost/asha/ | grep -o '<title>.*</title>'
echo ""
echo "Testing /api/asha/health..."
curl -sk https://localhost/api/asha/health
echo ""
echo "Done."
