SELECT
  v.id,
  v.patient_id,
  u.first_name,
  u.last_name,
  v.doctor_id,
  v.appointment_id,
  v.visit_date,
  v.bp,
  v.hr,
  v.spo2,
  v.temp,
  v.weight,
  v.height,
  v.notes,
  v.created_at
FROM vitals v
JOIN users u ON u.id = v.patient_id
WHERE u.first_name ILIKE '%amitav%'
   OR u.last_name  ILIKE '%amitav%'
ORDER BY v.created_at DESC
LIMIT 10;
