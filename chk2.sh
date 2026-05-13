#!/bin/bash
CONT=$(sudo docker ps --filter name=postgres -q | head -1)
sudo docker exec -i $CONT psql -U geomedico -c "SELECT id, email, role, is_active, approval_status, mfa_enabled FROM users WHERE email='2025bidip@gmail.com';"
