#!/bin/bash
set -e
RESP=$(curl -s -X POST https://geomedico.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"debendra@gmail.com","password":"password123"}')
echo "LOGIN: $RESP" | head -c 200
TOKEN=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))" 2>/dev/null)
echo "TOKEN_LEN: ${#TOKEN}"
curl -s -w "\nHTTP_CODE:%{http_code}" -H "Authorization: Bearer $TOKEN" https://geomedico.com/api/lab-packages
