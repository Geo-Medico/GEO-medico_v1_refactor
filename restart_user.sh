#!/bin/bash
set -e
NET=healthcare_healthcare-network
sudo docker stop healthcare-user-service-1 2>/dev/null; sudo docker rm healthcare-user-service-1 2>/dev/null

sudo docker run -d --name healthcare-user-service-1 \
  --network "$NET" \
  --restart always \
  -e NODE_ENV=production \
  -e JWT_SECRET=your-secret-key-change-in-production \
  -e DB_HOST=postgres \
  -e DB_PORT=5432 \
  -e DB_NAME=healthcaredb \
  -e DB_USER=healthcare \
  -e DB_PASSWORD=healthcare123 \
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

echo "Waiting 10s..."; sleep 10
echo "=== Status ===" ; sudo docker ps --filter name=healthcare-user-service-1
echo "=== Logs ===" ; sudo docker logs healthcare-user-service-1 --tail=25 2>&1