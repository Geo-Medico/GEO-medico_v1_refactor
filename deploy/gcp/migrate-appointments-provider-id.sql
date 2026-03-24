BEGIN;

DROP INDEX IF EXISTS idx_appointments_doctor_id;
ALTER TABLE appointments RENAME COLUMN doctor_id TO provider_id;
CREATE INDEX IF NOT EXISTS idx_appointments_provider_id ON appointments(provider_id);

COMMIT;
