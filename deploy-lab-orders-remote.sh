#!/usr/bin/env bash
set -euo pipefail
cd /opt/healthcare
echo "[1/3] Copying labOrders.js ..."
cp /tmp/labOrders.js services/medical-records-service/src/routes/labOrders.js
echo "[2/3] Rebuilding medical-records-service container ..."
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache medical-records-service
echo "[3/3] Restarting medical-records-service container ..."
docker stop healthcare-medical-records-service-1 || true
docker rm   healthcare-medical-records-service-1 || true
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d medical-records-service
sleep 5
docker ps --filter name=healthcare-medical-records-service-1
echo "DONE"
