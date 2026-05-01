#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, name, email, is_active FROM providers WHERE type='doctor';"
