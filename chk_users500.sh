#!/bin/bash
echo "=== Backend logs ==="
docker logs asha-backend-1 --tail 30

echo ""
echo "=== Test /users?role=asha directly ==="
TOKEN=$(curl -s -X POST http://localhost:3010/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])" 2>/dev/null)
echo "Token obtained: ${TOKEN:0:20}..."
curl -s -w "\nHTTP_STATUS: %{http_code}" http://localhost:3010/users?role=asha \
  -H "Authorization: Bearer $TOKEN"
