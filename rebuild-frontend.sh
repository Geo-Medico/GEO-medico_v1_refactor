#!/bin/bash
set -e
echo "=== Copying updated frontend files ==="
sudo cp /tmp/App.jsx /opt/healthcare/frontend/src/App.jsx
sudo cp /tmp/HospitalDashboard.jsx /opt/healthcare/frontend/src/pages/HospitalDashboard.jsx
sudo cp /tmp/Navigation.jsx /opt/healthcare/frontend/src/components/Navigation.jsx

echo "=== Rebuilding frontend container ==="
sudo bash -c "cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | tail -10"
sudo bash -c "cd /opt/healthcare && docker compose up -d frontend"
echo "=== Done ==="
sudo docker ps | grep frontend
