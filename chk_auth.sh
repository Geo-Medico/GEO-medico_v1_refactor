#!/bin/bash
echo "=== Backend logs ==="
docker logs asha-backend-1 --tail 20

echo ""
echo "=== DB: check user hashes ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c \
  "SELECT email, LEFT(password_hash,30) as hash_prefix, role FROM asha.users;"

echo ""
echo "=== Test bcrypt verify ==="
docker exec asha-backend-1 node -e "
const bcrypt = require('bcrypt');
const hash = require('child_process').execSync(
  \"psql -U healthcare -d healthcaredb -t -c \\\"SELECT password_hash FROM asha.users WHERE email='admin@asha.geomedico.com';\\\"\"
).toString().trim();
console.log('hash:', hash);
bcrypt.compare('Admin@123', hash).then(r => console.log('Admin@123 match:', r));
bcrypt.compare('Asha@123', hash).then(r => console.log('Asha@123 match:', r));
" 2>&1 || true

echo ""
echo "=== Direct login test with verbose ==="
curl -m 5 -sv http://localhost:3010/auth/login \
  -X POST \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@asha.geomedico.com","password":"Admin@123"}' 2>&1
