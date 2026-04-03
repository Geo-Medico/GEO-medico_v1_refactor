#!/bin/bash
cp /tmp/User.js /opt/healthcare/services/user-service/src/models/User.js
cp /tmp/auth.js /opt/healthcare/services/user-service/src/routes/auth.js
cp /tmp/Register.jsx /opt/healthcare/frontend/src/pages/Register.jsx
cp /tmp/Navigation.jsx /opt/healthcare/frontend/src/components/Navigation.jsx
echo "Files_copied_OK"
