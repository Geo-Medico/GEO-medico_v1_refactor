-- Fix: Change appointments.doctor_id FK from ON DELETE SET NULL to ON DELETE RESTRICT
-- Step 1: find and drop the existing FK
DO $$
DECLARE
  v_conname text;
BEGIN
  SELECT conname INTO v_conname
  FROM pg_constraint
  WHERE conrelid = 'appointments'::regclass
    AND contype = 'f'
    AND conkey @> ARRAY[(
      SELECT attnum FROM pg_attribute
      WHERE attrelid = 'appointments'::regclass AND attname = 'doctor_id'
    )];

  IF v_conname IS NOT NULL THEN
    EXECUTE 'ALTER TABLE appointments DROP CONSTRAINT ' || quote_ident(v_conname);
  END IF;
END $$;

-- Step 2: re-add FK with ON DELETE RESTRICT (prevent deletion if appointments exist)
ALTER TABLE appointments
  ADD CONSTRAINT appointments_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES providers(id) ON DELETE RESTRICT;
