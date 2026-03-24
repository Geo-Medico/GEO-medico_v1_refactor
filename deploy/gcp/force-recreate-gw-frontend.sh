#!/usr/bin/env bash
set -e
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate api-gateway frontend
echo "=== STATUS ==="
docker ps --format "{{.Names}}|{{.Status}}"
