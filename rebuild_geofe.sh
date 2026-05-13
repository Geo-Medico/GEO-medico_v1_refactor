#!/bin/bash
set -e
SRC=/tmp/geo-fe-src

echo "=== Rebuilding healthcare-frontend image ==="
cd $SRC

docker build \
  --build-arg VITE_API_URL=/api \
  --build-arg VITE_USER_API_URL=/api/users \
  --build-arg VITE_AUTH_API_URL=/api \
  --build-arg VITE_VOICE_SERVICE_URL=/api/voice-symptoms \
  --build-arg VITE_OLLAMA_URL=http://localhost:11434 \
  --build-arg VITE_OLLAMA_MODEL=gemma:2b \
  -t healthcare-frontend:latest \
  .

echo "=== Restarting frontend container ==="
docker rm -f healthcare-frontend-1 || true
docker run -d \
  --name healthcare-frontend-1 \
  --restart unless-stopped \
  --network healthcare_healthcare-network \
  -p 127.0.0.1:3000:3000 \
  --label com.docker.compose.project=healthcare \
  --label com.docker.compose.service=frontend \
  healthcare-frontend:latest

echo "=== Verifying ==="
sleep 3
curl -m 5 -s http://localhost:3000/ | grep -o '<title>.*</title>' || echo "Check manually"
echo "Done"
