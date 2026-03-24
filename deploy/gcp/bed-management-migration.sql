-- ── Bed Management Tables ─────────────────────────────────────────────────
-- department_beds: individual numbered beds per department per hospital
CREATE TABLE IF NOT EXISTS department_beds (
  id                    SERIAL PRIMARY KEY,
  department_id         INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  hospital_provider_id  INTEGER NOT NULL REFERENCES providers(id)   ON DELETE CASCADE,
  bed_number            VARCHAR(30) NOT NULL,
  bed_type              VARCHAR(30) NOT NULL DEFAULT 'GENERAL',
  -- GENERAL | ICU | HDU | ISOLATION | PAEDIATRIC
  is_active             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_dept_bed UNIQUE (department_id, hospital_provider_id, bed_number)
);

-- patient_admissions: tracks which patient is in which bed + full discharge record
CREATE TABLE IF NOT EXISTS patient_admissions (
  id                        SERIAL PRIMARY KEY,
  admission_number          VARCHAR(30) NOT NULL UNIQUE,      -- ADM-2026-0001
  patient_id                UUID        NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  bed_id                    INTEGER     NOT NULL REFERENCES department_beds(id) ON DELETE RESTRICT,
  department_id             INTEGER     NOT NULL REFERENCES departments(id)     ON DELETE RESTRICT,
  hospital_provider_id      INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
  admitting_provider_id     INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
  appointment_id            INTEGER              REFERENCES appointments(id)    ON DELETE SET NULL,
  criticality               VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',  -- LOW | MEDIUM | HIGH | CRITICAL
  status                    VARCHAR(20) NOT NULL DEFAULT 'ADMITTED', -- ADMITTED | DISCHARGED | TRANSFERRED
  admitted_at               TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  discharged_at             TIMESTAMP,
  discharged_by_provider_id INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
  discharge_diagnosis       TEXT,
  discharge_notes           TEXT,
  discharge_medications     JSONB,
  discharge_instructions    TEXT,
  follow_up_date            DATE,
  created_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dept_beds_dept     ON department_beds(department_id);
CREATE INDEX IF NOT EXISTS idx_dept_beds_hospital  ON department_beds(hospital_provider_id);
CREATE INDEX IF NOT EXISTS idx_admissions_patient  ON patient_admissions(patient_id);
CREATE INDEX IF NOT EXISTS idx_admissions_bed      ON patient_admissions(bed_id);
CREATE INDEX IF NOT EXISTS idx_admissions_dept     ON patient_admissions(department_id);
CREATE INDEX IF NOT EXISTS idx_admissions_status   ON patient_admissions(status);
