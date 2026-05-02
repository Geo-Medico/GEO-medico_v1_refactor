-- =============================================================================
-- ASHA DIDI APP — GeoMedico Integration
-- Strategy: Separate 'asha' schema inside the same healthcaredb database
--
-- WHY SEPARATE SCHEMA:
--   - Zero changes to public.* tables — GeoMedico functionality untouched
--   - ASHA tables live in asha.* namespace
--   - Optional bridge columns link records when a patient crosses systems
--   - Each microservice sets search_path to its own schema
--   - Cross-schema JOINs work natively in PostgreSQL
--
-- MIGRATION SAFETY:
--   - Run this script once on a running GeoMedico instance
--   - Does NOT ALTER, DROP, or MODIFY any public.* table
--   - Fully reversible: DROP SCHEMA asha CASCADE removes all ASHA tables
-- =============================================================================

-- Create the schema
CREATE SCHEMA IF NOT EXISTS asha;

-- Grant usage to the healthcare app user
GRANT USAGE ON SCHEMA asha TO healthcare;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA asha TO healthcare;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA asha TO healthcare;
ALTER DEFAULT PRIVILEGES IN SCHEMA asha GRANT ALL ON TABLES TO healthcare;
ALTER DEFAULT PRIVILEGES IN SCHEMA asha GRANT ALL ON SEQUENCES TO healthcare;

-- =============================================================================
-- ENUMS (scoped to asha schema to avoid collision with public schema types)
-- =============================================================================

CREATE TYPE asha.user_role        AS ENUM ('admin', 'asha');
CREATE TYPE asha.account_status   AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE asha.gender_type      AS ENUM ('Male', 'Female', 'Other');
CREATE TYPE asha.referral_urgency AS ENUM ('URGENT', 'MODERATE', 'ROUTINE');
CREATE TYPE asha.referral_status  AS ENUM ('PENDING', 'ACCEPTED', 'TREATED', 'CANCELLED');
CREATE TYPE asha.incentive_status AS ENUM ('PENDING', 'PAID', 'REJECTED');
CREATE TYPE asha.emergency_status AS ENUM ('DISPATCHED', 'EN_ROUTE', 'ARRIVED', 'COMPLETED', 'CANCELLED');
CREATE TYPE asha.training_status  AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- =============================================================================
-- TABLE 1: asha.users
-- Login accounts for ASHA Didi workers and admins.
--
-- BRIDGE: geomedico_user_id (nullable) → public.users.id
--   Set this when an ASHA Didi also has a GeoMedico login account.
--   Leave NULL for ASHA-only accounts. No FK constraint because public schema
--   is owned by a different service — enforced at application layer.
-- =============================================================================

