#!/bin/bash
set -e

# Patch providers.js to treat lab_admin like admin for provider creation
sed -i "s/const isAdmin = req.user && req.user.role === 'admin';/const isAdmin = req.user \&\& (req.user.role === 'admin' || req.user.role === 'lab_admin');/g" /opt/healthcare/services/provider-service/src/routes/providers.js

echo "providers.js patched"
grep -n "isAdmin" /opt/healthcare/services/provider-service/src/routes/providers.js | head -5
