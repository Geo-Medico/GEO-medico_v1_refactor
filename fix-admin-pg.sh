#!/bin/bash
set -e

EMAIL="2025bidip@gmail.com"
PGCONTAINER="healthcare-postgres-1"

echo "=== Checking PostgreSQL for user ==="
docker exec $PGCONTAINER psql -U postgres -d healthcare -c \
  "SELECT id, email, role, is_active, approval_status FROM users WHERE email='${EMAIL}';"

echo ""
echo "=== Generating bcrypt hash in user-service ==="
HASH=$(docker exec healthcare-user-service-1 node -e \
  "const b=require('bcryptjs');b.hash('Admin@2025',10).then(h=>process.stdout.write(h));")
echo "Hash generated"

echo ""
echo "=== Inserting admin user into PostgreSQL ==="
docker exec $PGCONTAINER psql -U postgres -d healthcare -c \
  "INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, approval_status)
   VALUES ('${EMAIL}', '${HASH}', 'Bidip', 'Admin', 'admin', true, 'active')
   ON CONFLICT (email) DO UPDATE SET
     password_hash='${HASH}', role='admin', is_active=true, approval_status='active'
   RETURNING id, email, role, is_active, approval_status;"

echo ""
echo "=== Done ==="