CREATE TABLE asha.users (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    role                asha.user_role  NOT NULL,
    name                VARCHAR(100)    NOT NULL,
    email               VARCHAR(150)    NOT NULL UNIQUE,
    password_hash       VARCHAR(255)    NOT NULL,
    phone               VARCHAR(15),
    avatar_initials     VARCHAR(4),
    district            VARCHAR(100),
    state               VARCHAR(100),
    designation         VARCHAR(100),
    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
    last_login_at       TIMESTAMPTZ,
    -- Bridge to GeoMedico public.users (INTEGER PK)
    -- NULL = ASHA-only account, not registered on GeoMedico platform
    geomedico_user_id   INTEGER,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN asha.users.geomedico_user_id IS 'Cross-reference to public.users.id — set when this ASHA worker has a GeoMedico login. No FK constraint: enforced at app layer.';

-- =============================================================================
-- TABLE 2: asha.asha_profiles
-- Extended profile for ASHA Didi workers (1-to-1 with asha.users where role=asha)
-- =============================================================================

CREATE TABLE asha.asha_profiles (
    id                      UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID            NOT NULL UNIQUE REFERENCES asha.users(id) ON DELETE CASCADE,
    asha_diary_id           VARCHAR(50)     NOT NULL UNIQUE,    -- e.g. ASHA-CG-RPR-001
    abha_id                 VARCHAR(50)     UNIQUE,             -- e.g. ABHA-91-0001
    village                 VARCHAR(100)    NOT NULL,
    block                   VARCHAR(100)    NOT NULL,
    district                VARCHAR(100)    NOT NULL,
    state                   VARCHAR(100)    NOT NULL DEFAULT 'Chhattisgarh',
    population_covered      INT             CHECK (population_covered > 0),
    join_date               DATE            NOT NULL,
    status                  asha.account_status NOT NULL DEFAULT 'active',
    training_status         asha.training_status NOT NULL DEFAULT 'NOT_STARTED',
    training_phase          SMALLINT        NOT NULL DEFAULT 0 CHECK (training_phase BETWEEN 0 AND 5),
    training_completed_date DATE,
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT asha_training_phase_check
        CHECK (training_phase = 5 OR training_status != 'COMPLETED')
);

-- =============================================================================
-- TABLE 3: asha.patients
-- Community patients managed by ASHA Didi.
-- Separate from public.patients (which requires a GeoMedico login account).
--
-- BRIDGE: geomedico_patient_id (nullable) → public.patients.patient_id (UUID)
--   Set when this patient is later registered on GeoMedico (e.g. referred to
--   a GeoMedico hospital and creates an app account). Enables cross-system
--   continuity of care without data duplication.
-- =============================================================================

CREATE TABLE asha.patients (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    abha_id             VARCHAR(50)     UNIQUE,
    asha_didi_id        UUID            NOT NULL REFERENCES asha.users(id),
    name                VARCHAR(100)    NOT NULL,
    age                 SMALLINT        NOT NULL CHECK (age BETWEEN 0 AND 120),
    gender              asha.gender_type NOT NULL,
    phone               VARCHAR(15),
    address             TEXT,
    village             VARCHAR(100)    NOT NULL,
    blood_group         VARCHAR(5),
    status              VARCHAR(20)     NOT NULL DEFAULT 'active',
    registration_date   DATE            NOT NULL DEFAULT CURRENT_DATE,
    last_visit_date     DATE,
    next_visit_date     DATE,
    -- Bridge to GeoMedico public.patients (UUID PK)
    -- NULL = community-only patient, not registered on GeoMedico
    geomedico_patient_id UUID,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT patients_next_visit_after_last
        CHECK (next_visit_date IS NULL OR last_visit_date IS NULL OR next_visit_date >= last_visit_date)
);

COMMENT ON COLUMN asha.patients.geomedico_patient_id IS 'Cross-reference to public.patients.patient_id — set when this community patient registers on GeoMedico. No FK constraint: enforced at app layer.';

-- =============================================================================
-- TABLE 4: asha.patient_conditions
-- Normalized health conditions per patient.
-- Replaces / complements public.patients.chronic_conditions JSONB
-- (existing GeoMedico data stays as-is; ASHA uses this normalized form)
-- =============================================================================

CREATE TABLE asha.patient_conditions (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      UUID            NOT NULL REFERENCES asha.patients(id) ON DELETE CASCADE,
    condition_name  VARCHAR(200)    NOT NULL,
    diagnosed_date  DATE,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    notes           TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- TABLE 5: asha.patient_medications
-- Normalized medications per patient.
-- Replaces / complements public.patients.permanent_medications JSONB
-- =============================================================================

CREATE TABLE asha.patient_medications (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      UUID            NOT NULL REFERENCES asha.patients(id) ON DELETE CASCADE,
    medication_name VARCHAR(200)    NOT NULL,
    dosage          VARCHAR(100),
    prescribed_by   VARCHAR(100),
    prescribed_date DATE,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- TABLE 6: asha.patient_vitals
-- Historical vitals recorded at each home visit or referral.
-- Separate from public.vitals (which links to appointments/medical_records).
-- Uses NUMERIC precision instead of GeoMedico's VARCHAR vitals.
--
-- NOTE: When a patient bridges to GeoMedico, vitals recorded here can be
-- imported into public.vitals via the bridge patient/user IDs.
-- =============================================================================

CREATE TABLE asha.patient_vitals (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      UUID            NOT NULL REFERENCES asha.patients(id) ON DELETE CASCADE,
    recorded_by     UUID            REFERENCES asha.users(id),
    blood_pressure  VARCHAR(10),                        -- e.g. "120/80"
    temperature_f   NUMERIC(4,1),
    weight_kg       NUMERIC(5,1),
    height_cm       NUMERIC(5,1),
    bmi             NUMERIC(4,1) GENERATED ALWAYS AS (
                        CASE WHEN height_cm > 0
                             THEN ROUND((weight_kg / POWER(height_cm / 100.0, 2))::NUMERIC, 1)
                        END
                    ) STORED,
    recorded_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- TABLE 7: asha.home_visits
-- Visit log for every home visit made by an ASHA Didi.
-- NOT the same as public.home_registrations (which is a patient address record).
-- =============================================================================

CREATE TABLE asha.home_visits (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id          UUID            NOT NULL REFERENCES asha.patients(id),
    asha_didi_id        UUID            NOT NULL REFERENCES asha.users(id),
    visit_date          DATE            NOT NULL DEFAULT CURRENT_DATE,
    bp                  VARCHAR(10),
    temperature_f       NUMERIC(4,1),
    weight_kg           NUMERIC(5,1),
    clinical_notes      TEXT,
    medicines_dispensed TEXT,
    follow_up_date      DATE,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- TABLE 8: asha.referrals
-- Community-to-facility referrals by ASHA Didi.
-- NOT the same as public.referrals (which is provider-to-provider/VCC).
--
-- BRIDGE: geomedico_appointment_id (nullable) → public.appointments.id
--   Set when this referral results in a GeoMedico appointment booking,
--   enabling end-to-end referral tracking across both systems.
-- =============================================================================

CREATE TABLE asha.referrals (
    id                      UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id              UUID                    NOT NULL REFERENCES asha.patients(id),
    asha_didi_id            UUID                    NOT NULL REFERENCES asha.users(id),
    -- Clinical snapshot at time of referral
    symptoms                TEXT                    NOT NULL,
    bp                      VARCHAR(10),
    temperature_f           NUMERIC(4,1),
    weight_kg               NUMERIC(5,1),
    -- Referral details
    urgency                 asha.referral_urgency   NOT NULL DEFAULT 'ROUTINE',
    destination             VARCHAR(200)            NOT NULL,   -- Hospital/PHC name (free text)
    notes                   TEXT,
    status                  asha.referral_status    NOT NULL DEFAULT 'PENDING',
    -- Bridge to GeoMedico: set when referral becomes a GeoMedico appointment
    geomedico_appointment_id INTEGER,
    -- Timestamps
    created_at              TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    accepted_at             TIMESTAMPTZ,
    treated_at              TIMESTAMPTZ,
    cancelled_at            TIMESTAMPTZ,
    cancellation_reason     TEXT,

    CONSTRAINT referral_accepted_after_created
        CHECK (accepted_at IS NULL OR accepted_at >= created_at),
    CONSTRAINT referral_treated_after_accepted
        CHECK (treated_at IS NULL OR accepted_at IS NULL OR treated_at >= accepted_at)
);

COMMENT ON COLUMN asha.referrals.geomedico_appointment_id IS 'Cross-reference to public.appointments.id — set when the referred patient books an appointment on GeoMedico. Enables care continuity tracking.';
COMMENT ON COLUMN asha.referrals.destination IS 'Free-text hospital/PHC name. When geomedico_appointment_id is set, the destination maps to a public.providers row.';

-- =============================================================================
-- TABLE 9: asha.emergency_alerts
-- One-tap emergency dispatch records by ASHA Didi.
-- Separate from public.emergency_requests (GeoMedico ambulance service).
--
-- BRIDGE: geomedico_emergency_id (nullable) → public.emergency_requests.id
--   Set when the alert is escalated to the GeoMedico ambulance dispatch system.
-- =============================================================================

CREATE TABLE asha.emergency_alerts (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    asha_didi_id        UUID                    NOT NULL REFERENCES asha.users(id),
    patient_id          UUID                    REFERENCES asha.patients(id),
    emergency_type      VARCHAR(200)            NOT NULL,
    description         TEXT,
    location_village    VARCHAR(100),
    location_block      VARCHAR(100),
    location_district   VARCHAR(100),
    location_lat        NUMERIC(9,6),
    location_lng        NUMERIC(9,6),
    eta_minutes         SMALLINT,
    ambulance_number    VARCHAR(20),
    receiving_hospital  VARCHAR(200),
    status              asha.emergency_status   NOT NULL DEFAULT 'DISPATCHED',
    -- Bridge to GeoMedico ambulance dispatch system
    geomedico_emergency_id INTEGER,
    dispatched_at       TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    resolved_at         TIMESTAMPTZ
);

COMMENT ON COLUMN asha.emergency_alerts.geomedico_emergency_id IS 'Cross-reference to public.emergency_requests.id — set when escalated to GeoMedico ambulance dispatch.';

-- =============================================================================
-- TABLE 10: asha.incentive_records
-- One record per ASHA Didi per calendar month for incentive tracking.
-- =============================================================================

CREATE TABLE asha.incentive_records (
    id                  UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    asha_didi_id        UUID                    NOT NULL REFERENCES asha.users(id),
    month               SMALLINT                NOT NULL CHECK (month BETWEEN 1 AND 12),
    year                SMALLINT                NOT NULL CHECK (year >= 2018),
    total_amount        NUMERIC(10,2)           NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    status              asha.incentive_status   NOT NULL DEFAULT 'PENDING',
    calculated_at       TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    approved_by         UUID                    REFERENCES asha.users(id),
    approved_at         TIMESTAMPTZ,
    paid_at             TIMESTAMPTZ,
    payment_reference   VARCHAR(100),           -- UPI / bank ref

    UNIQUE (asha_didi_id, month, year),

    CONSTRAINT incentive_paid_after_approved
        CHECK (paid_at IS NULL OR approved_at IS NULL OR paid_at >= approved_at)
);

-- =============================================================================
-- TABLE 11: asha.incentive_tasks
-- Line-item breakdown inside each incentive_record (1-to-many)
-- =============================================================================

CREATE TABLE asha.incentive_tasks (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    incentive_record_id UUID            NOT NULL REFERENCES asha.incentive_records(id) ON DELETE CASCADE,
    task_name           VARCHAR(200)    NOT NULL,
    task_count          INT             NOT NULL DEFAULT 0 CHECK (task_count >= 0),
    rate_per_unit       NUMERIC(8,2)    NOT NULL CHECK (rate_per_unit >= 0),
    amount              NUMERIC(10,2)   NOT NULL CHECK (amount >= 0),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT incentive_task_amount_correct
        CHECK (amount = task_count * rate_per_unit)
);

-- =============================================================================
-- INDEXES
-- =============================================================================

CREATE INDEX idx_asha_users_role             ON asha.users(role);
CREATE INDEX idx_asha_users_email            ON asha.users(email);
CREATE INDEX idx_asha_users_geomedico        ON asha.users(geomedico_user_id) WHERE geomedico_user_id IS NOT NULL;

CREATE INDEX idx_asha_profiles_user          ON asha.asha_profiles(user_id);
CREATE INDEX idx_asha_profiles_dist          ON asha.asha_profiles(district, state);
CREATE INDEX idx_asha_profiles_status        ON asha.asha_profiles(status);

CREATE INDEX idx_asha_patients_asha          ON asha.patients(asha_didi_id);
CREATE INDEX idx_asha_patients_village       ON asha.patients(village);
CREATE INDEX idx_asha_patients_abha          ON asha.patients(abha_id);
CREATE INDEX idx_asha_patients_next_visit    ON asha.patients(next_visit_date) WHERE next_visit_date IS NOT NULL;
CREATE INDEX idx_asha_patients_geomedico     ON asha.patients(geomedico_patient_id) WHERE geomedico_patient_id IS NOT NULL;

CREATE INDEX idx_asha_conditions_patient     ON asha.patient_conditions(patient_id);
CREATE INDEX idx_asha_conditions_active      ON asha.patient_conditions(patient_id) WHERE is_active = TRUE;

CREATE INDEX idx_asha_medications_patient    ON asha.patient_medications(patient_id);
CREATE INDEX idx_asha_medications_active     ON asha.patient_medications(patient_id) WHERE is_active = TRUE;

CREATE INDEX idx_asha_vitals_patient         ON asha.patient_vitals(patient_id, recorded_at DESC);

CREATE INDEX idx_asha_visits_asha            ON asha.home_visits(asha_didi_id);
CREATE INDEX idx_asha_visits_patient         ON asha.home_visits(patient_id);
CREATE INDEX idx_asha_visits_date            ON asha.home_visits(visit_date DESC);

CREATE INDEX idx_asha_referrals_asha         ON asha.referrals(asha_didi_id);
CREATE INDEX idx_asha_referrals_patient      ON asha.referrals(patient_id);
CREATE INDEX idx_asha_referrals_status       ON asha.referrals(status);
CREATE INDEX idx_asha_referrals_urgency      ON asha.referrals(urgency) WHERE status = 'PENDING';
CREATE INDEX idx_asha_referrals_geomedico    ON asha.referrals(geomedico_appointment_id) WHERE geomedico_appointment_id IS NOT NULL;

CREATE INDEX idx_asha_emergency_asha         ON asha.emergency_alerts(asha_didi_id);
CREATE INDEX idx_asha_emergency_status       ON asha.emergency_alerts(status);
CREATE INDEX idx_asha_emergency_geomedico    ON asha.emergency_alerts(geomedico_emergency_id) WHERE geomedico_emergency_id IS NOT NULL;

CREATE INDEX idx_asha_incentive_asha         ON asha.incentive_records(asha_didi_id);
CREATE INDEX idx_asha_incentive_status       ON asha.incentive_records(status);
CREATE INDEX idx_asha_incentive_period       ON asha.incentive_records(year, month);

CREATE INDEX idx_asha_inc_tasks_record       ON asha.incentive_tasks(incentive_record_id);

-- =============================================================================
-- TRIGGERS — auto-update updated_at
-- =============================================================================

CREATE OR REPLACE FUNCTION asha.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_asha_users_updated_at
    BEFORE UPDATE ON asha.users
    FOR EACH ROW EXECUTE FUNCTION asha.set_updated_at();

CREATE TRIGGER trg_asha_profiles_updated_at
    BEFORE UPDATE ON asha.asha_profiles
    FOR EACH ROW EXECUTE FUNCTION asha.set_updated_at();

CREATE TRIGGER trg_asha_patients_updated_at
    BEFORE UPDATE ON asha.patients
    FOR EACH ROW EXECUTE FUNCTION asha.set_updated_at();

-- =============================================================================
-- CROSS-SCHEMA VIEWS
-- These views JOIN asha.* and public.* to enable unified reporting.
-- Read-only — safe for GeoMedico dashboard or analytics.
-- =============================================================================

-- When an ASHA patient has been registered on GeoMedico:
-- shows the complete picture from both systems
CREATE VIEW asha.v_bridged_patients AS
SELECT
    ap.id                       AS asha_patient_id,
    ap.name                     AS asha_name,
    ap.village,
    ap.abha_id                  AS asha_abha_id,
    ap.asha_didi_id,
    ap.geomedico_patient_id,
    -- GeoMedico data (NULL if not bridged)
    gp.abha_number              AS geo_abha_number,
    gp.blood_group              AS geo_blood_group,
    gp.chronic_conditions       AS geo_chronic_conditions,
    gp.emergency_contact        AS geo_emergency_contact
FROM asha.patients ap
LEFT JOIN public.patients gp ON gp.patient_id = ap.geomedico_patient_id
WHERE ap.geomedico_patient_id IS NOT NULL;

-- Referral → GeoMedico appointment continuity
CREATE VIEW asha.v_referral_outcomes AS
SELECT
    r.id                        AS referral_id,
    r.urgency,
    r.status                    AS referral_status,
    r.destination,
    r.created_at                AS referred_at,
    r.geomedico_appointment_id,
    -- GeoMedico appointment details (NULL if not yet booked)
    a.appointment_date,
    a.status                    AS appointment_status,
    a.provider_id               AS geo_provider_id
FROM asha.referrals r
LEFT JOIN public.appointments a ON a.id = r.geomedico_appointment_id;

-- ASHA Didi performance summary
CREATE VIEW asha.v_asha_stats AS
SELECT
    u.id                        AS asha_didi_id,
    u.name,
    prof.village,
    prof.district,
    COUNT(DISTINCT pt.id)       AS total_patients,
    COUNT(DISTINCT hv.id)       AS total_home_visits,
    COUNT(DISTINCT r.id)        AS total_referrals,
    COUNT(DISTINCT ea.id)       AS total_emergencies,
    COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'PENDING') AS pending_referrals
FROM asha.users u
JOIN asha.asha_profiles prof    ON prof.user_id    = u.id
LEFT JOIN asha.patients pt      ON pt.asha_didi_id = u.id
LEFT JOIN asha.home_visits hv   ON hv.asha_didi_id = u.id
LEFT JOIN asha.referrals r      ON r.asha_didi_id  = u.id
LEFT JOIN asha.emergency_alerts ea ON ea.asha_didi_id = u.id
WHERE u.role = 'asha'
GROUP BY u.id, u.name, prof.village, prof.district;

-- =============================================================================
-- SEED DATA
-- =============================================================================

INSERT INTO asha.users (id, role, name, email, password_hash, district, state, designation, avatar_initials)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'admin',
    'Dr. Rajesh Kumar',
    'admin@asha.geomedico.com',
    '$2b$12$KJrEOqAazh57j1UQS.2AzuzqSZeWUhT/j1KwlTqGg23N11/CRjvyy',  -- Admin@1232AzuzqSZeWUhT/j1KwlTqGg23N11/CRjvyy',  -- Admin@123
    'Raipur', 'Chhattisgarh',
    'District Health Officer',
    'RK'
);

INSERT INTO asha.users (id, role, name, email, password_hash, phone, district, state, avatar_initials) VALUES
    ('a0000000-0000-0000-0000-000000000002', 'asha', 'Priya Sharma',  'priya@asha.geomedico.com',  '$2b$12$flGeReoLwRt.BldhFdeH9O0ruzYUy5DY/2S04JMLPknv2LfHeIBuS', '9876543210', 'Raipur',       'Chhattisgarh', 'PS'),
    ('a0000000-0000-0000-0000-000000000003', 'asha', 'Sunita Devi',   'sunita@asha.geomedico.com', '$2b$12$flGeReoLwRt.BldhFdeH9O0ruzYUy5DY/2S04JMLPknv2LfHeIBuS', '9876543211', 'Raipur',       'Chhattisgarh', 'SD'),
    ('a0000000-0000-0000-0000-000000000004', 'asha', 'Meena Patel',   'meena@asha.geomedico.com',  '$2b$12$flGeReoLwRt.BldhFdeH9O0ruzYUy5DY/2S04JMLPknv2LfHeIBuS', '9876543212', 'Durg',         'Chhattisgarh', 'MP'),
    ('a0000000-0000-0000-0000-000000000005', 'asha', 'Kamla Bai',     'kamla@asha.geomedico.com',  '$2b$12$flGeReoLwRt.BldhFdeH9O0ruzYUy5DY/2S04JMLPknv2LfHeIBuS', '9876543213', 'Baloda Bazar', 'Chhattisgarh', 'KB'); -- Asha@123Baloda Bazar', 'Chhattisgarh', 'KB'); -- Asha@123

INSERT INTO asha.asha_profiles (user_id, asha_diary_id, abha_id, village, block, district, state, population_covered, join_date, status, training_status, training_phase, training_completed_date) VALUES
    ('a0000000-0000-0000-0000-000000000002', 'ASHA-CG-RPR-001', 'ABHA-91-0001', 'Rampur',       'Arang',        'Raipur',       'Chhattisgarh', 1050, '2021-03-15', 'active',   'COMPLETED',   5, '2021-12-10'),
    ('a0000000-0000-0000-0000-000000000003', 'ASHA-CG-KHR-002', 'ABHA-91-0002', 'Kharora',      'Arang',        'Raipur',       'Chhattisgarh', 980,  '2020-07-20', 'active',   'COMPLETED',   5, '2021-01-05'),
    ('a0000000-0000-0000-0000-000000000004', 'ASHA-CG-DRG-003', 'ABHA-91-0003', 'Bhilai Nagar', 'Durg',         'Durg',         'Chhattisgarh', 1100, '2022-01-10', 'active',   'IN_PROGRESS', 3, NULL),
    ('a0000000-0000-0000-0000-000000000005', 'ASHA-CG-BBZ-004', 'ABHA-91-0004', 'Simga',        'Baloda Bazar', 'Baloda Bazar', 'Chhattisgarh', 890,  '2019-11-05', 'inactive', 'COMPLETED',   5, '2020-08-15');
