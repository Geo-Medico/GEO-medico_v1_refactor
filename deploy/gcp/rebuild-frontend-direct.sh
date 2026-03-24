#!/usr/bin/env bash
set -e
echo "=== Direct frontend image build ==="
cd /opt/healthcare
# Build directly with docker build using the frontend directory as context
docker build --no-cache \
  --build-arg VITE_API_URL=/api \
  --build-arg VITE_USER_API_URL=/api/users \
  --build-arg VITE_AUTH_API_URL=/api \
  --build-arg VITE_VOICE_SERVICE_URL=/api/voice-symptoms \
  -t healthcare-frontend:latest \
  -f frontend/Dockerfile \
  frontend/

echo "=== Stopping old frontend container ==="
docker stop healthcare-frontend-1 || true
docker rm healthcare-frontend-1 || true

echo "=== Starting new frontend via compose ==="
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d frontend

echo "=== Waiting 5s ==="
sleep 5

echo "=== Status ==="
docker ps --filter name=healthcare-frontend-1

echo "=== Bundle files ==="
docker exec healthcare-frontend-1 ls /usr/share/nginx/html/assets/

echo "=== Checking PatientLookupField in bundle ==="
docker exec healthcare-frontend-1 grep -c PatientLookup /usr/share/nginx/html/assets/*.js || echo "NOT FOUND"

echo "=== Image timestamp ==="
docker image ls --format "{{.ID}} {{.CreatedAt}}" healthcare-frontend

echo "DONE"
