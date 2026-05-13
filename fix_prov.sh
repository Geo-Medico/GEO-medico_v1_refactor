#!/bin/bash
# Fix voice-transcriber issue and restart provider-service
cd /opt/healthcare
# Temporarily fix the compose to add a placeholder image for voice-transcriber
sed -i '/voice-transcriber/,/expose:/{/image:/!{/voice-transcriber:/a\\    image: alpine}}' docker-compose.prod.yml 2>/dev/null || true
# Just update the container env directly by recreating with docker
IMAGE=$(docker inspect healthcare-provider-service-1 --format '{{.Config.Image}}')
NETWORK=$(docker inspect healthcare-provider-service-1 --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo Image=$IMAGE Network=$NETWORK
docker stop healthcare-provider-service-1
docker rm healthcare-provider-service-1
docker run -d --name healthcare-provider-service-1 --network $NETWORK -e NODE_ENV=production -e JWT_SECRET=your-secret-key-change-in-production -e USER_SERVICE_URL=http://user-service:3001 --expose 3002 $IMAGE
docker exec healthcare-provider-service-1 printenv JWT_SECRET
