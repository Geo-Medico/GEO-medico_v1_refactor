#!/bin/bash
sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb << 'EOSQL'
ALTER TABLE emergency_requests RENAME COLUMN "broadcastAttempts" TO "broadcastCount";
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "assignedDoctorId" TEXT;
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "assignedDoctorName" TEXT;
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "assignedDoctorPhone" TEXT;
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "requestedBy" TEXT;
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "requestedByPhone" TEXT;
ALTER TABLE emergency_requests ADD COLUMN IF NOT EXISTS "requestedByRelation" TEXT;
SELECT column_name FROM information_schema.columns WHERE table_name = 'emergency_requests' ORDER BY ordinal_position;
EOSQL
