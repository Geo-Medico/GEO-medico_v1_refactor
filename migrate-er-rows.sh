#!/bin/bash
# Migrate emergency_requests with explicit column mapping (old → new schema)

NEW="sudo docker exec -i healthcare-postgres-1 psql -U healthcare -d healthcaredb"

echo "=== Migrating emergency_requests with column mapping ==="
# Export from old DB as CSV and re-import with mapped columns
sudo docker exec ambulance-postgres-1 psql -U ambulance -d ambulance_db \
  -c "COPY (SELECT id, \"patientId\", \"patientName\", \"patientPhone\", \"patientAge\", \"patientGender\", \"patientBloodGroup\", \"patientAllergies\", \"patientMedHistory\", \"emergencyType\"::text, \"severity\"::text, \"chiefComplaint\", description, \"isConscious\", \"isBleeding\", \"requiresOxygen\", \"pickupLatitude\", \"pickupLongitude\", \"pickupAddress\", \"pickupLandmark\", \"destinationLatitude\", \"destinationLongitude\", \"destinationAddress\", \"preferredHospitalId\", \"preferredHospitalName\", status::text, \"broadcastRadius\", \"broadcastCount\", \"expiresAt\", \"createdAt\", \"updatedAt\", \"completedAt\" FROM emergency_requests) TO STDOUT WITH (FORMAT CSV, HEADER FALSE, NULL '')" \
  | $NEW -c "COPY emergency_requests(id, \"patientId\", \"patientName\", \"patientPhone\", \"patientAge\", \"patientGender\", \"patientBloodGroup\", \"patientAllergies\", \"patientMedHistory\", \"emergencyType\", severity, \"chiefComplaint\", description, \"isConscious\", \"isBleeding\", \"requiresOxygen\", \"pickupLatitude\", \"pickupLongitude\", \"pickupAddress\", \"pickupLandmark\", \"destinationLatitude\", \"destinationLongitude\", \"destinationAddress\", \"preferredHospitalId\", \"preferredHospitalName\", status, \"broadcastRadius\", \"broadcastAttempts\", \"expiresAt\", \"createdAt\", \"updatedAt\", \"completedAt\") FROM STDIN WITH (FORMAT CSV, NULL '')" 2>&1

echo ""
echo "=== Verification ==="
$NEW -c "SELECT id, status, \"patientName\", \"createdAt\" FROM emergency_requests ORDER BY \"createdAt\" DESC LIMIT 10;"

echo "DONE"
