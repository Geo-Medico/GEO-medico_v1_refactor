#!/bin/bash
python3 - <<'PYEOF'
import sys

# ── Patch 1: auth.js — add singleton check after existingUser check ──────────
auth_path = "/opt/healthcare/services/user-service/src/routes/auth.js"
with open(auth_path, 'r') as f:
    auth = f.read()

# Add lab_admin singleton check right before autoApproveRoles
old_auth = """      const autoApproveRoles = ['hospital', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin'];"""
new_auth = """      // Singleton roles — only one account allowed
      if (role === 'lab_admin') {
        const count = await UserModel.countByRole('lab_admin');
        if (count > 0) {
          return res.status(409).json({ error: 'A Lab Admin account already exists. Only one Lab Admin is allowed.' });
        }
      }

      const autoApproveRoles = ['hospital', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin'];"""

if old_auth in auth:
    auth = auth.replace(old_auth, new_auth)
    print("auth.js: singleton check added")
else:
    print("auth.js: pattern not found!")

with open(auth_path, 'w') as f:
    f.write(auth)

# ── Patch 2: users.js — add lab_admin to SINGLETON_ROLES ────────────────────
users_path = "/opt/healthcare/services/user-service/src/routes/users.js"
with open(users_path, 'r') as f:
    users = f.read()

old_users = "      const SINGLETON_ROLES = ['admin'];"
new_users = "      const SINGLETON_ROLES = ['admin', 'lab_admin'];"

if old_users in users:
    users = users.replace(old_users, new_users)
    print("users.js: lab_admin added to SINGLETON_ROLES")
else:
    print("users.js: SINGLETON_ROLES pattern not found!")

# Also update the error message to be role-specific
old_msg = "            error: `Super admin already exists. Only one account is allowed for this role.`,"
new_msg = "            error: `An account for this role already exists. Only one ${req.body.role} account is allowed.`,"

if old_msg in users:
    users = users.replace(old_msg, new_msg)
    print("users.js: error message updated")

with open(users_path, 'w') as f:
    f.write(users)

PYEOF

# Copy both updated files into the container
docker cp /opt/healthcare/services/user-service/src/routes/auth.js healthcare-user-service-1:/app/src/routes/auth.js
docker cp /opt/healthcare/services/user-service/src/routes/users.js healthcare-user-service-1:/app/src/routes/users.js
echo "Copied both files to container"

docker restart healthcare-user-service-1
echo "Restarted user-service"
