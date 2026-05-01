#!/bin/bash
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
\d ambulance_staff
EOSQL
