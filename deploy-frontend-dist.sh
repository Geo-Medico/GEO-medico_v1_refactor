#!/bin/bash
set -e
CONTAINER=$(sudo docker ps --filter "name=frontend" --format "{{.Names}}" | head -1)
echo "Container: $CONTAINER"
if [ -z "$CONTAINER" ]; then
  echo "No frontend container found, trying geo_medmain_frontend_1..."
  CONTAINER="geo_medmain_frontend_1"
fi
WEBROOT=$(sudo docker inspect "$CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/usr/share/nginx/html"}}{{.Source}}{{end}}{{end}}')
echo "WebRoot: $WEBROOT"
if [ -z "$WEBROOT" ]; then
  echo "No volume mount, copying directly into container..."
  sudo docker cp /tmp/frontend-dist/. "$CONTAINER":/usr/share/nginx/html/
else
  sudo rm -rf "$WEBROOT"/*
  sudo cp -r /tmp/frontend-dist/. "$WEBROOT"/
fi
sudo docker exec "$CONTAINER" nginx -s reload 2>/dev/null || sudo docker restart "$CONTAINER"
echo "DONE"
