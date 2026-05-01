#!/bin/bash
curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"2025bidip@gmail.com","password":"Admin@2025"}'
echo ""
echo "--- via gateway ---"
curl -s -X POST http://localhost:8088/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"2025bidip@gmail.com","password":"Admin@2025"}'
echo ""
