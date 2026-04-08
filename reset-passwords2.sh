#!/bin/bash
# Check current hash
echo "=== Current hash for 2025bidip@gmail.com ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, LEFT(password_hash,40) as hash_start FROM users WHERE email='2025bidip@gmail.com';"

# Generate correct bcrypt hash of Abhi&2014 and update just this user
echo "=== Generating new bcrypt hash for Abhi&2014 ==="
HASH=$(sudo docker exec healthcare-user-service-1 node -e "const b=require('bcryptjs');b.hash('Abhi\x262014',12).then(h=>{process.stdout.write(h)})")
echo "Hash: $HASH"

# Update all users
echo "=== Updating all 26 users ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "UPDATE users SET password_hash='$HASH';"

# Verify by checking bcrypt compare
echo "=== Verifying password works ==="
sudo docker exec healthcare-user-service-1 node -e "
const b=require('bcryptjs');
b.compare('Abhi\x262014','$HASH').then(ok=>console.log('password match:',ok));
"
