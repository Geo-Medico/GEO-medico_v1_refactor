#!/bin/bash
set -e
cd /opt/healthcare
echo "=== Building provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache provider-service
echo "=== Restarting provider-service ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate provider-service
sleep 3
docker ps | grep provider
echo "=== Done ==="
