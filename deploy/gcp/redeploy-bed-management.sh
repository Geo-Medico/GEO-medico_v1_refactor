#!/bin/bash
set -e

echo "=== Bed Management Deployment ==="

# Copy files to correct locations
cp /tmp/beds.js                   /opt/healthcare/services/provider-service/src/routes/beds.js
cp /tmp/provider-index.js         /opt/healthcare/services/provider-service/src/index.js
cp /tmp/gateway-index.js          /opt/healthcare/services/api-gateway/src/index.js
cp /tmp/users.js                  /opt/healthcare/services/user-service/src/routes/users.js
cp /tmp/HospitalAdmin.jsx         /opt/healthcare/frontend/src/pages/HospitalAdmin.jsx
cp /tmp/HospitalDepartment.jsx    /opt/healthcare/frontend/src/pages/HospitalDepartment.jsx

echo "Files copied."

cd /opt/healthcare

# Rebuild provider-service (new beds route)
echo "=== Rebuilding provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache provider-service

# Rebuild api-gateway (new /api/beds + /api/nurses proxies)
echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache api-gateway

# Rebuild user-service (hospital role added to users list)
echo "=== Rebuilding user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache user-service

# Rebuild frontend (HospitalAdmin + HospitalDepartment pages)
echo "=== Rebuilding frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache frontend

# Restart all rebuilt services
echo "=== Restarting services ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  up -d --force-recreate provider-service api-gateway user-service frontend

sleep 5
echo "=== Container Status ==="
docker ps --format "{{.Names}}|{{.Status}}" | grep -E "provider|gateway|user|frontend"

echo "ALL_DONE"
