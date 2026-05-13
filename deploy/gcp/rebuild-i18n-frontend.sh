#!/bin/bash
# rebuild-i18n-frontend.sh — runs on the GCP VM
# Copies updated i18n.js and Landing.jsx into the source tree, then rebuilds the frontend container.
set -e
APP=/opt/healthcare

echo "[1/4] Copying i18n.js..."
cp /tmp/i18n.js "$APP/frontend/src/i18n.js"

echo "[2/4] Copying Landing.jsx..."
cp /tmp/Landing.jsx "$APP/frontend/src/pages/Landing.jsx"

echo "[3/4] Rebuilding frontend container (no-cache)..."
cd "$APP"
docker compose \
  -f docker-compose.yml \
  -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production \
  build --no-cache frontend

echo "[4/4] Restarting frontend container..."
docker compose \
  -f docker-compose.yml \
  -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production \
  up -d --force-recreate frontend

echo ""
echo "=== Container status ==="
docker ps --format "{{.Names}}|{{.Status}}" | grep frontend

echo ""
echo "=== Verifying Odia key in bundle ==="
docker exec healthcare-frontend-1 sh -c \
  "grep -l 'medtransport' /usr/share/nginx/html/assets/*.js 2>/dev/null | head -1 && echo 'KEY FOUND' || echo 'KEY MISSING'"

echo "=== DONE ==="
