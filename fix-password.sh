#!/bin/bash
echo "=== Regenerate correct bcrypt hash and update password ==="
HASH=$(docker exec healthcare-user-service-1 node -e \
  "const b=require('bcryptjs');b.hash('Admin@2025',10).then(h=>process.stdout.write(h));")
echo "Hash: $HASH"

docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c \
  "UPDATE users SET password_hash='${HASH}' WHERE email='2025bidip@gmail.com' RETURNING id, email, role;"

echo ""
echo "=== Test login now ==="
docker exec healthcare-user-service-1 node -e "
const http = require('http');
const body = JSON.stringify({email:'2025bidip@gmail.com', password:'Admin@2025'});
const req = http.request({
  hostname:'localhost', port:3001, path:'/api/auth/login', method:'POST',
  headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}
}, res => {
  let d='';
  res.on('data', c => d+=c);
  res.on('end', () => console.log('STATUS:', res.statusCode, 'BODY:', d.slice(0,300)));
});
req.on('error', e => console.error('ERROR:', e.message));
req.write(body); req.end();
"
sleep 4
echo ""
echo "=== user-service logs (last 20 lines) ==="
docker logs healthcare-user-service-1 --tail=20 2>&1
