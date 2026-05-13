#!/bin/bash
echo "=== Container uptime ==="
sudo docker ps --filter name=healthcare-user-service-1 --format "{{.Status}}"

echo "=== Test from api-gateway ==="
sudo docker exec healthcare-api-gateway-1 node -e "
const http=require('http');
const r=http.request({hostname:'user-service',port:3001,path:'/api/geo-admin/stats',method:'GET',headers:{Authorization:'Bearer test'}},res=>{
  console.log('STATUS:',res.statusCode);
});
r.on('error',e=>console.log('ERR:',e.message));
r.setTimeout(5000,()=>{console.log('TIMEOUT');r.destroy()});
r.end();
" 2>&1

echo "=== Full logs tail ==="
sudo docker logs healthcare-user-service-1 --tail=10 2>&1