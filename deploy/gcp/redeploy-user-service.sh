#!/usr/bin/env bash
set -e
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache user-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate user-service
docker ps --format "{{.Names}}|{{.Status}}" | grep user
