#!/bin/bash
sudo docker ps -a --filter name=healthcare-user-service-1
echo "---LOGS---"
sudo docker logs healthcare-user-service-1 --tail=50 2>&1