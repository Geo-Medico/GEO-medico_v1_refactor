#!/bin/bash
# Check remaining migration items

echo "=== Step 4: HIP/FHIR columns on medical_records, prescriptions, labs ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_name IN ('medical_records','prescriptions','labs')
  AND column_name IN ('hip_id','fhir_resource_id','pushed_to_abdm')
ORDER BY table_name, column_name;" 2>&1

echo ""
echo "=== audit_log table columns ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name='audit_log'
ORDER BY ordinal_position;" 2>&1

echo ""
echo "=== ABHA-related indexes ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "
SELECT indexname FROM pg_indexes
WHERE tablename IN ('patients','providers','audit_log')
  AND indexname LIKE '%abha%' OR indexname LIKE '%hpr%' OR indexname LIKE '%hfr%' OR indexname LIKE '%audit%'
ORDER BY indexname;" 2>&1

echo ""
echo "=== Aadhaar backup row count ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "
SELECT COUNT(*) as backed_up_rows FROM patients_aadhar_backup;" 2>&1

echo ""
echo "=== Check any unmasked Aadhaar still in aadhar_last4 ==="
docker exec healthcare-postgres-1 psql -U healthcare -d healthcaredb -c "
SELECT COUNT(*) as unmasked_count
FROM patients
WHERE aadhar_last4 IS NOT NULL
  AND aadhar_last4 NOT LIKE 'XXXX-%';" 2>&1
