#!/bin/bash
echo "=== Adding missing OTP columns to PostgreSQL ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c "
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6),
  ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP;
"

echo ""
echo "=== Verifying columns exist ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c \
  "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='users' AND column_name IN ('otp_code','otp_expires_at') ORDER BY column_name;"

echo ""
echo "=== Checking login route mount path ==="
docker exec healthcare-user-service-1 node -e "
const http = require('http');
const paths = ['/api/auth/login', '/auth/login', '/api/users/login'];
let done = 0;
paths.forEach(path => {
  const body = JSON.stringify({email:'2025bidip@gmail.com', password:'Admin@2025'});
  const req = http.request({
    hostname:'localhost', port:3001, path, method:'POST',
    headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}
  }, res => {
    let d='';
    res.on('data', c => d+=c);
    res.on('end', () => {
      console.log(path, '=> STATUS:', res.statusCode, '| BODY:', d.slice(0,200));
      if (++done === paths.length) process.exit(0);
    });
  });
  req.on('error', e => { console.error(path, 'ERROR:', e.message); if(++done===paths.length) process.exit(0); });
  req.write(body);
  req.end();
});
"

sleep 5
echo ""
echo "=== Restart user-service to re-run OTP migration ==="
docker restart healthcare-user-service-1
sleep 4
echo ""
echo "=== Recent user-service logs after restart ==="
docker logs healthcare-user-service-1 --tail=15 2>&1
