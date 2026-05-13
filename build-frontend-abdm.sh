#!/usr/bin/env bash
set -e
cd /opt/healthcare
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  build --no-cache frontend 2>&1 | tail -8
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.abdm.yml \
  up -d --no-deps frontend
docker ps --filter name=healthcare-frontend --format "{{.Names}} {{.Status}}"
