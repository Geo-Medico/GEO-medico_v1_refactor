#!/bin/bash
# Check password hash for both carehospital and appollo to compare
psql -U healthcare -d healthcaredb -c "SELECT id, email, role, is_active, approval_status, LEFT(password_hash,30) as pw_prefix FROM users WHERE email IN ('carehospital175@gmail.com','appollo@gmail.com','apollo@gmail.com') ORDER BY id;"
