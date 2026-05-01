-- Patch lab_combo_packages: add all columns missing from the initial migration
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS lab_provider_id INTEGER REFERENCES providers(id);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS price            NUMERIC(10,2);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS badge_text       VARCHAR(100);
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS is_featured      BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE lab_combo_packages ADD COLUMN IF NOT EXISTS updated_at       TIMESTAMP DEFAULT NOW();

-- Patch lab_combo_package_tests: the initial migration used test_id; route code and database.js use test_master_id
DO --command=sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c '\d lab_combo_packages' 2>&1
BEGIN
  -- Rename test_id -> test_master_id if test_id exists and test_master_id does not
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='lab_combo_package_tests' AND column_name='test_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='lab_combo_package_tests' AND column_name='test_master_id'
  ) THEN
    ALTER TABLE lab_combo_package_tests RENAME COLUMN test_id TO test_master_id;
  END IF;
END --command=sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcare -c '\d lab_combo_packages' 2>&1;

-- Add sort_order if missing
ALTER TABLE lab_combo_package_tests ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- Add index
CREATE INDEX IF NOT EXISTS idx_lcp_lab ON lab_combo_packages(lab_provider_id);

SELECT 'Patch applied OK' AS status;
