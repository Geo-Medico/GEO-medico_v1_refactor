#!/bin/bash
set -e
# Copy fixed file into the services build context
sudo cp /tmp/hospitalBilling.js /opt/healthcare/services/provider-service/src/routes/hospitalBilling.js
# Rebuild image from updated source
cd /opt/healthcare
sudo docker compose build provider-service
sudo docker compose up -d provider-service
sleep 4
docker ps --filter name=provider-service
