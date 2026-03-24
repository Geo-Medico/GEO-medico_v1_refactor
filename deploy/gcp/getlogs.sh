#!/bin/bash
echo "=== docker ps ===" 
docker ps -a | grep provider
echo "=== provider logs (last 60) ==="
docker logs healthcare-provider-service-1 --tail 60 2>&1
echo "=== DONE ==="
