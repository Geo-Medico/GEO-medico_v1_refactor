#!/bin/bash
echo "=== Checking providers table for reddy1@gmail.com ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, name, user_id FROM providers WHERE email='reddy1@gmail.com';"

echo "=== Checking users table for reddy1@gmail.com ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, role FROM users WHERE email='reddy1@gmail.com';"

echo "=== Providers columns ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "\d providers" | head -30
