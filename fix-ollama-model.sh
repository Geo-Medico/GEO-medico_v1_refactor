#!/bin/bash
# Fix OLLAMA_MODEL to llava:7b in running container by recreating it

# Find the .env file used by docker-compose
ENV_FILE=""
for f in /opt/healthcare/.env /home/admin_geomedico_com/.env /root/.env; do
  if [ -f "$f" ]; then
    ENV_FILE="$f"
    echo "Found .env: $f"
    break
  fi
done

# Update or create the env file
if [ -n "$ENV_FILE" ]; then
  if grep -q "OLLAMA_MODEL" "$ENV_FILE"; then
    sed -i 's/^OLLAMA_MODEL=.*/OLLAMA_MODEL=llava:7b/' "$ENV_FILE"
    echo "Updated OLLAMA_MODEL in $ENV_FILE"
  else
    echo "OLLAMA_MODEL=llava:7b" >> "$ENV_FILE"
    echo "Added OLLAMA_MODEL to $ENV_FILE"
  fi
else
  # Create .env in /opt/healthcare
  echo "OLLAMA_MODEL=llava:7b" > /opt/healthcare/.env
  echo "Created /opt/healthcare/.env with OLLAMA_MODEL=llava:7b"
  ENV_FILE="/opt/healthcare/.env"
fi

# Find docker-compose file
COMPOSE_FILE=""
for f in /opt/healthcare/docker-compose.prod.yml /home/admin_geomedico_com/docker-compose.prod.yml; do
  if [ -f "$f" ]; then
    COMPOSE_FILE="$f"
    echo "Found compose file: $f"
    break
  fi
done

if [ -n "$COMPOSE_FILE" ]; then
  COMPOSE_DIR=$(dirname "$COMPOSE_FILE")
  cd "$COMPOSE_DIR"
  # Recreate only the api-gateway container with updated env
  OLLAMA_MODEL=llava:7b docker-compose -f "$COMPOSE_FILE" up -d --force-recreate api-gateway 2>&1 || {
    echo "docker-compose up failed, trying docker restart fallback"
    # Fallback: update env var directly and restart
    docker stop healthcare-api-gateway-1
    docker start healthcare-api-gateway-1
  }
else
  echo "No docker-compose file found, restarting container directly"
  docker restart healthcare-api-gateway-1
fi

# Verify
echo ""
echo "Current OLLAMA_MODEL in container:"
docker exec healthcare-api-gateway-1 sh -c 'printenv OLLAMA_MODEL'
echo "Done."
