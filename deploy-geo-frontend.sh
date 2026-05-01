#!/bin/bash
set -e
SRC=/tmp/frontend-dist/dist
CONTAINER=healthcare-frontend-1
# Full wipe of html directory to remove stale chunks
sudo docker exec $CONTAINER sh -c "rm -rf /usr/share/nginx/html/*"
# Copy fresh build
sudo docker cp $SRC/. $CONTAINER:/usr/share/nginx/html/
sudo docker exec $CONTAINER nginx -s reload
echo "DONE"
echo "Assets:"
sudo docker exec $CONTAINER ls /usr/share/nginx/html/assets/
echo "Emergency button check:"
sudo docker exec $CONTAINER sh -c "grep -l 'Emergency' /usr/share/nginx/html/assets/*.js | head -2"
