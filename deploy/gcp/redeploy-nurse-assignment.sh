#!/bin/bash
set -e
APP=/opt/healthcare

echo "[1/2] Copying changed files..."
cp /tmp/HospitalAdmin.jsx $APP/frontend/src/pages/HospitalAdmin.jsx
cp /tmp/nurses.js         $APP/services/user-service/src/routes/nurses.js

echo "[2/2] Rebuilding frontend + user-service (nohup)..."
cd $APP
nohup bash -c "
  docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend user-service \
  && docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend user-service \
  && echo 'ALL DONE'
" > /tmp/nurse-assignment-redeploy.log 2>&1 &

echo "BUILD STARTED -- PID=$! -- tail /tmp/nurse-assignment-redeploy.log to watch"
