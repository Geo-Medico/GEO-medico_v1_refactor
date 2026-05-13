#!/bin/bash
set -e
echo "=== Building user-service (correct context) ==="
cd /opt/healthcare/services
sudo docker build -t healthcare-user-service -f user-service/Dockerfile .

echo "=== Getting current user-service env/network ==="
NET=$(sudo docker inspect healthcare-user-service-1 --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo "Network: $NET"

echo "=== Restarting ==="
sudo docker stop healthcare-user-service-1
sudo docker rm healthcare-user-service-1

sudo docker run -d --name healthcare-user-service-1 \
  --network "$NET" \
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

echo "Waiting 8s..."; sleep 8
echo "=== Status ==="
sudo docker ps --filter name=healthcare-user-service-1
echo "=== Logs ==="
sudo docker logs healthcare-user-service-1 --tail=20 2>&1