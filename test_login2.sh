#!/bin/bash
echo "=== Login via HTTPS ==="
curl -m 10 -sk -X POST https://127.0.0.1/api/asha/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""
echo "=== Login via gateway direct ==="
curl -m 10 -s -X POST http://127.0.0.1:8080/api/asha/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"priya@asha.geomedico.com","password":"Asha@123"}'
echo ""
