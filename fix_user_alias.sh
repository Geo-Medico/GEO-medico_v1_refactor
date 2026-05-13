#!/bin/bash
# Check current aliases
echo "=== Current aliases ==="
sudo docker inspect healthcare-user-service-1 --format '{{json .NetworkSettings.Networks}}' | grep -o '"Aliases":\[[^]]*\]'

# Check if user-service alias exists already
ALIASES=$(sudo docker inspect healthcare-user-service-1 --format '{{json .NetworkSettings.Networks}}')
if echo "$ALIASES" | grep -q '"user-service"'; then
  echo "Alias user-service already present"
else
  echo "Adding user-service alias..."
  NET=healthcare_healthcare-network
  sudo docker network disconnect "$NET" healthcare-user-service-1
  sudo docker network connect --alias user-service "$NET" healthcare-user-service-1
  echo "Done"
fi

echo "=== Verifying from api-gateway (node http) ==="
sudo docker exec healthcare-api-gateway-1 node -e "
const http=require('http');
const r=http.request({hostname:'user-service',port:3001,path:'/api/health',method:'GET'},res=>{
  console.log('STATUS:',res.statusCode);
  res.on('data',d=>console.log(d.toString().slice(0,100)));
});
r.on('error',e=>console.log('ERR:',e.message));
r.end();
" 2>&1