#!/usr/bin/env bash
set -e
cd /opt/healthcare

echo "=== Applying virtual-care DB migration ==="
docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcare < /tmp/patch-virtual-care.sql
echo "Migration done"

echo "=== Copying user-service files ==="
cp /tmp/virtualCare.js services/user-service/src/routes/virtualCare.js

echo "=== Building user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service
sleep 3
docker ps --format "{{.Names}}|{{.Status}}" | grep user-service

echo "=== Copying frontend files ==="
cp /tmp/Navigation.jsx frontend/src/components/Navigation.jsx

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

echo "=== DONE: VirtualCare portal deployed ==="
