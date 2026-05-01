#!/bin/bash
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c '\dt' 2>&1 | grep -i trip
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c 'SELECT id, status, "requestId", "patientName" FROM "AmbulanceTrip" ORDER BY "dispatchedAt" DESC LIMIT 6' 2>&1
sudo docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c 'SELECT id, status FROM "EmergencyRequest" WHERE id = '"'"'cmok9mndc0005flasf1723me1'"'"'' 2>&1
