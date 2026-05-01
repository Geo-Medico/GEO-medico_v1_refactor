#!/bin/bash
FILE="/opt/healthcare/services/user-service/src/routes/auth.js"

# Add lab_admin to the firstName/lastName notEmpty exemption list
# The current pattern excludes hospital, lab, virtualcare_admin, virtualhome_admin
# We need to also exclude lab_admin

python3 - <<'PYEOF'
import re

path = "/opt/healthcare/services/user-service/src/routes/auth.js"
with open(path, 'r') as f:
    content = f.read()

old = "req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin'"
new = "req.body.role !== 'hospital' && req.body.role !== 'lab' && req.body.role !== 'lab_admin' && req.body.role !== 'virtualcare_admin' && req.body.role !== 'virtualhome_admin'"

if old in content:
    content = content.replace(old, new)
    with open(path, 'w') as f:
        f.write(content)
    print("Patched successfully")
else:
    print("Pattern not found - checking current state:")
    for line in content.split('\n'):
        if 'hospital' in line and 'notEmpty' not in line and 'body(' in line.lower() or ('firstName' in line or 'lastName' in line):
            print(repr(line))
PYEOF

docker restart healthcare-user-service-1
echo "Done"
