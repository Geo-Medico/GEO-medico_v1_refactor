#!/bin/bash
echo "=== Gateway container index.js ASHA route ==="
docker exec healthcare-api-gateway-1 grep -n "asha" /app/src/index.js

echo ""
echo "=== Simulate browser request (with Origin header) ==="
curl -m 10 -s -X POST http://127.0.0.1:8080/api/asha/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://geomedico.com' \
  -H 'Referer: https://geomedico.com/asha/' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""

echo ""
echo "=== HTTPS with browser-like headers ==="
curl -m 10 -sk -X POST https://127.0.0.1/api/asha/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://geomedico.com' \
  -H 'Referer: https://geomedico.com/asha/' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""

echo ""
echo "=== Backend logs last 10 ==="
docker logs asha-backend-1 --tail 10
