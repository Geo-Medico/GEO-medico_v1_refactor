#!/usr/bin/env bash
set -euo pipefail
APP=/opt/healthcare

echo "=== Staging nurse module files ==="
cp /tmp/nurses.js   $APP/services/user-service/src/routes/nurses.js
cp /tmp/auth.js     $APP/services/user-service/src/routes/auth.js

# user-service index.js: the uploaded /tmp/index.js is the user-service one
# It's safe because we also uploaded api-gateway index via a different name
cp /tmp/index.js    $APP/services/user-service/src/index.js

# api-gateway - uploaded separately via SCP below
# Frontend pages
cp /tmp/Register.jsx      $APP/frontend/src/pages/Register.jsx
cp /tmp/AdminUsers.jsx    $APP/frontend/src/pages/AdminUsers.jsx
cp /tmp/NurseDashboard.jsx $APP/frontend/src/pages/NurseDashboard.jsx
cp /tmp/App.jsx           $APP/frontend/src/App.jsx
cp /tmp/Navigation.jsx    $APP/frontend/src/components/Navigation.jsx

echo "=== Files staged. Now rebuilding ==="
cd $APP
DC="docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production"

echo "--- Rebuilding user-service ---"
$DC build --no-cache user-service
$DC up -d --force-recreate user-service

echo "--- Rebuilding api-gateway ---"
# Copy api-gateway index (already in /tmp as gw_index.js)
cp /tmp/gw_index.js $APP/api-gateway/src/index.js
$DC build --no-cache api-gateway
$DC up -d --force-recreate api-gateway

echo "--- Rebuilding frontend ---"
$DC build --no-cache frontend
$DC up -d --force-recreate frontend

sleep 8
echo "--- Container status ---"
$DC ps --format "table {{.Name}}\t{{.Status}}"
echo "=== Nurse module deploy complete ==="
