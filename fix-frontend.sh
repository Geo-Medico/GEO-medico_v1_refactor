#!/bin/bash
echo "=== Frontend container status ==="
sudo docker inspect healthcare-frontend-1 --format '{{.State.Status}} {{.State.Error}}'

echo "=== Frontend logs ==="
sudo docker logs healthcare-frontend-1 2>&1

echo "=== Starting frontend ==="
sudo bash -c "cd /opt/healthcare && docker compose up -d frontend"

echo "=== All containers ==="
sudo docker ps | grep -E "frontend|NAMES"
