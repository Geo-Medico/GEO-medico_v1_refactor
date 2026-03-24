#!/usr/bin/env bash
set -e
echo "=== Copying frontend files ==="
cd /opt/healthcare
cp /tmp/GeoAdmin.jsx frontend/src/pages/GeoAdmin.jsx
cp /tmp/Navigation.jsx frontend/src/components/Navigation.jsx
cp /tmp/App.jsx frontend/src/App.jsx
cp /tmp/Register.jsx frontend/src/pages/Register.jsx

echo "=== Building frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache frontend

echo "=== Stopping old frontend ==="
docker stop healthcare-frontend-1 || true
docker rm   healthcare-frontend-1 || true

echo "=== Starting new frontend ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d frontend

sleep 5
docker ps --filter name=healthcare-frontend-1
echo "=== frontend DONE ==="
