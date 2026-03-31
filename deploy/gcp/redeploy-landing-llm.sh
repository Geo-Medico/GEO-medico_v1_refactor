#!/bin/bash
set -e
cp /tmp/Landing.jsx /opt/healthcare/frontend/src/pages/Landing.jsx
cp /tmp/PersonaRouterBot.jsx /opt/healthcare/frontend/src/components/PersonaRouterBot.jsx
cp /tmp/i18n.js /opt/healthcare/frontend/src/i18n.js
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend 2>&1 | tail -10
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend
sleep 3
docker ps --format "{{.Names}} | {{.Status}}" | grep frontend
echo "Deploy done"
