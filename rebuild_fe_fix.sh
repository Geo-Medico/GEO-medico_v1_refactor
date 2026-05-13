#!/bin/bash
set -e
cd /tmp/asha-rebuild

echo "=== Building frontend with fixes ==="
docker build \
  --build-arg VITE_API_BASE_URL=/api/asha \
  -t asha-frontend:latest \
  .

echo "=== Restarting frontend container ==="
docker rm -f asha-frontend-1 || true
docker run -d \
  --name asha-frontend-1 \
  --restart unless-stopped \
  --network healthcare_healthcare-network \
  -p 0.0.0.0:5001:80 \
  asha-frontend:latest

echo "=== Verifying ==="
sleep 3
curl -m 5 -s http://localhost:5001/ | grep -o '<title>.*</title>'
echo "Done"
