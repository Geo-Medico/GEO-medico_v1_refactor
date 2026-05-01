#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT id, name, email FROM providers WHERE type='doctor';"
