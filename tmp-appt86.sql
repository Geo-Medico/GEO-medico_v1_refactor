-- Migrate department_users from stale dept 1 ("Cardiology") to real dept 43 ("cardiology")
-- for accounts that belong to users of the Care Hospital cardiology department
UPDATE department_users
SET department_id = 43
WHERE department_id = 1
  AND email IN (
    SELECT email FROM department_users WHERE department_id = 1
  );

-- Verify: no more dept 1 cardiology users
SELECT id, email, department_id, name, role, is_active
FROM department_users
WHERE LOWER((SELECT name FROM departments WHERE id = department_users.department_id)) LIKE '%cardio%'
ORDER BY department_id, id;
SELECT du.id, du.email, du.department_id, du.name, du.role, du.is_active,
       d.name AS dept_name
FROM department_users du
JOIN departments d ON d.id = du.department_id
WHERE LOWER(d.name) LIKE '%cardio%'
ORDER BY du.department_id;

-- All 3 cardiology departments + their dept users
SELECT d.id, d.name,
       COUNT(du.id) AS user_count
FROM departments d
LEFT JOIN department_users du ON du.department_id = d.id
WHERE LOWER(d.name) LIKE '%cardio%'
GROUP BY d.id, d.name
ORDER BY d.id;

-- The slug 'cardiology' matches which dept IDs?
-- Slug = lower(name) replace non-alpha → '-'
-- 'Cardiology' → 'cardiology'  (id=1)
-- 'cardio'     → 'cardio'      (id=42)
-- 'cardiology' → 'cardiology'  (id=43)
-- So both id=1 AND id=43 have slug='cardiology'!

-- What providers does GET /providers?departmentId=1&type=doctor return?
SELECT id, name, type, department_id, hospital_id, is_active
FROM providers
WHERE is_active = true
  AND type = 'doctor'
  AND (
    department_id = 1
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(COALESCE(work_schedule->'deptAssignments','[]'::jsonb)) da
      WHERE da->>'deptId' = '1'
    )
  );
SELECT id, name, type, email, is_active, is_verified
FROM providers WHERE id = 52;

-- All hospitals (to see active status + email)
SELECT id, name, type, email, is_active, is_verified
FROM providers WHERE type = 'hospital';

-- Also check if there are duplicate/stale hospital provider records
-- that might confuse ensureHospitalProvider()
SELECT id, name, type, email, is_active, created_at
FROM providers WHERE type = 'hospital'
ORDER BY id;
SELECT hd.department_id, d.name AS dept_name, hd.hospital_provider_id
FROM hospital_departments hd
JOIN departments d ON d.id = hd.department_id
WHERE hd.hospital_provider_id = 52
ORDER BY d.name;

-- All cardiology-related departments
SELECT id, name FROM departments WHERE LOWER(name) LIKE '%cardio%';

-- Which provider/endpoint returns departments for the hospital dashboard?
-- /providers/:id/departments uses this query:
SELECT d.id, d.name
FROM departments d
JOIN hospital_departments hd ON hd.department_id = d.id
WHERE hd.hospital_provider_id = 52
ORDER BY d.name;
SELECT id, name, type, department_id, hospital_id, is_active,
       work_schedule->'deptAssignments' AS dept_assignments
FROM providers
WHERE type = 'doctor'
  AND (
    department_id = 43
    OR hospital_id = 52
    OR work_schedule->'deptAssignments' @> '[{"deptId":43}]'
  )
ORDER BY id;

-- What the /providers?departmentId=43&type=doctor query actually returns:
-- (simulates Provider.list() with departmentId filter)
SELECT p.id, p.name, p.type, p.department_id, p.hospital_id, p.is_active
FROM providers p
WHERE p.is_active = true
  AND p.type = 'doctor'
  AND (
    p.department_id = 43
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(
        COALESCE(p.work_schedule->'deptAssignments', '[]'::jsonb)
      ) AS da
      WHERE (da->>'deptId')::int = 43
    )
  )
ORDER BY p.id;
--    but doctor_id has a valid provider record
UPDATE appointments a
SET doctor_name = p.name
FROM providers p
WHERE a.doctor_id = p.id
  AND (a.doctor_name IS NULL OR TRIM(a.doctor_name) = '');

-- 2. Fix appointment 86 specifically:
--    Correct the stale department_id (1 → 43) and
--    stale hospital_id (13 → 52) to match Dr Alexa's actual dept/hospital
UPDATE appointments
SET department_id = 43,
    hospital_id   = 52
WHERE id = 86;

-- 3. Also fix ALL other stale appointments for doctor 12 that have no dept stamp
--    (set department_id to 43, hospital_id to 52 where they are NULL)
UPDATE appointments
SET department_id = 43,
    hospital_id   = 52
WHERE doctor_id   = 12
  AND department_id IS NULL
  AND hospital_id   IS NULL;

-- Verify
SELECT id, doctor_id, doctor_name, department_id, hospital_id, status
FROM appointments
WHERE doctor_id = 12
ORDER BY id;
SELECT
  a.id,
  a.doctor_id,
  a.doctor_name       AS stored_doctor_name,
  a.department_id     AS appt_dept_id,
  a.hospital_id       AS appt_hospital_id,
  a.patient_id,
  a.status,
  p.name              AS provider_name,
  p.department_id     AS provider_dept_id,
  p.hospital_id       AS provider_hospital_id,
  d.name              AS dept_name,
  hp.name             AS hospital_name,
  COALESCE(
    CASE WHEN d.name IS NOT NULL THEN p.name || ' (' || d.name || ')' ELSE p.name END,
    a.doctor_name
  ) AS resolved_doctor_name
FROM appointments a
LEFT JOIN providers   p  ON p.id = a.doctor_id
LEFT JOIN departments d  ON d.id = a.department_id
LEFT JOIN providers   hp ON hp.id = a.hospital_id
WHERE a.id = 86;

-- What is department_id=1 on the appointment?
SELECT id, name FROM departments WHERE id = 1;

-- What is hospital_id=13 on the appointment?
SELECT id, name, type FROM providers WHERE id = 13;

-- What Cardiology dept exists?
SELECT id, name FROM departments WHERE LOWER(name) LIKE '%cardio%';

-- All appointments for Dr Alexa (doctor_id=12)
SELECT id, appointment_id, doctor_id, doctor_name, department_id, hospital_id, status
FROM appointments WHERE doctor_id = 12 ORDER BY id;
