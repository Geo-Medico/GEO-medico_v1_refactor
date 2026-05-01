#!/bin/bash
python3 - <<'PYEOF'
path = "/opt/healthcare/services/user-service/src/routes/users.js"
with open(path, 'r') as f:
    content = f.read()

old = "router.get('/', authMiddleware, roleMiddleware('admin', 'doctor', 'hospital'), async (req, res, next) => {"
new = "router.get('/', authMiddleware, roleMiddleware('admin', 'doctor', 'hospital', 'lab_admin'), async (req, res, next) => {"
if old in content:
    content = content.replace(old, new)
    print("Patched GET / to include lab_admin")
else:
    print("Pattern not found!")

# Also fix admin-create to allow lab and lab_admin
old2 = "body('role').isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse']),"
new2 = "body('role').isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin']),"
if old2 in content:
    content = content.replace(old2, new2)
    print("Patched admin-create isIn to include lab and lab_admin")
else:
    print("admin-create isIn already patched or not found")

with open(path, 'w') as f:
    f.write(content)
PYEOF

docker cp /opt/healthcare/services/user-service/src/routes/users.js healthcare-user-service-1:/app/src/routes/users.js
echo "Copied to container"
docker restart healthcare-user-service-1
echo "Done"
