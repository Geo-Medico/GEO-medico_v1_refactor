-- Post-migration sanity check
-- Verify no orphaned doctor_id references anywhere

SELECT 'orphaned appointments.doctor_id' AS check_name,
  COUNT(*) AS orphaned_count
FROM appointments a
WHERE a.doctor_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM providers p WHERE p.id = a.doctor_id);

SELECT 'orphaned prescriptions.doctor_id' AS check_name,
  COUNT(*) AS orphaned_count
FROM prescriptions pr
WHERE pr.doctor_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM providers p WHERE p.id = pr.doctor_id);

SELECT 'orphaned medical_records.doctor_id' AS check_name,
  COUNT(*) AS orphaned_count
FROM medical_records mr
WHERE mr.doctor_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM providers p WHERE p.id = mr.doctor_id);

SELECT 'orphaned vitals.doctor_id' AS check_name,
  COUNT(*) AS orphaned_count
FROM vitals v
WHERE v.doctor_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM providers p WHERE p.id = v.doctor_id);

SELECT 'appointment counts per provider (should match pre-migration)' AS check_name;
SELECT p.id, p.name, COUNT(a.id) AS appointment_count
FROM providers p
LEFT JOIN appointments a ON a.doctor_id = p.id
WHERE p.type = 'doctor'
GROUP BY p.id, p.name ORDER BY p.id;
