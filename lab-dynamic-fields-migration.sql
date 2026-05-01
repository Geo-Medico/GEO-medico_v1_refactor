-- ─────────────────────────────────────────────────────────────────────────────
-- Lab Module: Dynamic Fields & Cost Propagation migration
-- Safe to re-run (ADD COLUMN IF NOT EXISTS)
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. lab_test_master: store category-specific default field values per test
ALTER TABLE lab_test_master
  ADD COLUMN IF NOT EXISTS type_fields JSONB DEFAULT '{}';

-- 2. labs: link to catalogue entry + store instance-level dynamic field data + cost
ALTER TABLE labs
  ADD COLUMN IF NOT EXISTS test_master_id INTEGER REFERENCES lab_test_master(id) ON DELETE SET NULL;

ALTER TABLE labs
  ADD COLUMN IF NOT EXISTS cost NUMERIC(10,2);

ALTER TABLE labs
  ADD COLUMN IF NOT EXISTS type_data JSONB DEFAULT '{}';
