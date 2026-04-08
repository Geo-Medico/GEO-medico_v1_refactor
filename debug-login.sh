#!/bin/bash
echo "=== Test 1: Direct login API call ==="
docker exec healthcare-user-service-1 node -e "
const http = require('http');
const body = JSON.stringify({email:'2025bidip@gmail.com', password:'Admin@2025'});
const req = http.request({
  hostname:'localhost', port:3001, path:'/auth/login', method:'POST',
  headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}
}, res => {
  let d='';
  res.on('data', c => d+=c);
  res.on('end', () => console.log('STATUS:', res.statusCode, 'BODY:', d));
});
req.on('error', e => console.error('ERROR:', e.message));
req.write(body);
req.end();
"

sleep 3
echo ""
echo "=== Test 2: Check OTP columns exist in Postgres ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c \
  "SELECT column_name FROM information_schema.columns WHERE table_name='users' AND column_name IN ('otp_code','otp_expires_at','approval_status');"

echo ""
echo "=== Test 3: Check user row in Postgres ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c \
  "SELECT id, email, role, is_active, approval_status, otp_code, otp_expires_at FROM users WHERE email='2025bidip@gmail.com';"

echo ""
echo "=== Test 4: Recent user-service logs ==="
docker logs healthcare-user-service-1 --tail=30 2>&1
