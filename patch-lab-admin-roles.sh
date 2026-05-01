#!/bin/bash
set -e

# Add lab_admin to role isIn list
sed -i "s/'patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'virtualcare_admin', 'virtualhome_admin'/'patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin', 'virtualcare_admin', 'virtualhome_admin'/g" /opt/healthcare/services/user-service/src/routes/auth.js

# Also update admin-create role list in users.js
sed -i "s/'patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse'/'patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab_admin'/g" /opt/healthcare/services/user-service/src/routes/users.js

echo "Patched successfully"
