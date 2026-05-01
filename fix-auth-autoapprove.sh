#!/bin/bash
python3 - <<'PYEOF'
path = "/opt/healthcare/services/user-service/src/routes/auth.js"
with open(path, 'r') as f:
    content = f.read()

# Fix 1: Add lab_admin to autoApproveRoles
old = "const autoApproveRoles = ['hospital', 'lab', 'virtualcare_admin', 'virtualhome_admin'];"
new = "const autoApproveRoles = ['hospital', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin'];"
if old in content:
    content = content.replace(old, new)
    print("Fix 1 applied: lab_admin in autoApproveRoles")
else:
    print("Fix 1 SKIPPED (already applied or not found)")

# Fix 2: Convert empty dateOfBirth to null
old2 = "        dateOfBirth,"
new2 = "        dateOfBirth: dateOfBirth || null,"
if old2 in content:
    content = content.replace(old2, new2)
    print("Fix 2 applied: dateOfBirth empty string -> null")
else:
    print("Fix 2 SKIPPED")

with open(path, 'w') as f:
    f.write(content)
PYEOF

# Copy the updated file into the running container
docker cp /opt/healthcare/services/user-service/src/routes/auth.js healthcare-user-service-1:/app/src/routes/auth.js
echo "Copied to container"

# Restart
docker restart healthcare-user-service-1
echo "Done"
