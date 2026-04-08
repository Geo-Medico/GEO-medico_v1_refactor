-- Fix stale hospital_id references pointing to deleted providers
-- This stops the 404 errors and re-enables doctor visibility
UPDATE providers
SET hospital_id = NULL
WHERE hospital_id IS NOT NULL
  AND hospital_id NOT IN (SELECT id FROM providers);

-- Verify
SELECT id, name, type, hospital_id FROM providers WHERE type = 'doctor';
