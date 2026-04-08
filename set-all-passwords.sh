#!/bin/bash
# Generate bcrypt hash for Abhi&2014 and update all users
HASH=$(sudo docker exec healthcare-user-service-1 node -e "
const b = require('bcryptjs');
b.hash('Abhi&2014', 12).then(h => { process.stdout.write(h); });
")
echo "Generated hash: $HASH"
echo "Updating all users..."
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "UPDATE users SET password_hash = '$HASH';"
echo "Done. Verifying row count:"
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, role FROM users ORDER BY id;"
