#!/usr/bin/env bash
set -e
cd /opt/healthcare

echo "=== Copying provider-service files ==="
cp /tmp/providers.js  services/provider-service/src/routes/providers.js
cp /tmp/Provider.js   services/provider-service/src/models/Provider.js

echo "=== Copying frontend AdminUsers.jsx ==="
cp /tmp/AdminUsers.jsx frontend/src/pages/AdminUsers.jsx

echo "=== Building provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache provider-service

echo "=== Restarting provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate provider-service
sleep 3
docker ps --format "{{.Names}}|{{.Status}}" | grep provider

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
