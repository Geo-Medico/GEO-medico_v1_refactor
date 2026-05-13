#!/bin/bash
# Check current aliases for provider-service
echo "=== Current DNS names for provider-service ==="
sudo docker inspect healthcare-provider-service-1 --format '{{json .NetworkSettings.Networks}}'

# Get the network name
NET=$(sudo docker inspect healthcare-provider-service-1 --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo "Network: $NET"

# Reconnect with correct alias
sudo docker network disconnect "$NET" healthcare-provider-service-1
sudo docker network connect --alias provider-service "$NET" healthcare-provider-service-1
echo "Reconnected with alias provider-service"

# Verify
echo "=== New DNS names ==="
sudo docker inspect healthcare-provider-service-1 --format '{{json .NetworkSettings.Networks}}'

# Test connectivity from user-service (has node/wget)
echo "=== Test from user-service ==="
sudo docker exec healthcare-user-service-1 node -e "
const http = require('http');
const req = http.request({hostname:'provider-service', port:3002, path:'/api/providers', method:'GET'}, res => {
  console.log('STATUS:', res.statusCode);
});
req.on('error', e => console.log('ERROR:', e.message));
req.end();
" 2>&1