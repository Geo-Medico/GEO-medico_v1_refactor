-- Migration: add age and address columns to patients table
-- Age (in years) – used when exact date of birth is unknown (rural walk-in patients)
ALTER TABLE patients ADD COLUMN IF NOT EXISTS age integer;

-- Address – home address stored directly on the patient record
--            (walk-in patients may not have a linked users row with an address)
ALTER TABLE patients ADD COLUMN IF NOT EXISTS address character varying(500);
