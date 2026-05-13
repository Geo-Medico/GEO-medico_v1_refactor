#!/bin/bash
echo '=== API Gateway networks ==='; sudo docker inspect healthcare-api-gateway-1 --format '{{range \, \ := .NetworkSettings.Networks}}{{\}} {{end}}'
echo '=== Provider-service networks ==='; sudo docker inspect healthcare-provider-service-1 --format '{{range \, \ := .NetworkSettings.Networks}}{{\}} {{end}}'
