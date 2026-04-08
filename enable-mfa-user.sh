#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE;"
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "UPDATE users SET mfa_enabled=TRUE WHERE email='sagarikamohapatra2023@gmail.com';"
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, email, mfa_enabled FROM users WHERE mfa_enabled=TRUE;"
