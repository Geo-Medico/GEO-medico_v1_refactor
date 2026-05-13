#!/bin/bash
set -e

ADMIN_HASH='$2b$12$KJrEOqAazh57j1UQS.2AzuzqSZeWUhT/j1KwlTqGg23N11/CRjvyy'
ASHA_HASH='$2b$12$flGeReoLwRt.BldhFdeH9O0ruzYUy5DY/2S04JMLPknv2LfHeIBuS'

SCHEMA_EXISTS=$(sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -tAc \
    "SELECT 1 FROM information_schema.schemata WHERE schema_name='asha'")

if [ "$SCHEMA_EXISTS" = "1" ]; then
    echo "asha schema already exists — updating passwords to real bcrypt hashes..."
    sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c \
        "UPDATE asha.users SET password_hash='${ADMIN_HASH}' WHERE role='admin'; \
         UPDATE asha.users SET password_hash='${ASHA_HASH}'  WHERE role='asha';"
    echo "Passwords updated."
else
    echo "Applying asha schema migration..."
    sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb \
        < /tmp/asha-didi-integration.sql
    echo "Schema applied. Tables:"
    sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
        -c "SELECT tablename FROM pg_tables WHERE schemaname='asha' ORDER BY tablename;"
fi

echo ""
echo "Seed users:"
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb \
    -c "SELECT email, role, is_active FROM asha.users ORDER BY role;"
