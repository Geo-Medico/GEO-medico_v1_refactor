-- =============================================================================
-- M1 ABDM Compliance Migration
-- Run against: healthcaredb
-- Safe to run multiple times (all statements are idempotent)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- STEP 1: Backup & mask Aadhaar numbers (legal requirement — Aadhaar Act 2016)
-- -----------------------------------------------------------------------------

-- Backup before masking
CREATE TABLE IF NOT EXISTS patients_aadhar_backup AS
  SELECT patient_id, aadhar_number, created_at
  FROM patients WHERE aadhar_number IS NOT NULL;

-- Mask full Aadhaar to last 4 digits only
UPDATE patients
SET aadhar_number = 'XXXX-XXXX-' || RIGHT(REPLACE(REPLACE(aadhar_number, ' ', ''), '-', ''), 4)
WHERE aadhar_number IS NOT NULL
  AND aadhar_number NOT LIKE 'XXXX-%'
  AND LENGTH(REPLACE(REPLACE(aadhar_number, ' ', ''), '-', '')) >= 4;

-- Rename column so code can never accidentally store full number again
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'aadhar_number'
  ) THEN
    ALTER TABLE patients RENAME COLUMN aadhar_number TO aadhar_last4;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- STEP 2: Add ABHA fields to patients table
-- -----------------------------------------------------------------------------

ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS abha_address    VARCHAR(100),       -- e.g. ravi@abdm
  ADD COLUMN IF NOT EXISTS abha_verified   BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS abha_linked_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS abha_txn_id     VARCHAR(100);       -- NHA transaction ID (temp, for audit)

-- Indexes for fast ABHA lookups
CREATE INDEX IF NOT EXISTS idx_patients_abha_number
  ON patients(abha_number) WHERE abha_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_patients_abha_address
  ON patients(abha_address) WHERE abha_address IS NOT NULL;

-- -----------------------------------------------------------------------------
-- STEP 3: Add HPR / HFR registry IDs to providers
-- -----------------------------------------------------------------------------

ALTER TABLE providers
  ADD COLUMN IF NOT EXISTS hpr_id             VARCHAR(50),    -- Health Professional Registry (doctors)
  ADD COLUMN IF NOT EXISTS hfr_id             VARCHAR(50),    -- Health Facility Registry (hospitals/labs)
  ADD COLUMN IF NOT EXISTS abdm_registered    BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS abdm_registered_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_providers_hpr_id
  ON providers(hpr_id) WHERE hpr_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_providers_hfr_id
  ON providers(hfr_id) WHERE hfr_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- STEP 4: Tag medical records, prescriptions, labs with HIP ID (M2 prep)
-- -----------------------------------------------------------------------------

ALTER TABLE medical_records
  ADD COLUMN IF NOT EXISTS hip_id           VARCHAR(100),   -- HFR ID of facility that created this record
  ADD COLUMN IF NOT EXISTS fhir_resource_id UUID,           -- assigned when pushed to ABDM
  ADD COLUMN IF NOT EXISTS pushed_to_abdm   BOOLEAN DEFAULT false;

ALTER TABLE prescriptions
  ADD COLUMN IF NOT EXISTS hip_id           VARCHAR(100),
  ADD COLUMN IF NOT EXISTS fhir_resource_id UUID,
  ADD COLUMN IF NOT EXISTS pushed_to_abdm   BOOLEAN DEFAULT false;

ALTER TABLE labs
  ADD COLUMN IF NOT EXISTS hip_id           VARCHAR(100),
  ADD COLUMN IF NOT EXISTS fhir_resource_id UUID,
  ADD COLUMN IF NOT EXISTS pushed_to_abdm   BOOLEAN DEFAULT false;

-- -----------------------------------------------------------------------------
-- STEP 5: Create audit_log table (PHI access trail — required for compliance)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS audit_log (
  id            BIGSERIAL PRIMARY KEY,
  event_time    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_user_id INTEGER,
  actor_role    VARCHAR(50),
  action        VARCHAR(100) NOT NULL,      -- e.g. VIEW_RECORD, CREATE_PRESCRIPTION
  resource_type VARCHAR(50),                -- e.g. medical_record, prescription
  resource_id   INTEGER,
  patient_id    INTEGER,
  ip_address    INET,
  details       JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_log_patient
  ON audit_log(patient_id, event_time DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_actor
  ON audit_log(actor_user_id, event_time DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_time
  ON audit_log(event_time DESC);

-- -----------------------------------------------------------------------------
-- DONE
-- -----------------------------------------------------------------------------
SELECT 'M1 ABDM migration complete' AS status;
