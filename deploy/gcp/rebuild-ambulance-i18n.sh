#!/bin/bash
# rebuild-ambulance-i18n.sh — runs on the GCP VM
# Copies updated ambulance client files, then rebuilds the frontend container.
set -e
APP=/opt/ambulance

echo "[1/5] Copying package.json (adds i18next)..."
cp /tmp/ambu_package.json "$APP/client/package.json"

echo "[2/5] Copying i18n.ts..."
cp /tmp/ambu_i18n.ts "$APP/client/src/i18n.ts"

echo "[3/5] Copying main.tsx..."
cp /tmp/ambu_main.tsx "$APP/client/src/main.tsx"

echo "[4/5] Copying LoginPage.tsx..."
cp /tmp/ambu_LoginPage.tsx "$APP/client/src/pages/LoginPage.tsx"

echo "[5/5] Rebuilding ambulance frontend container..."
cd "$APP"
docker compose -f docker-compose.ambulance-fix.yml build --no-cache ambulance-frontend
docker compose -f docker-compose.ambulance-fix.yml up -d --force-recreate ambulance-frontend

sleep 3
echo "=== Container status ==="
docker ps --format "{{.Names}}|{{.Status}}" | grep ambulance-frontend

echo "=== Verifying i18n in bundle ==="
docker exec ambulance-frontend-1 sh -c \
  "grep -l 'ambu_lang\|AmbuLink' /usr/share/nginx/html/ambulance/assets/*.js 2>/dev/null | head -1 && echo 'OK' || echo 'MISSING'"

echo "=== DONE ==="
