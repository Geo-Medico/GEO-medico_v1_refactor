#!/bin/bash
set -e
docker cp /tmp/providers.js healthcare-provider-service-1:/app/src/routes/providers.js
docker restart healthcare-provider-service-1
echo "provider-service restarted"
