#!/bin/bash
DB="ambulance-postgres-1"
PSQL="sudo docker exec $DB psql -U ambulance -d ambulance_db"

echo "=== Emergency Requests (last 10) ==="
$PSQL -c "SELECT id, status, emergency_type, patient_name, created_at FROM emergency_requests ORDER BY created_at DESC LIMIT 10;"

echo ""
echo "=== Ambulances ==="
$PSQL -c "SELECT id, status, vehicle_number, current_lat, current_lng FROM ambulances LIMIT 20;"

echo ""
echo "=== Staff ==="
$PSQL -c "SELECT id, name, role, is_online FROM ambulance_staff LIMIT 20;"

echo ""
echo "=== Emergency Responses (last 10) ==="
$PSQL -c "SELECT id, status, emergency_request_id, ambulance_id, created_at FROM emergency_responses ORDER BY created_at DESC LIMIT 10;"
