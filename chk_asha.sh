#!/bin/bash
echo "=== Direct backend test ==="
curl -m 5 -s http://localhost:3010/auth/login \
  -X POST \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""
echo "=== Gateway routing test ==="
curl -m 5 -s http://localhost:8080/api/asha/auth/login \
  -X POST \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}'
echo ""
echo "=== Backend health ==="
curl -m 5 -s http://localhost:3010/health
echo ""
echo "=== Backend network ==="
docker inspect asha-backend-1 --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}'
echo ""
echo "=== Gateway env for asha ==="
docker exec healthcare-api-gateway-1 env | grep -i asha
