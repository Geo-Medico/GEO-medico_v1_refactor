#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, name, email, type FROM providers LIMIT 3;"
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT column_name FROM information_schema.columns WHERE table_name='providers' ORDER BY ordinal_position;"
