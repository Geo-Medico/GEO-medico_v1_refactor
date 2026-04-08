#!/bin/bash
EMAIL="2025bidip@gmail.com"
MONGO_USER="mongoadmin"
MONGO_PASS="changeme_mongo_dev"
MONGO_URI="mongodb://$MONGO_USER:$MONGO_PASS@localhost:27017/healthcare?authSource=admin"

echo "=== Checking user: $EMAIL ==="
docker exec healthcare-mongodb-1 mongosh --quiet "$MONGO_URI" --eval "
var u = db.users.findOne({email: '$EMAIL'}, {password:0, __v:0});
if (u) { print('FOUND'); printjson(u); }
else { print('NOT FOUND - no account with this email'); }
"

echo ""
echo "=== All admin-role users ==="
docker exec healthcare-mongodb-1 mongosh --quiet "$MONGO_URI" --eval "
db.users.find({role:'admin'},{email:1,role:1,status:1,_id:0}).forEach(u => printjson(u));
"
