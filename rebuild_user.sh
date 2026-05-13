#!/bin/bash
set -e
cd /opt/healthcare

# Rebuild user-service image
echo "=== Building user-service ==="
sudo docker build -t healthcare-user-service ./services/user-service

# Restart with new image
echo "=== Restarting user-service ==="
sudo docker stop healthcare-user-service-1
sudo docker rm healthcare-user-service-1

# Get current container config to preserve env
ENVS=$(sudo docker inspect healthcare-user-service-1_old --format '{{range .Config.Env}}{{.}} {{end}}' 2>/dev/null || echo "")

# Use original env from .env file
export $(cat /opt/healthcare/.env | grep -v '#' | xargs)

sudo docker run -d --name healthcare-user-service-1 \
  --network healthcare_healthcare-network \
  --restart always \
  -e NODE_ENV=production \
  -e JWT_SECRET=your-secret-key-change-in-production \
  -e POSTGRES_USER=healthcare \
  -e POSTGRES_PASSWORD=healthcare123 \
  -e POSTGRES_DB=healthcaredb \
  -e SMTP_HOST=smtp.zoho.in \
  -e SMTP_PORT=587 \
  -e SMTP_SECURE=false \
  -e SMTP_USER=admin@geomedico.com \
  -e SMTP_PASS=2SrpXxEtf0Ej \
  -e "SMTP_FROM=GeoMedico <admin@geomedico.com>" \
  -e ABDM_CLIENT_ID=SBXID_033504 \
  -e ABDM_CLIENT_SECRET=ff8648fe-6b7f-4390-be90-3ca4ddbe9bb4 \
  -e ABDM_BASE_URL=https://healthidsbx.abdm.gov.in \
  -e ABDM_GATEWAY_URL=https://dev.abdm.gov.in/gateway/v0.5/sessions \
  --expose 3001 \
  healthcare-user-service

echo "Waiting 8s..."
sleep 8
echo "=== Status ==="
sudo docker ps --filter name=healthcare-user-service-1
echo "=== Logs ==="
sudo docker logs healthcare-user-service-1 --tail=20 2>&1