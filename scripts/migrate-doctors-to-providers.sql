-- ============================================================
-- MIGRATION: Consolidate doctors table FKs → providers table
--
-- What this does:
--   1. Insert doctors.id=1 (City General) and id=7 (Dr. Sarah Johnson)
--      into providers so all referenced IDs exist there
--   2. Drop all FK constraints that point doctor_id columns → doctors
--   3. Re-add those FK constraints pointing → providers
--   4. Advance the providers sequence past any manually inserted IDs
--
-- Safe to run multiple times (ON CONFLICT DO NOTHING, DROP IF EXISTS).
-- Run inside a transaction — rolls back fully on any error.
-- ============================================================

BEGIN;

-- ============================================================
-- STEP 1: Insert legacy doctors (ids 1 & 7) into providers
--         These only exist in the doctors table, not providers.
--         We keep the same IDs so all existing FK values remain valid.
-- ============================================================

-- ID 1: City General Hospital (seed data referenced by medical_records & appointments)
INSERT INTO providers (
  id, name, email, type, specialization, city, rating, is_active, is_verified, created_at, updated_at
)
VALUES (
  1,
  'City General Hospital',
  'contact@cityhospital.com',
  'doctor',
  'General Medicine',
  'New York',
  4.50,
  true,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- ID 7: Dr. Sarah Johnson (seed data referenced by appointments)
INSERT INTO providers (
  id, name, email, type, specialization, city, rating, is_active, is_verified, created_at, updated_at
)
VALUES (
  7,
  'Dr. Sarah Johnson',
  'dr.johnson@health.com',
  'doctor',
  'Cardiology',
  'New York',
  4.80,
  true,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- IDs 19, 24, 29 — Sarah Johnson duplicates in doctors (no appointment references,
-- but insert them so doctors.hospital_id FK to providers is fully satisfied if needed)
-- Skip: these are pure duplicates with no FK references from other tables.

-- ============================================================
-- STEP 2: Verify all referenced doctor IDs now exist in providers
-- ============================================================
DO $$
DECLARE
  missing_count int;
BEGIN
  SELECT COUNT(*) INTO missing_count
  FROM (
    SELECT DISTINCT doctor_id AS id FROM appointments  WHERE doctor_id IS NOT NULL
    UNION
    SELECT DISTINCT doctor_id FROM prescriptions        WHERE doctor_id IS NOT NULL
    UNION
    SELECT DISTINCT doctor_id FROM medical_records      WHERE doctor_id IS NOT NULL
    UNION
    SELECT DISTINCT doctor_id FROM vitals               WHERE doctor_id IS NOT NULL
    UNION
    SELECT DISTINCT doctor_id FROM labs                 WHERE doctor_id IS NOT NULL
    UNION
    SELECT DISTINCT doctor_id FROM consents             WHERE doctor_id IS NOT NULL
  ) all_ids
  WHERE NOT EXISTS (SELECT 1 FROM providers p WHERE p.id = all_ids.id);

  IF missing_count > 0 THEN
    RAISE EXCEPTION 'ABORT: % doctor IDs referenced in child tables have no matching providers row. Fix before re-running.', missing_count;
  END IF;
  RAISE NOTICE 'CHECK PASSED: all referenced doctor IDs exist in providers.';
END$$;

-- ============================================================
-- STEP 3: Drop all FK constraints that point → doctors table
--         Uses dynamic SQL so we don't hard-code constraint names.
-- ============================================================
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tc.constraint_name, tc.table_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu
      ON tc.constraint_name = ccu.constraint_name
      AND tc.table_schema   = ccu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND ccu.table_name     = 'doctors'
      AND tc.table_schema    = 'public'
      -- skip the doctors.hospital_id → providers FK (that's doctors referencing providers, not the reverse)
      AND tc.table_name     != 'doctors'
  LOOP
    EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', r.table_name, r.constraint_name);
    RAISE NOTICE 'Dropped FK constraint "%" on table "%"', r.constraint_name, r.table_name;
  END LOOP;
END$$;

-- ============================================================
-- STEP 4: Re-add FK constraints pointing → providers
-- ============================================================

ALTER TABLE appointments
  ADD CONSTRAINT appointments_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

ALTER TABLE prescriptions
  ADD CONSTRAINT prescriptions_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

ALTER TABLE medical_records
  ADD CONSTRAINT medical_records_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

ALTER TABLE vitals
  ADD CONSTRAINT vitals_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

ALTER TABLE labs
  ADD CONSTRAINT labs_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

ALTER TABLE consents
  ADD CONSTRAINT consents_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;

-- ============================================================
-- STEP 5: Advance providers sequence past any manually inserted IDs
--         so future auto-generated IDs don't collide.
-- ============================================================
SELECT setval(
  pg_get_serial_sequence('providers', 'id'),
  (SELECT MAX(id) FROM providers)
);

-- ============================================================
-- STEP 6: Verification — show final state
-- ============================================================
SELECT 'RESULT: providers.type=doctor' AS section;
SELECT id, name, email, type, department_id, is_active
FROM providers WHERE type = 'doctor' ORDER BY id;

SELECT 'RESULT: FK constraints (should all point to providers now)' AS section;
SELECT tc.table_name, kcu.column_name, ccu.table_name AS fk_to
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN ('appointments','prescriptions','medical_records','vitals','labs','consents')
  AND kcu.column_name = 'doctor_id'
ORDER BY tc.table_name;

COMMIT;

SELECT 'MIGRATION COMPLETE' AS status;
