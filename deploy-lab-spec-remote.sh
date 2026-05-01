#!/usr/bin/env bash
set -euo pipefail
cd /opt/healthcare
echo "[1/3] Copying LabPortal.jsx ..."
cp /tmp/LabPortal.jsx frontend/src/pages/LabPortal.jsx
echo "[2/3] Rebuilding frontend container ..."
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend
echo "[3/3] Restarting frontend container ..."
docker stop healthcare-frontend-1 || true
docker rm   healthcare-frontend-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d frontend
sleep 5
docker ps --filter name=healthcare-frontend-1
echo "DONE"
