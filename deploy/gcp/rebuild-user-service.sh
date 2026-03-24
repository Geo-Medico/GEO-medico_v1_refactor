#!/usr/bin/env bash
set -e
echo "=== Copying user-service files ==="
cd /opt/healthcare
cp /tmp/user-service-index.js services/user-service/src/index.js
mkdir -p services/user-service/src/routes
cp /tmp/geoAdmin.js services/user-service/src/routes/geoAdmin.js

echo "=== Building user-service (verbose) ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service

echo "=== Starting user-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service

sleep 6
docker ps --filter name=healthcare-user-service-1
echo "=== user-service DONE ==="
