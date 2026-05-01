#!/bin/bash
echo "=== Searching all tables for reddy1@gmail.com ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb << 'PSQL'
SELECT 'providers' as tbl, id::text, email FROM providers WHERE email='reddy1@gmail.com'
UNION ALL
SELECT 'users', id::text, email FROM users WHERE email='reddy1@gmail.com'
UNION ALL
SELECT 'department_users', id::text, email FROM department_users WHERE email='reddy1@gmail.com';
PSQL

echo ""
echo "=== Checking if hospital_users table exists ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "\dt *users*"

echo ""
echo "=== Provider row with reddy1 email ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, name, email, type FROM providers WHERE email='reddy1@gmail.com';"
