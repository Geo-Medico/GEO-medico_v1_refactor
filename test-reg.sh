#!/bin/bash
echo "=== Testing lab_admin registration ==="
curl -s -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d @/tmp/test-payload.json
echo ""
echo "=== Done ==="
