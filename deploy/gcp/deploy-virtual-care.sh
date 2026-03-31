#!/usr/bin/env bash
# deploy-virtual-care.sh  —  Virtual Care system deployment
# Run on VM: sudo bash /tmp/deploy-virtual-care.sh
set -e

echo "=== GeoMedico Virtual Care Deployment ==="

cd /opt/healthcare

# ── 1. Run DB migration ────────────────────────────────────────────────────
echo "--- Applying Virtual Care DB migration ---"
docker exec -i healthcare-postgres-1 psql -U postgres -d healthcaredb \
  < /tmp/patch-virtual-care.sql
echo "--- Migration done ---"

# ── 2. user-service ────────────────────────────────────────────────────────
echo "--- Updating user-service ---"
cp /tmp/user-service-index.js    services/user-service/src/index.js
mkdir -p services/user-service/src/routes
cp /tmp/virtualCare.js           services/user-service/src/routes/virtualCare.js

# ── 3. api-gateway ─────────────────────────────────────────────────────────
echo "--- Updating api-gateway ---"
cp /tmp/api-gateway-index.js     services/api-gateway/src/index.js

# ── 4. Frontend pages ──────────────────────────────────────────────────────
echo "--- Updating frontend pages ---"
mkdir -p frontend/src/pages
cp /tmp/VirtualCareAdmin.jsx     frontend/src/pages/VirtualCareAdmin.jsx
cp /tmp/VirtualCareCenter.jsx    frontend/src/pages/VirtualCareCenter.jsx
cp /tmp/App.jsx                  frontend/src/App.jsx
cp /tmp/Landing.jsx              frontend/src/pages/Landing.jsx
cp /tmp/Register.jsx             frontend/src/pages/Register.jsx
cp /tmp/i18n.js                  frontend/src/i18n.js

# ── 5. Rebuild user-service ────────────────────────────────────────────────
echo "=== Rebuilding user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  up -d --force-recreate user-service
sleep 6
docker ps --filter name=healthcare-user-service-1 --format "{{.Names}}|{{.Status}}"

# ── 6. Rebuild api-gateway ─────────────────────────────────────────────────
echo "=== Rebuilding api-gateway ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache api-gateway
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  up -d --force-recreate api-gateway
sleep 5
docker ps --filter name=healthcare-api-gateway-1 --format "{{.Names}}|{{.Status}}"

# ── 7. Rebuild frontend ────────────────────────────────────────────────────
echo "=== Rebuilding frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  build --no-cache frontend
docker stop healthcare-frontend-1 || true
docker rm   healthcare-frontend-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production \
  up -d frontend
sleep 5
docker ps --filter name=healthcare-frontend-1 --format "{{.Names}}|{{.Status}}"

echo "=== Virtual Care deployment DONE ==="
