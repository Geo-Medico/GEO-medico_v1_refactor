#!/bin/bash
sudo docker exec -i e7916c1ad2bc psql -U healthcare -d healthcaredb -c "SELECT id, email, role, is_active, approval_status, mfa_enabled FROM users WHERE email='2025bidip@gmail.com';"
