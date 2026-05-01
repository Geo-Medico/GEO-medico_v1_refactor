#!/bin/bash
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
SELECT id, name, role, "isAvailable", "onDuty", "isActive" FROM ambulance_staff;
EOSQL
