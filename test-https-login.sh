#!/bin/bash
echo "=== Test via HTTPS (geomedico.com) ==="
curl -s -X POST https://geomedico.com/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"2025bidip@gmail.com","password":"Admin@2025"}' \
  -w "\nHTTP_STATUS: %{http_code}\n"
echo ""
