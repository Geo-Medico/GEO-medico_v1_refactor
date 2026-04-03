#!/usr/bin/env bash
# =============================================================================
# rebuild-demo-requests.sh  —  Run ON the production VM (as deploy user)
#
# Copies uploaded files into place, then rebuilds user-service and frontend.
# The demo_requests table is created automatically when user-service starts
# (via initDatabase() in database.js — CREATE TABLE IF NOT EXISTS).
# =============================================================================
set -e
cd /opt/healthcare

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  GEOMEDICO  ·  Deploy: Request-a-Demo feature        ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# ─── 1. Backend — user-service ───────────────────────────────────────────────
echo "▶  [1/4] Placing backend files..."

mkdir -p services/user-service/src/routes
mkdir -p services/user-service/src/config

cp /tmp/demoRequests.js          services/user-service/src/routes/demoRequests.js
cp /tmp/user-service-index.js    services/user-service/src/index.js
cp /tmp/user-service-database.js services/user-service/src/config/database.js

echo "    routes/demoRequests.js  ✓"
echo "    src/index.js            ✓"
echo "    config/database.js      ✓"

# ─── 2. Frontend — pages + router ────────────────────────────────────────────
echo ""
echo "▶  [2/4] Placing frontend files..."

mkdir -p frontend/src/pages

cp /tmp/RequestDemo.jsx frontend/src/pages/RequestDemo.jsx
cp /tmp/App.jsx         frontend/src/App.jsx
cp /tmp/GeoAdmin.jsx    frontend/src/pages/GeoAdmin.jsx
cp /tmp/Landing.jsx     frontend/src/pages/Landing.jsx

echo "    pages/RequestDemo.jsx ✓"
echo "    App.jsx               ✓"
echo "    pages/GeoAdmin.jsx    ✓"
echo "    pages/Landing.jsx     ✓"

# ─── 3. Rebuild & restart user-service ───────────────────────────────────────
echo ""
echo "▶  [3/4] Rebuilding user-service..."

docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service

docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service

echo "    Waiting for user-service to be healthy..."
for i in $(seq 1 20); do
  STATUS=$(docker inspect --format='{{.State.Health.Status}}' healthcare-user-service-1 2>/dev/null || echo "starting")
  if [ "$STATUS" = "healthy" ] || [ "$STATUS" = "running" ]; then
    echo "    user-service is up ✓"
    break
  fi
  sleep 2
done

docker ps --format "{{.Names}}|{{.Status}}" | grep user-service || true

# ─── 4. Rebuild & restart frontend ───────────────────────────────────────────
echo ""
echo "▶  [4/4] Rebuilding frontend..."

docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache frontend

docker stop healthcare-frontend-1 2>/dev/null || true
docker rm   healthcare-frontend-1 2>/dev/null || true

docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d frontend

echo "    Waiting for frontend to start..."
sleep 6
docker ps --format "{{.Names}}|{{.Status}}" | grep frontend || true

# ─── Health check ─────────────────────────────────────────────────────────────
echo ""
echo "▶  Health check..."
sleep 2
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/health || echo "000")
if [ "$HTTP_CODE" = "200" ]; then
  echo "    API gateway /health → 200 ✓"
else
  echo "    ⚠  API gateway returned HTTP $HTTP_CODE — check logs if unexpected"
fi

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  ✅  Deploy complete!                                 ║"
echo "║                                                      ║"
echo "║  /request-demo      → public demo request form      ║"
echo "║  /geo-admin tab 3   → Demo Requests (admin view)    ║"
echo "║                                                      ║"
echo "║  NOTE: demo_requests table is auto-created by        ║"
echo "║  initDatabase() on user-service startup.             ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
