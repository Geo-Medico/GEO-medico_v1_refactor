-- ============================================================
-- AUDIT SCRIPT: Check all dependencies before doctors migration
-- Run: psql -U postgres -d healthcaredb -f audit.sql
-- ============================================================

SELECT '== PROVIDERS (type=doctor) ==' AS section;
SELECT id, name, email, department_id, hospital_id, specialization, is_active
FROM providers WHERE type='doctor';

SELECT '== DOCTORS TABLE ==' AS section;
SELECT id, name, email, department_id, hospital_id, specialization, is_active
FROM doctors;

SELECT '== FK CONSTRAINTS referencing providers or doctors ==' AS section;
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS fk_to,
  ccu.column_name AS fk_col
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND ccu.table_name IN ('providers','doctors')
ORDER BY tc.table_name, kcu.column_name;

SELECT '== PRESCRIPTIONS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='prescriptions' ORDER BY ordinal_position;

SELECT '== PRESCRIPTIONS: doctor_id values in use ==' AS section;
SELECT doctor_id, COUNT(*) AS cnt FROM prescriptions
WHERE doctor_id IS NOT NULL GROUP BY doctor_id ORDER BY doctor_id;

SELECT '== MEDICAL_RECORDS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='medical_records' ORDER BY ordinal_position;

SELECT '== MEDICAL_RECORDS: doctor_id values in use ==' AS section;
SELECT doctor_id, COUNT(*) AS cnt FROM medical_records
WHERE doctor_id IS NOT NULL GROUP BY doctor_id ORDER BY doctor_id;

SELECT '== LAB_REQUESTS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='lab_requests' ORDER BY ordinal_position;

SELECT '== VITALS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='vitals' ORDER BY ordinal_position;

SELECT '== PATIENT_ADMISSIONS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='patient_admissions' ORDER BY ordinal_position;

SELECT '== APPOINTMENTS: doctor_id values in use ==' AS section;
SELECT doctor_id, COUNT(*) AS cnt FROM appointments
WHERE doctor_id IS NOT NULL GROUP BY doctor_id ORDER BY doctor_id;

SELECT '== APPOINTMENTS: served_by_doctor_id values in use ==' AS section;
SELECT served_by_doctor_id, COUNT(*) AS cnt FROM appointments
WHERE served_by_doctor_id IS NOT NULL GROUP BY served_by_doctor_id ORDER BY served_by_doctor_id;

SELECT '== REFERRALS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='referrals' ORDER BY ordinal_position;

SELECT '== CONSENTS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='consents' ORDER BY ordinal_position;

SELECT '== NURSE_PATIENT_ASSIGNMENTS columns ==' AS section;
SELECT column_name, data_type
FROM information_schema.columns WHERE table_name='nurse_patient_assignments' ORDER BY ordinal_position;

SELECT '== ID OVERLAP CHECK (doctors.id that already exist in providers) ==' AS section;
SELECT d.id AS doctors_id, d.name AS doctors_name, p.id AS providers_id, p.name AS providers_name
FROM doctors d
LEFT JOIN providers p ON p.id = d.id
ORDER BY d.id;

SELECT '== EMAIL OVERLAP CHECK ==' AS section;
SELECT d.id AS doctors_id, d.name AS doctors_name, d.email, p.id AS providers_id, p.name AS providers_name
FROM doctors d
LEFT JOIN providers p ON LOWER(p.email) = LOWER(d.email)
ORDER BY d.id;
