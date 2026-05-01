-- ═══════════════════════════════════════════════════════════════════════════
-- Care Plans Migration
-- Adds Silver/Gold tier care plans, provider assignments, and patient
-- enrollments.  All new tables — no existing tables are modified.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. care_plans ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS care_plans (
  id             SERIAL       PRIMARY KEY,
  name           VARCHAR(255) NOT NULL,
  tier           VARCHAR(20)  NOT NULL DEFAULT 'silver'
                   CHECK (tier IN ('silver', 'gold')),
  care_type      VARCHAR(50)  NOT NULL,  -- diabetes, cardio, ortho, etc.
  hospital_name  VARCHAR(255),           -- denormalised — cross-service safe
  description    TEXT,
  price_setup    DECIMAL(10,2) DEFAULT 0,
  price_monthly  DECIMAL(10,2) DEFAULT 0,
  is_published   BOOLEAN       DEFAULT FALSE,
  created_by     INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ   DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   DEFAULT NOW()
);

-- ── 2. care_plan_providers ──────────────────────────────────────────────
-- Stores providers (doctor/lab/pharma/ambulance/therapist) assigned to a
-- plan.  provider_ref_id references the provider-service providers table;
-- no FK constraint because it is cross-service.
CREATE TABLE IF NOT EXISTS care_plan_providers (
  id              SERIAL       PRIMARY KEY,
  care_plan_id    INTEGER      NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  provider_ref_id INTEGER      NOT NULL,  -- provider-service providers.id
  provider_name   VARCHAR(255) NOT NULL,
  provider_type   VARCHAR(20)  NOT NULL   -- doctor|lab|pharma|ambulance|therapist
                    CHECK (provider_type IN ('doctor','lab','pharma','ambulance','therapist')),
  role            VARCHAR(50)  DEFAULT 'member',
  price           DECIMAL(10,2) DEFAULT 0,
  is_active       BOOLEAN       DEFAULT TRUE,
  added_at        TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (care_plan_id, provider_ref_id)
);

-- ── 3. care_plan_enrollments ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS care_plan_enrollments (
  id           SERIAL      PRIMARY KEY,
  care_plan_id INTEGER     NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  patient_id   INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status       VARCHAR(20) DEFAULT 'pending'
                 CHECK (status IN ('pending','approved','rejected','active','cancelled')),
  notes        TEXT,
  enrolled_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (care_plan_id, patient_id)
);

-- ── Indexes ──────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_care_plans_tier        ON care_plans(tier);
CREATE INDEX IF NOT EXISTS idx_care_plans_care_type   ON care_plans(care_type);
CREATE INDEX IF NOT EXISTS idx_care_plans_published   ON care_plans(is_published);
CREATE INDEX IF NOT EXISTS idx_cpp_plan               ON care_plan_providers(care_plan_id);
CREATE INDEX IF NOT EXISTS idx_cpp_provider           ON care_plan_providers(provider_ref_id);
CREATE INDEX IF NOT EXISTS idx_cpe_plan               ON care_plan_enrollments(care_plan_id);
CREATE INDEX IF NOT EXISTS idx_cpe_patient            ON care_plan_enrollments(patient_id);
CREATE INDEX IF NOT EXISTS idx_cpe_status             ON care_plan_enrollments(status);
