#!/bin/bash
set -e
echo "=== Rebuilding asha-backend ==="
cd /tmp/asha-backend-rebuild
docker build -t asha-backend:latest .

echo "=== Restarting container ==="
docker rm -f asha-backend-1 || true
docker run -d \
  --name asha-backend-1 \
  --restart unless-stopped \
  --network healthcare_healthcare-network \
  -p 127.0.0.1:3010:3010 \
  -e NODE_ENV=production \
  -e PORT=3010 \
  -e DB_HOST=healthcare-postgres-1 \
  -e DB_PORT=5432 \
  -e DB_NAME=healthcaredb \
  -e DB_USER=healthcare \
  -e DB_PASSWORD=healthcare123 \
  -e JWT_SECRET=asha_didi_jwt_secret_CHANGE_IN_PRODUCTION \
  -e JWT_EXPIRES=24h \
  -e 'CORS_ORIGINS=https://geomedico.com,http://localhost:5001,http://localhost:8080,http://localhost:5173' \
  asha-backend:latest

# Re-add network alias for gateway DNS
sleep 3
docker network disconnect healthcare_healthcare-network asha-backend-1 || true
docker network connect --alias asha-backend healthcare_healthcare-network asha-backend-1

echo "=== Verifying ==="
sleep 3
TOKEN=$(curl -s -X POST http://localhost:3010/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])" 2>/dev/null)
echo "Login OK, testing /users..."
curl -s -w "\nHTTP_STATUS: %{http_code}" http://localhost:3010/users?role=asha \
  -H "Authorization: Bearer $TOKEN" | tail -c 200
echo ""
echo "Done"
