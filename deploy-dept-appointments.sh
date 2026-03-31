#!/bin/bash
set -e
cp /tmp/DepartmentAppointments.jsx /opt/healthcare/frontend/src/pages/DepartmentAppointments.jsx
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend 2>&1 | tail -8
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend
sleep 3
docker ps --format "{{.Names}} | {{.Status}}" | grep frontend
echo "Deploy done"