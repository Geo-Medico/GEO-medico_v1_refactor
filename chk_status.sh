#!/bin/bash
echo '=== Container status ==='; sudo docker ps -a --filter name=healthcare | grep -E 'NAME|provider|appointment|medical|consent|billing|analytics'
echo '=== Provider-service logs ==='; sudo docker logs healthcare-provider-service-1 --tail=30 2>&1
