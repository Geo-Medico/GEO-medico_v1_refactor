#!/bin/bash
echo "=== Check mfa_enabled for sagarika ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, mfa_enabled FROM users WHERE email='sagarikamohapatra2023@gmail.com';"

echo "=== Trigger login to test MFA email ==="
sudo docker exec healthcare-user-service-1 node -e "
const http = require('http');
const body = JSON.stringify({email:'sagarikamohapatra2023@gmail.com', password:'Abhi&2014'});
const req = http.request(
  {hostname:'localhost', port:3001, path:'/api/auth/login', method:'POST',
   headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},
  res => {
    let d='';
    res.on('data', c => d+=c);
    res.on('end', () => {
      const r = JSON.parse(d);
      console.log('STATUS:', res.statusCode);
      console.log('mfaRequired:', r.mfaRequired);
      console.log('message:', r.message);
      console.log('error:', r.error);
    });
  }
);
req.write(body); req.end();
"

echo "=== Recent user-service logs ==="
sudo docker logs --tail=20 healthcare-user-service-1 2>&1
