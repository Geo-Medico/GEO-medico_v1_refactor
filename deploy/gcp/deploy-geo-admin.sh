#!/usr/bin/env bash
set -e

echo "=== GEOMEDICO Admin Feature Deployment ==="

cd /opt/healthcare

# ABDM override — included automatically if file is present
_ABDM_FLAGS=""; [[ -f docker-compose.abdm.yml ]] && _ABDM_FLAGS="-f docker-compose.abdm.yml"

# --- user-service ---
echo "--- Copying user-service files ---"
cp /tmp/user-service-index.js services/user-service/src/index.js
mkdir -p services/user-service/src/routes
cp /tmp/geoAdmin.js services/user-service/src/routes/geoAdmin.js

# --- api-gateway ---
echo "--- Copying api-gateway files ---"
cp /tmp/api-gateway-index.js services/api-gateway/src/index.js

# --- frontend ---
echo "--- Copying frontend files ---"
cp /tmp/GeoAdmin.jsx frontend/src/pages/GeoAdmin.jsx
cp /tmp/Navigation.jsx frontend/src/components/Navigation.jsx
cp /tmp/App.jsx frontend/src/App.jsx
cp /tmp/Register.jsx frontend/src/pages/Register.jsx

# --- Rebuild user-service ---
echo "=== Rebuilding user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  up -d --force-recreate user-service
sleep 6
docker ps --filter name=healthcare-user-service-1 --format "{{.Names}}|{{.Status}}"

# --- Rebuild api-gateway ---
echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  build --no-cache api-gateway
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  up -d --force-recreate api-gateway
sleep 5
docker ps --filter name=healthcare-api-gateway-1 --format "{{.Names}}|{{.Status}}"

# --- Rebuild frontend ---
echo "=== Rebuilding frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  build --no-cache frontend
docker stop healthcare-frontend-1 || true
docker rm   healthcare-frontend-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml $_ABDM_FLAGS --env-file .env.production \
  up -d frontend
sleep 5
docker ps --filter name=healthcare-frontend-1 --format "{{.Names}}|{{.Status}}"

echo "=== All services redeployed. DONE ==="
