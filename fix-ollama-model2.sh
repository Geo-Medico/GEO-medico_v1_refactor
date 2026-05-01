#!/bin/bash
# Fix OLLAMA_MODEL to llava:7b using docker compose (modern syntax)

# Update the .env file
ENV_FILE="/opt/healthcare/.env"
if grep -q "OLLAMA_MODEL" "$ENV_FILE"; then
  sed -i 's/^OLLAMA_MODEL=.*/OLLAMA_MODEL=llava:7b/' "$ENV_FILE"
  echo "Updated OLLAMA_MODEL in $ENV_FILE"
else
  echo "OLLAMA_MODEL=llava:7b" >> "$ENV_FILE"
  echo "Added OLLAMA_MODEL=llava:7b to $ENV_FILE"
fi

echo "Current .env OLLAMA_MODEL line:"
grep OLLAMA_MODEL "$ENV_FILE"

# Try docker compose (modern) to recreate just the api-gateway
COMPOSE_FILE="/opt/healthcare/docker-compose.prod.yml"
COMPOSE_DIR="/opt/healthcare"

cd "$COMPOSE_DIR"
echo ""
echo "Recreating api-gateway with updated env..."
OLLAMA_MODEL=llava:7b docker compose -f "$COMPOSE_FILE" up -d --force-recreate api-gateway 2>&1
STATUS=$?

if [ $STATUS -ne 0 ]; then
  echo "docker compose failed ($STATUS), trying docker run approach..."
  # Get existing container config
  IMAGE=$(docker inspect healthcare-api-gateway-1 --format '{{.Config.Image}}')
  echo "Image: $IMAGE"
  # Just restart (env is baked, this won't help but confirms connectivity)
  docker restart healthcare-api-gateway-1
fi

echo ""
echo "OLLAMA_MODEL in running container:"
docker exec healthcare-api-gateway-1 sh -c 'printenv OLLAMA_MODEL'
