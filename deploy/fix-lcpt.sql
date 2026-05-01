ALTER TABLE lab_combo_package_tests RENAME COLUMN test_id TO test_master_id; ALTER TABLE lab_combo_package_tests ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
