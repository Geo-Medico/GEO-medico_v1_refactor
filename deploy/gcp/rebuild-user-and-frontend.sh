#!/usr/bin/env bash
set -e
cd /opt/healthcare

echo "=== Copying user-service files ==="
cp /tmp/User.js   services/user-service/src/models/User.js
cp /tmp/users.js  services/user-service/src/routes/users.js

echo "=== Building user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service
sleep 3
docker ps --format "{{.Names}}|{{.Status}}" | grep user-service

echo "=== Copying AdminUsers.jsx ==="
cp /tmp/AdminUsers.jsx frontend/src/pages/AdminUsers.jsx

echo "=== Building frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache frontend

echo "=== Restarting frontend ==="
docker stop healthcare-frontend-1 || true
docker rm   healthcare-frontend-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d frontend
sleep 5
docker ps --format "{{.Names}}|{{.Status}}" | grep frontend

echo "=== DONE ==="
