#!/bin/bash
set -e
CONTAINER=$(sudo docker ps --filter "name=frontend" --format "{{.Names}}" | head -1)
echo "Container: $CONTAINER"
if [ -z "$CONTAINER" ]; then
  CONTAINER="geo_medmain_frontend_1"
fi
# Determine correct source: prefer /tmp/frontend-dist/dist if it exists (gcloud scp nests it)
if [ -d /tmp/frontend-dist/dist ]; then
  SRC=/tmp/frontend-dist/dist
else
  SRC=/tmp/frontend-dist
fi
echo "Source: $SRC"
WEBROOT=$(sudo docker inspect "$CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/usr/share/nginx/html"}}{{.Source}}{{end}}{{end}}')
echo "WebRoot: $WEBROOT"
if [ -z "$WEBROOT" ]; then
  echo "No volume mount, copying directly into container..."
  sudo docker exec "$CONTAINER" rm -rf /usr/share/nginx/html/assets /usr/share/nginx/html/dist
  sudo docker cp "$SRC/." "$CONTAINER":/usr/share/nginx/html/
else
  sudo rm -rf "$WEBROOT"/*
  sudo cp -r "$SRC/." "$WEBROOT"/
fi
sudo docker exec "$CONTAINER" nginx -s reload 2>/dev/null || sudo docker restart "$CONTAINER"
echo "DONE"
