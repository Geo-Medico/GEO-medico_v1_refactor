-- Find all tables with NOT NULL columns that reference providers(id)
-- and drop NOT NULL from any doctor_id / provider_id columns that have SET NULL FKs

-- Drop NOT NULL from all doctor_id columns that have ON DELETE SET NULL FKs
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT kcu.table_name, kcu.column_name
    FROM information_schema.referential_constraints rc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = rc.constraint_name
    JOIN information_schema.columns col
      ON col.table_name = kcu.table_name AND col.column_name = kcu.column_name
    WHERE rc.delete_rule = 'SET NULL'
      AND col.is_nullable = 'NO'
      AND kcu.column_name IN ('doctor_id', 'provider_id', 'hospital_provider_id', 'assigned_lab_provider_id', 'served_by_provider_id')
  LOOP
    RAISE NOTICE 'Fixing: %.%', r.table_name, r.column_name;
    EXECUTE format('ALTER TABLE %I ALTER COLUMN %I DROP NOT NULL', r.table_name, r.column_name);
  END LOOP;
END $$;

SELECT table_name, column_name, is_nullable
FROM information_schema.columns
WHERE column_name LIKE '%doctor_id%' OR column_name LIKE '%provider_id%'
ORDER BY table_name, column_name;
