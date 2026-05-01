-- Add upload-tracking columns to prescriptions table
ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'doctor';
ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS original_filename TEXT;

-- Update existing rows to have a source value
UPDATE prescriptions SET source = 'doctor' WHERE source IS NULL;
