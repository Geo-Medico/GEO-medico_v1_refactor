-- Check medical_records for patient 5 (amitav), latest records
SELECT id, patient_id, doctor_id, appointment_id, visit_date, record_type, title, created_at
FROM medical_records
WHERE patient_id = 5
ORDER BY visit_date DESC NULLS LAST, created_at DESC
LIMIT 10;

-- Check if vitals join correctly to medical records
SELECT mr.id AS record_id, mr.appointment_id, mr.visit_date, 
       v.id AS vital_id, v.bp, v.hr, v.spo2, v.temp, v.weight, v.height,
       v.appointment_id AS vital_appt_id, v.medical_record_id
FROM medical_records mr
LEFT JOIN vitals v ON v.medical_record_id = mr.id OR v.appointment_id = mr.appointment_id
WHERE mr.patient_id = 5
ORDER BY mr.visit_date DESC NULLS LAST, mr.created_at DESC
LIMIT 10;
