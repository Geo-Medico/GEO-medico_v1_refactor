#!/bin/bash
APP=/opt/healthcare

echo "[1/3] Copying changed files..."
cp /tmp/HospitalAdmin.jsx  $APP/frontend/src/pages/HospitalAdmin.jsx
cp /tmp/nurses.js          $APP/services/user-service/src/routes/nurses.js
cp /tmp/Provider.js        $APP/services/provider-service/src/models/Provider.js

echo "[2/3] Rebuilding containers (nohup)..."
cd $APP
nohup bash -c "
  docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend user-service provider-service \
  && docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend user-service provider-service \
  && echo 'ALL_DONE'
" > /tmp/schedule-feature-deploy.log 2>&1 &

echo "BUILD STARTED -- PID=$! -- tail /tmp/schedule-feature-deploy.log to watch"
