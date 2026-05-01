#!/usr/bin/env bash
APP=/opt/healthcare
echo "=== Deploying Radiology AI fixes ==="
cp /tmp/LabPortal.jsx "$APP/frontend/src/pages/LabPortal.jsx"
cd "$APP"
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build frontend
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d frontend
echo "Frontend rebuilt"
cp /tmp/dicomAnalysis.js "$APP/services/medical-records-service/src/routes/dicomAnalysis.js"
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build medical-records-service
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d medical-records-service
echo "Medical-records-service rebuilt"
docker ps --format "table {{.Names}}\t{{.Status}}" | grep -E "frontend|medical-records"
echo "=== DONE ==="
