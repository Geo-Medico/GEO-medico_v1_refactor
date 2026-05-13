#!/bin/bash
echo "=== Test ASHA login ==="
curl -m 10 -sk -X POST https://localhost/api/asha/auth/login \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://geomedico.com' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""
echo "=== CORS headers check ==="
curl -m 5 -sk -I -X OPTIONS https://localhost/api/asha/auth/login \
  -H 'Origin: https://geomedico.com' \
  -H 'Access-Control-Request-Method: POST' | grep -i 'access-control'
