#!/bin/bash
# Creates admin user 2025bidip@gmail.com in PostgreSQL
PASSWORD="${1:-Admin@2025}"
EMAIL="2025bidip@gmail.com"
DB_CONTAINER="healthcare-postgres-1"
DB_USER="healthcare"
DB_NAME="healthcaredb"
SVC_CONTAINER="healthcare-user-service-1"

echo "Generating bcrypt hash..."
HASH=$(docker exec $SVC_CONTAINER node -e "const b=require('bcryptjs');b.hash('$PASSWORD',10).then(h=>process.stdout.write(h))")

echo "Hash generated. Inserting user into PostgreSQL..."
docker exec $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c "
INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, email_verified)
VALUES ('$EMAIL', '$HASH', 'Bidip', 'Admin', 'admin', true, true)
ON CONFLICT (email) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  role = 'admin',
  is_active = true,
  email_verified = true;
"

echo "Verifying..."
docker exec $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c "SELECT id,email,role,is_active FROM users WHERE email='$EMAIL'"
