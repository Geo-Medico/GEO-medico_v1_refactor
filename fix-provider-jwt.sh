#!/bin/bash
# Fix JWT_SECRET in root .env if it's blank
ENV_FILE=/opt/healthcare/.env
if grep -q 'JWT_SECRET=' ""; then
  sed -i 's|^JWT_SECRET=\s*$|JWT_SECRET=healthcare-jwt-secret-key-10752|' ""
  echo "Fixed JWT_SECRET in "
else
  echo "JWT_SECRET=healthcare-jwt-secret-key-10752" >> ""
  echo "Added JWT_SECRET to "
fi
cat "" | grep JWT
