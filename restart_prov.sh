#!/bin/bash
sudo docker rm -f healthcare-provider-service-1
NETWORK=healthcare_default
sudo docker run -d --name healthcare-provider-service-1 --network $NETWORK --restart always -e NODE_ENV=production -e JWT_SECRET=your-secret-key-change-in-production -e DEPARTMENT_JWT_SECRET=dept-secret-change-in-production -e USER_SERVICE_URL=http://user-service:3001 -e DB_HOST=postgres -e DB_PORT=5432 -e DB_NAME=healthcaredb -e DB_USER=healthcare -e DB_PASSWORD=healthcare123 -e MONGODB_URI=mongodb://mongoadmin:changeme_mongo_dev@mongodb:27017/healthcare?authSource=admin --expose 3002 healthcare-provider-service
echo 'Waiting 5s...'; sleep 5
echo '=== Status ==='; sudo docker ps --filter name=healthcare-provider-service-1
echo '=== Logs ==='; sudo docker logs healthcare-provider-service-1 --tail=20 2>&1
