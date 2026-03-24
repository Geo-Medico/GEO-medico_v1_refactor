#!/bin/bash
set -e

# Copy backend files
cp /tmp/DepartmentRolePolicy.js /opt/healthcare/services/provider-service/src/models/DepartmentRolePolicy.js
cp /tmp/hospitalAdmin.js /opt/healthcare/services/provider-service/src/routes/hospitalAdmin.js
cp /tmp/database.js /opt/healthcare/services/provider-service/src/config/database.js

# Copy frontend files
cp /tmp/DeptRoleMatrix.jsx /opt/healthcare/frontend/src/components/DeptRoleMatrix.jsx
cp /tmp/HospitalAdmin.jsx /opt/healthcare/frontend/src/pages/HospitalAdmin.jsx
cp /tmp/HospitalDepartment.jsx /opt/healthcare/frontend/src/pages/HospitalDepartment.jsx

echo "=== All files copied ==="

# Restart provider-service (just restart container, no rebuild needed — node files hot-reloaded would need rebuild though)
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate provider-service
echo "=== Provider service restarted ==="

# Rebuild and restart frontend
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend 2>&1 | tail -20
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend
echo "=== Frontend rebuilt and restarted ==="

docker ps | grep -E "provider|frontend"
