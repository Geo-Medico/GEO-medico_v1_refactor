#!/usr/bin/env bash
set -e
# Copy backend file
cp /tmp/beds.js /opt/healthcare/services/provider-service/src/routes/beds.js
# Copy frontend files
cp /tmp/DepartmentAppointments.jsx /opt/healthcare/frontend/src/pages/DepartmentAppointments.jsx
cp /tmp/Appointments.jsx /opt/healthcare/frontend/src/pages/Appointments.jsx

# Restart provider-service (hot copy, no rebuild needed for node)
docker cp /opt/healthcare/services/provider-service/src/routes/beds.js healthcare-provider-service-1:/app/src/routes/beds.js
docker restart healthcare-provider-service-1

# Rebuild and restart frontend
cd /opt/healthcare
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production build --no-cache frontend
docker compose -f docker-compose.yml -f deploy/gcp/docker-compose.prod.yml --env-file .env.production up -d --force-recreate frontend

docker ps --format "{{.Names}}|{{.Status}}" | grep -E "provider|frontend"
