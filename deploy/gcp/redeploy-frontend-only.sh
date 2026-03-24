#!/bin/bash
set -e
APP=/opt/healthcare
COMPOSE="docker compose -f $APP/docker-compose.yml -f $APP/deploy/gcp/docker-compose.prod.yml --env-file $APP/.env.production"

echo "[1/4] Copying frontend files..."
cp /tmp/Register.jsx   $APP/frontend/src/pages/Register.jsx
cp /tmp/AdminUsers.jsx $APP/frontend/src/pages/AdminUsers.jsx
cp /tmp/NurseDashboard.jsx $APP/frontend/src/pages/NurseDashboard.jsx
cp /tmp/App.jsx        $APP/frontend/src/App.jsx
cp /tmp/Navigation.jsx $APP/frontend/src/components/Navigation.jsx

echo "[2/4] Copying user-service files..."
cp /tmp/nurses.js   $APP/services/user-service/src/routes/nurses.js
cp /tmp/auth.js     $APP/services/user-service/src/routes/auth.js
cp /tmp/index.js    $APP/services/user-service/src/index.js

echo "[3/4] Copying api-gateway file..."
cp /tmp/gw_index.js $APP/api-gateway/src/index.js

echo "[4/4] Rebuilding all three containers (nohup)..."
cd $APP
nohup bash -c "
  docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend user-service api-gateway \
  && docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend user-service api-gateway \
  && echo 'ALL DONE'
" > /tmp/nurse-redeploy.log 2>&1 &

echo "BUILD STARTED — PID=$! — tail /tmp/nurse-redeploy.log to watch"
