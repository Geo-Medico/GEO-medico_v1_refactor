#!/bin/bash
set -e
echo "=== Copying CarePlanAdmin.jsx ==="
sudo cp /tmp/CarePlanAdmin.jsx /opt/healthcare/frontend/src/pages/CarePlanAdmin.jsx
echo "=== Rebuilding frontend ==="
sudo bash -c "cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | tail -8"
sudo bash -c "cd /opt/healthcare && docker compose up -d frontend"
echo "=== Done ==="
sudo docker ps | grep frontend
