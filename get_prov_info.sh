#!/bin/bash
# Get image of provider-service
IMAGE=$(sudo docker inspect healthcare-provider-service-1 --format '{{.Config.Image}}')
echo "Image: $IMAGE"
# Get all current env vars except JWT_SECRET
ENVS=$(sudo docker inspect healthcare-provider-service-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -v '^JWT_SECRET=' | sed 's/^/-e /' | tr '\n' ' ')
echo "Envs: $ENVS"
