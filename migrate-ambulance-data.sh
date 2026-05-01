#!/bin/bash
# Migrate data from ambulance_db -> healthcaredb
# Only copies rows, skips if already exists (ON CONFLICT DO NOTHING)

OLD_DB="ambulance-postgres-1"
NEW_DB="healthcare-postgres-1"
OLD="sudo docker exec $OLD_DB psql -U ambulance -d ambulance_db"
NEW="sudo docker exec -i $NEW_DB psql -U healthcare -d healthcaredb"

echo "=== Checking data in old ambulance_db ==="
$OLD -c "SELECT 'ambulance_organizations' as t, count(*) FROM ambulance_organizations UNION ALL SELECT 'ambulances', count(*) FROM ambulances UNION ALL SELECT 'ambulance_staff', count(*) FROM ambulance_staff UNION ALL SELECT 'emergency_requests', count(*) FROM emergency_requests UNION ALL SELECT 'emergency_responses', count(*) FROM emergency_responses UNION ALL SELECT 'ambulance_trips', count(*) FROM ambulance_trips;"

echo ""
echo "=== Dumping and importing tables ==="

# Dump each ambulance table from old DB and pipe into new DB
for TABLE in ambulance_organizations ambulance_admins ambulances ambulance_staff emergency_requests emergency_responses ambulance_trips medical_vitals hospital_handovers ambulance_location_history maintenance_logs trip_chat_messages organization_hospital_contracts audit_logs; do
  echo "  Migrating $TABLE..."
  sudo docker exec $OLD_DB pg_dump -U ambulance -d ambulance_db -t "$TABLE" --data-only --inserts --on-conflict-do-nothing 2>/dev/null \
    | sudo docker exec -i $NEW_DB psql -U healthcare -d healthcaredb 2>&1 \
    | grep -v "^SET\|^--\|^$\|rows\|COPY\|pg_dump" | head -5 || true
done

echo ""
echo "=== Data in healthcaredb after migration ==="
$NEW <<'SQL'
SELECT 'ambulance_organizations' as t, count(*) FROM ambulance_organizations
UNION ALL SELECT 'ambulances', count(*) FROM ambulances
UNION ALL SELECT 'ambulance_staff', count(*) FROM ambulance_staff
UNION ALL SELECT 'emergency_requests', count(*) FROM emergency_requests
UNION ALL SELECT 'emergency_responses', count(*) FROM emergency_responses
UNION ALL SELECT 'ambulance_trips', count(*) FROM ambulance_trips;
SQL

echo "MIGRATION DONE"
