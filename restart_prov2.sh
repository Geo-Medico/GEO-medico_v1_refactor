#!/bin/bash
NETWORK=$(sudo docker inspect healthcare-user-service-1 --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo "Network: $NETWORK"
sudo docker rm -f healthcare-provider-service-1 2>/dev/null
sudo docker run -d --name healthcare-provider-service-1 --network $NETWORK --restart always -e NODE_ENV=production -e JWT_SECRET=your-secret-key-change-in-production -e DEPARTMENT_JWT_SECRET=dept-secret-change-in-production -e USER_SERVICE_URL=http://user-service:3001 -e DB_HOST=postgres -e DB_PORT=5432 -e DB_NAME=healthcaredb -e DB_USER=healthcare -e DB_PASSWORD=healthcare123 -e MONGODB_URI=mongodb://mongoadmin:changeme_mongo_dev@mongodb:27017/healthcare?authSource=admin --expose 3002 healthcare-provider-service
echo 'Waiting 8s...'; sleep 8
echo '=== Status ==='; sudo docker ps --filter name=healthcare-provider-service-1
echo '=== Logs ==='; sudo docker logs healthcare-provider-service-1 --tail=20 2>&1
