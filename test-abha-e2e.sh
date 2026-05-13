#!/usr/bin/env bash
set -e

# 1. Verify ABDM creds inside container
echo "=== ABDM env vars ==="
docker exec healthcare-user-service-1 env | grep ABDM

# 2. Test generate-otp (uses user-provided mobile, no auth needed at this endpoint)
echo ""
echo "=== POST /api/abha/generate-otp ==="
curl -s -X POST http://localhost:3001/api/abha/generate-otp \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9319463635"}' | head -c 500

# 3. Test gateway passthrough
echo ""
echo ""
echo "=== gateway -> /api/abha/status (expect 401 without token) ==="
curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/api/abha/status
echo ""
