#!/usr/bin/env bash
set -e
cp /tmp/Landing.jsx /opt/healthcare/frontend/src/pages/Landing.jsx
cp /tmp/Navigation.jsx /opt/healthcare/frontend/src/components/Navigation.jsx
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend 2>&1 | tail -10
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend
docker ps --format "{{.Names}}|{{.Status}}" | grep frontend
echo "DEPLOY_DONE"
