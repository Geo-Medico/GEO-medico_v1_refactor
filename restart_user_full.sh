#!/bin/bash
set -e
NET=healthcare_healthcare-network

echo "=== Stopping old container ==="
sudo docker stop healthcare-user-service-1 2>/dev/null || true
sudo docker rm healthcare-user-service-1 2>/dev/null || true

echo "=== Starting user-service with all env vars ==="
sudo docker run -d --name healthcare-user-service-1 \
  --network "$NET" \
  --network-alias user-service \
  --restart always \
  -e NODE_ENV=production \
  -e JWT_SECRET=your-secret-key-change-in-production \
  -e DB_HOST=postgres \
  -e DB_PORT=5432 \
  -e DB_NAME=healthcaredb \
  -e DB_USER=healthcare \
  -e DB_PASSWORD=healthcare123 \
  -e MONGODB_URI=mongodb://mongoadmin:changeme_mongo_dev@mongodb:27017/healthcare?authSource=admin \
  -e MONGODB_DB=healthcare \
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

echo "Waiting 12s..."; sleep 12

echo "=== Status ==="
sudo docker ps --filter name=healthcare-user-service-1 --format "{{.Status}}"

echo "=== Logs ==="
sudo docker logs healthcare-user-service-1 --tail=20 2>&1

echo "=== Test from api-gateway ==="
sudo docker exec healthcare-api-gateway-1 node -e "
const http=require('http');
const r=http.request({hostname:'user-service',port:3001,path:'/health'},res=>{
  console.log('STATUS:',res.statusCode);
});
r.on('error',e=>console.log('ERR:',e.message));
r.end();
" 2>&1