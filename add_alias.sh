#!/bin/bash
NET=healthcare_healthcare-network
sudo docker network disconnect "$NET" healthcare-user-service-1
sudo docker network connect --alias user-service "$NET" healthcare-user-service-1
echo "Alias added"
sudo docker inspect healthcare-user-service-1 --format '{{json .NetworkSettings.Networks}}' | grep -o '"Aliases":\[[^]]*\]'