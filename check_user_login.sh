#!/bin/bash
CONTAINER=$(sudo docker ps --filter name=postgres -q | head -1)
if [ -z "$CONTAINER" ]; then
  echo "No postgres container found"
  sudo docker ps
else
  sudo docker exec -i $CONTAINER psql -U postgres -d geomedico -c "SELECT id, email, role, is_active, approval_status, mfa_enabled FROM users WHERE email='2025bidip@gmail.com';"
fi