#!/bin/bash
# Test if the dependants route exists and if gateway proxies to it
echo "=== 1. Check user-service logs for route errors ==="
docker logs --tail=20 healthcare-user-service-1 2>&1

echo ""
echo "=== 2. Direct call to user-service on port 3001 ==="
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/patients/5/dependants 2>/dev/null || echo "connection refused"

echo ""
echo "=== 3. Gateway call on port 8080 ==="
curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/api/patients/5/dependants 2>/dev/null || echo "connection refused"

echo ""
echo "=== 4. Check gateway routing for /api/patients ==="
grep -n "patients" /opt/healthcare/services/api-gateway/src/index.js 2>/dev/null | head -10

echo ""
echo "=== 5. Last lines of patients.js ==="
tail -30 /opt/healthcare/services/user-service/src/routes/patients.js
