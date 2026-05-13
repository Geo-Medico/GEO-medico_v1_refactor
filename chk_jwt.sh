#!/bin/bash
USER_SVC=$(sudo docker ps --filter name=user-service -q | head -1)
echo "user-service container: $USER_SVC"
sudo docker exec $USER_SVC printenv JWT_SECRET
