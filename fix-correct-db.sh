#!/bin/bash
set -e
DB="healthcaredb"
PGUSER="postgres"
PGPASS="Abhi&2014"
CONTAINER="healthcare-postgres-1"
EMAIL="2025bidip@gmail.com"

echo "=== Add OTP columns to healthcaredb ==="
docker exec $CONTAINER psql -U $PGUSER -d $DB -c "
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS otp_code VARCHAR(6),
  ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMP;
"

echo ""
echo "=== Generate bcrypt hash ==="
HASH=$(docker exec healthcare-user-service-1 node -e \
  "const b=require('bcryptjs');b.hash('Admin@2025',10).then(h=>process.stdout.write(h));")
echo "Hash: ${HASH:0:20}..."

echo ""
echo "=== Upsert admin user into healthcaredb ==="
docker exec $CONTAINER psql -U $PGUSER -d $DB -c \
  "INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, approval_status)
   VALUES ('${EMAIL}', '${HASH}', 'Bidip', 'Admin', 'admin', true, 'active')
   ON CONFLICT (email) DO UPDATE SET
     password_hash='${HASH}', role='admin', is_active=true, approval_status='active'
   RETURNING id, email, role, is_active, approval_status;"

echo ""
echo "=== Verify password match ==="
docker exec $CONTAINER psql -U $PGUSER -d $DB -c \
  "SELECT id, email, role, is_active, approval_status, LEFT(password_hash,20) AS hash_prefix FROM users WHERE email='${EMAIL}';"

echo ""
echo "=== Test login via API ==="
docker exec healthcare-user-service-1 node -e "
const http = require('http');
const body = JSON.stringify({email:'2025bidip@gmail.com', password:'Admin@2025'});
const req = http.request({
  hostname:'localhost', port:3001, path:'/api/auth/login', method:'POST',
  headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}
}, res => {
  let d='';
  res.on('data', c => d+=c);
  res.on('end', () => console.log('STATUS:', res.statusCode, '| BODY:', d.slice(0,300)));
});
req.on('error', e => console.error('ERROR:', e.message));
req.write(body); req.end();
"
sleep 4
echo ""
echo "=== user-service logs ==="
docker logs healthcare-user-service-1 --tail=10 2>&1
