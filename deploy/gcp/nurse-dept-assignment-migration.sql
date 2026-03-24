-- Add department and hospital linkage columns to nurses table
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS hospital_provider_id INTEGER REFERENCES providers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_nurses_department_id ON nurses(department_id);
CREATE INDEX IF NOT EXISTS idx_nurses_hospital_provider_id ON nurses(hospital_provider_id);
