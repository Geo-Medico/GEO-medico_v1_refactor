#!/bin/bash
echo '=== user-service JWT_SECRET ==='; sudo docker exec healthcare-user-service-1 printenv JWT_SECRET
echo '=== provider-service JWT_SECRET ==='; sudo docker exec healthcare-provider-service-1 printenv JWT_SECRET
