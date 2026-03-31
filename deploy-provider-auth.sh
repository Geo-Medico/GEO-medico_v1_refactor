#!/bin/bash
set -e
cp /tmp/auth.js /opt/healthcare/services/provider-service/src/middleware/auth.js
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache provider-service 2>&1 | tail -8
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate provider-service
sleep 3
docker ps --format "{{.Names}} | {{.Status}}" | grep provider
echo "Provider-service deploy done"