#!/bin/bash
sudo cp /tmp/Navigation.jsx /opt/healthcare/frontend/src/components/Navigation.jsx
sudo bash -c "cd /opt/healthcare && docker compose build --no-cache frontend 2>&1 | tail -5"
sudo bash -c "cd /opt/healthcare && docker compose up -d frontend"
sudo docker ps | grep frontend
