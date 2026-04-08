#!/bin/bash
echo "=== Doing fresh login to get matched mfaToken + OTP ==="
docker exec healthcare-user-service-1 node -e "
const http = require('http');
const body = JSON.stringify({email:'2025bidip@gmail.com', password:'Admin@2025'});
const req = http.request({
  hostname:'localhost', port:3001, path:'/api/auth/login', method:'POST',
  headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}
}, res => {
  let d='';
  res.on('data', c => d+=c);
  res.on('end', () => {
    const r = JSON.parse(d);
    console.log('STATUS:', res.statusCode);
    console.log('mfaToken:', r.mfaToken);
  });
});
req.write(body); req.end();
"
sleep 2

echo ""
echo "=== OTP stored in DB right now ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c \
  "SELECT otp_code, otp_expires_at FROM users WHERE email='2025bidip@gmail.com';"
