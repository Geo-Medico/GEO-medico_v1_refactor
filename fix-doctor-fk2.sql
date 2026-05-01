-- Fix appointments.doctor_id: make nullable + restore ON DELETE SET NULL FK

-- Step 1: drop whatever FK currently exists on doctor_id
DO $$
DECLARE v text;
BEGIN
  SELECT conname INTO v FROM pg_constraint
  WHERE conrelid = 'appointments'::regclass AND contype = 'f'
    AND conkey @> ARRAY[(SELECT attnum FROM pg_attribute
                         WHERE attrelid = 'appointments'::regclass AND attname = 'doctor_id')];
  IF v IS NOT NULL THEN EXECUTE 'ALTER TABLE appointments DROP CONSTRAINT ' || quote_ident(v); END IF;
END $$;

-- Step 2: remove the NOT NULL constraint (was wrongly added)
ALTER TABLE appointments ALTER COLUMN doctor_id DROP NOT NULL;

-- Step 3: restore original FK with ON DELETE SET NULL
ALTER TABLE appointments
  ADD CONSTRAINT appointments_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE SET NULL;
