#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/healthcare
DC="docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production"

echo "=== Deploying nurse module ==="
cd "$APP_DIR"

echo "--- Rebuilding user-service ---"
$DC build --no-cache user-service
$DC up -d --force-recreate user-service

echo "--- Rebuilding api-gateway ---"
$DC build --no-cache api-gateway
$DC up -d --force-recreate api-gateway

echo "--- Rebuilding frontend ---"
$DC build --no-cache frontend
$DC up -d --force-recreate frontend

echo "--- Waiting 10s for services to settle ---"
sleep 10

echo "--- Service status ---"
$DC ps --format "table {{.Name}}\t{{.Status}}"

echo "=== Nurse module deploy complete ==="
