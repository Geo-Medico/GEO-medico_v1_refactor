#!/bin/bash
set -e
# Add 'lab' to admin-create role list
sed -i "s/body('role').isIn(\['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab_admin'\])/body('role').isIn(['patient', 'doctor', 'admin', 'staff', 'hospital', 'nurse', 'lab', 'lab_admin'])/" /opt/healthcare/services/user-service/src/routes/users.js
echo DONE
grep -n 'isIn' /opt/healthcare/services/user-service/src/routes/users.js | head -5
