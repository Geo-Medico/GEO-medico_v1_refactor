#!/bin/bash
echo "=== Test via gateway (port 8080) ==="
curl -v -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"2025bidip@gmail.com","password":"Admin@2025"}'
echo ""
