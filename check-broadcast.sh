#!/bin/bash
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
SELECT id, status, "patientName", "broadcastCount", "expiresAt", "createdAt"
FROM emergency_requests ORDER BY "createdAt" DESC LIMIT 5;

SELECT id, "isOnline", "isAvailable", "currentStatus", "staffRole"
FROM ambulance_staff LIMIT 10;

SELECT id, status FROM ambulances LIMIT 5;
EOSQL
