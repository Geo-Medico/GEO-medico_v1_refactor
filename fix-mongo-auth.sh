#!/bin/bash
# Check and fix MongoDB auth for user-service

echo "=== Checking MongoDB users ==="
docker exec healthcare-mongodb-1 mongosh admin --quiet --eval 'db.getUsers()' 2>&1 | head -20

echo "=== Re-creating mongoadmin user ==="
docker exec healthcare-mongodb-1 mongosh admin --quiet --eval '
try {
  db.dropUser("mongoadmin");
} catch(e) {}
db.createUser({
  user: "mongoadmin",
  pwd: "changeme_mongo_dev",
  roles: [
    { role: "userAdminAnyDatabase", db: "admin" },
    { role: "readWriteAnyDatabase", db: "admin" },
    { role: "dbAdminAnyDatabase", db: "admin" }
  ]
});
print("USER_CREATED");
' 2>&1

echo "=== Restarting user-service ==="
docker restart healthcare-user-service-1

sleep 6
docker logs healthcare-user-service-1 --tail=10 2>&1
echo "=== STATUS ==="
docker ps --filter name=healthcare-user-service --format "{{.Names}} {{.Status}}"
