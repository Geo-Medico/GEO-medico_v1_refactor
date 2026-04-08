#!/bin/bash
# Write clean JSON to file
cat > /tmp/login_test.json << 'EOF'
{"email":"samitrkl@gmail.com","password":"90401350331978"}
EOF

echo "=== Testing user-service directly (port 3001) ==="
curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d @/tmp/login_test.json | head -c 400

echo ""
echo ""
echo "=== Testing api-gateway (port 8088) ==="
curl -s -X POST http://localhost:8088/api/auth/login \
  -H "Content-Type: application/json" \
  -d @/tmp/login_test.json | head -c 400
