-- =============================================================================
-- Lab Assignment Migration
-- Adds assigned_lab_provider_id to labs table so each ordered test is routed
-- to a specific registered diagnostic lab (providers.type = 'lab').
-- =============================================================================

ALTER TABLE labs
  ADD COLUMN IF NOT EXISTS assigned_lab_provider_id INTEGER
    REFERENCES providers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_labs_assigned_lab
  ON labs(assigned_lab_provider_id);

-- Back-fill: assign existing unassigned orders to a random active lab provider
-- (only runs if at least one lab provider exists)
UPDATE labs
SET assigned_lab_provider_id = (
  SELECT id FROM providers
  WHERE type = 'lab' AND is_active = TRUE
  ORDER BY RANDOM()
  LIMIT 1
)
WHERE assigned_lab_provider_id IS NULL;

DO $$
BEGIN
  RAISE NOTICE 'lab-assignment-migration applied: assigned_lab_provider_id column added to labs.';
END $$;
