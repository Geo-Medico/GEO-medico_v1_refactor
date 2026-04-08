#!/bin/bash
# Creates a new admin user: 2025bidip@gmail.com
# Usage: sudo bash /tmp/create-admin.sh <password>
PASSWORD="${1:-Admin@2025}"
EMAIL="2025bidip@gmail.com"
MONGO_URI="mongodb://mongoadmin:changeme_mongo_dev@localhost:27017/healthcare?authSource=admin"

echo "Creating admin user: $EMAIL"

# Generate bcrypt hash via node (available in any of the service containers)
HASH=$(docker exec healthcare-user-service-1 node -e "
const bcrypt = require('bcryptjs');
bcrypt.hash('$PASSWORD', 12).then(h => process.stdout.write(h));
")

docker exec healthcare-mongodb-1 mongosh --quiet "$MONGO_URI" --eval "
var existing = db.users.findOne({email:'$EMAIL'});
if (existing) {
  print('User already exists with role: ' + existing.role);
} else {
  db.users.insertOne({
    email: '$EMAIL',
    password: '$HASH',
    role: 'admin',
    status: 'active',
    name: 'Bidip Admin',
    createdAt: new Date(),
    updatedAt: new Date()
  });
  print('Admin user created successfully');
}
"
