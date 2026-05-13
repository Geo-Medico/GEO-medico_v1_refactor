#!/bin/bash
PROV_SVC=$(sudo docker ps --filter name=provider-service -q | head -1)
echo "provider-service container: $PROV_SVC"
sudo docker exec $PROV_SVC printenv JWT_SECRET
