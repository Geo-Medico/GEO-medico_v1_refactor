#!/usr/bin/env bash
set -e
cd /opt/healthcare
cp /tmp/users.js services/user-service/src/routes/users.js
cp /tmp/User.js  services/user-service/src/models/User.js
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml \
  --env-file .env.production up -d --force-recreate user-service
sleep 4
docker ps --format "{{.Names}}|{{.Status}}" | grep user-service
echo "=== DONE ==="
