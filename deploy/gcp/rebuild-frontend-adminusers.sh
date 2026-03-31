#!/usr/bin/env bash
set -e
echo "=== Copying AdminUsers.jsx ==="
cd /opt/healthcare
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
docker ps --filter name=healthcare-frontend-1
echo "=== DONE ==="
