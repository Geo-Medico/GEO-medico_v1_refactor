-- =============================================================================
-- GEOMEDICO Healthcare Platform — Complete Database DDL
-- Database : healthcaredb  (PostgreSQL 15+)
-- Generated: 2025-07-02
-- 
-- This file is the single-source-of-truth DDL that reflects the FINAL state
-- of the healthcaredb schema after applying all migrations in order:
--   1. init-db.sql
--   2. migrate-departments.sql
--   3. patch-virtual-care.sql
--   4. deploy/gcp/bed-management-migration.sql
--   5. deploy/gcp/nurse-migration.sql
--   6. deploy/gcp/nurse-dept-assignment-migration.sql
--   7. deploy/gcp/migrate-appointments-provider-id.sql
--   + column additions discovered from service model code
--
-- Usage:
--   psql -U postgres -d healthcaredb -f healthcare_ddl_complete.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. EXTENSIONS & UTILITY FUNCTION
-- ---------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- =============================================================================
-- SECTION 1 — CORE IDENTITY & PROVIDER TABLES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- users
-- Central authentication table.  Integer PK (id) is used by most FK relations.
-- user_id UUID is the secondary identifier used by patient/nurse UUID relations.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id               SERIAL        PRIMARY KEY,
    user_id          UUID          UNIQUE DEFAULT gen_random_uuid(),
    email            VARCHAR(255)  UNIQUE NOT NULL,
    password_hash    VARCHAR(255)  NOT NULL,
    first_name       VARCHAR(100),
    last_name        VARCHAR(100),
    role             VARCHAR(50)   DEFAULT 'patient',
    phone            VARCHAR(20),
    date_of_birth    DATE,
    address          TEXT,
    is_verified      BOOLEAN       DEFAULT FALSE,
    email_verified   BOOLEAN       DEFAULT FALSE,
    is_active        BOOLEAN       DEFAULT TRUE,
    approval_status  VARCHAR(50)   DEFAULT 'pending',   -- pending | approved | rejected
    approved_by      INTEGER       REFERENCES users(id) ON DELETE SET NULL,
    approved_at      TIMESTAMP,
    rejection_reason TEXT,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email          ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role           ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_user_id        ON users(user_id);
CREATE INDEX IF NOT EXISTS idx_users_approval       ON users(approval_status);

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- providers
-- Hospitals, doctors, labs, pharmacies, clinics.
-- Self-referencing hospital_id lets doctors belong to a hospital.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS providers (
    id                SERIAL          PRIMARY KEY,
    name              VARCHAR(255)    NOT NULL,
    type              VARCHAR(50)     NOT NULL,   -- hospital | doctor | lab | pharmacy | clinic
    email             VARCHAR(255),
    phone             VARCHAR(20),
    address           TEXT,
    city              VARCHAR(100),
    state             VARCHAR(50),
    zip_code          VARCHAR(20),
    latitude          DECIMAL(10, 8),
    longitude         DECIMAL(11, 8),
    specialization    TEXT,
    services          TEXT,
    rating            DECIMAL(3, 2)   DEFAULT 0,
    is_verified       BOOLEAN         DEFAULT FALSE,
    is_active         BOOLEAN         DEFAULT TRUE,
    operating_hours   JSONB,
    license_number    VARCHAR(100),
    experience_years  INTEGER,
    consultation_fee  DECIMAL(10, 2),
    subscription_tier VARCHAR(50)     DEFAULT 'basic',
    bio               TEXT,
    hospital_id       INTEGER         REFERENCES providers(id) ON DELETE SET NULL,
    department_id     INTEGER,        -- soft link; FK added after departments table
    created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_providers_type       ON providers(type);
CREATE INDEX IF NOT EXISTS idx_providers_city       ON providers(city);
CREATE INDEX IF NOT EXISTS idx_providers_location   ON providers(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_providers_hospital   ON providers(hospital_id);
CREATE INDEX IF NOT EXISTS idx_providers_active     ON providers(is_active);

CREATE TRIGGER update_providers_updated_at
    BEFORE UPDATE ON providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- departments
-- System-wide department catalogue (Cardiology, Pediatrics, …).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id          SERIAL        PRIMARY KEY,
    name        VARCHAR(100)  UNIQUE NOT NULL,
    description TEXT,
    phone       VARCHAR(30),
    created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_departments_name ON departments(name);


-- ---------------------------------------------------------------------------
-- hospital_departments
-- Many-to-many: a hospital provider can offer multiple departments.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hospital_departments (
    id                   SERIAL    PRIMARY KEY,
    hospital_provider_id INTEGER   NOT NULL REFERENCES providers(id)   ON DELETE CASCADE,
    department_id        INTEGER   NOT NULL REFERENCES departments(id)  ON DELETE CASCADE,
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (hospital_provider_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_hospital_departments_hospital ON hospital_departments(hospital_provider_id);
CREATE INDEX IF NOT EXISTS idx_hospital_departments_dept     ON hospital_departments(department_id);


-- ---------------------------------------------------------------------------
-- department_users
-- Staff who log in via department portal (department_admin, reception, etc.).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department_users (
    id            SERIAL        PRIMARY KEY,
    department_id INTEGER       NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    email         VARCHAR(255)  NOT NULL UNIQUE,
    password_hash VARCHAR(255)  NOT NULL,
    name          VARCHAR(200),
    role          VARCHAR(50)   DEFAULT 'department_admin',
    is_active     BOOLEAN       DEFAULT TRUE,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_department_users_email ON department_users(email);
CREATE INDEX IF NOT EXISTS idx_department_users_dept  ON department_users(department_id);

CREATE TRIGGER update_department_users_updated_at
    BEFORE UPDATE ON department_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- department_role_policy_assignments
-- Per-hospital, per-department permission matrix for each clinical role.
-- Seeded with 11 default rows per hospital-department pair on first access.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department_role_policy_assignments (
    id                   SERIAL       PRIMARY KEY,
    hospital_provider_id INTEGER      NOT NULL REFERENCES providers(id)   ON DELETE CASCADE,
    department_id        INTEGER      NOT NULL REFERENCES departments(id)  ON DELETE CASCADE,
    role                 VARCHAR(50)  NOT NULL,
    -- Permission flags ---------------------------------------------------------
    view_patients        BOOLEAN      NOT NULL DEFAULT FALSE,
    edit_records         BOOLEAN      NOT NULL DEFAULT FALSE,
    book_appts           BOOLEAN      NOT NULL DEFAULT FALSE,
    prescribe            BOOLEAN      NOT NULL DEFAULT FALSE,
    order_tests          BOOLEAN      NOT NULL DEFAULT FALSE,
    view_reports         BOOLEAN      NOT NULL DEFAULT FALSE,
    enter_vitals         BOOLEAN      NOT NULL DEFAULT FALSE,
    billing              BOOLEAN      NOT NULL DEFAULT FALSE,
    dept_reports         BOOLEAN      NOT NULL DEFAULT FALSE,
    -- --------------------------------------------------------------------------
    created_at           TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (hospital_provider_id, department_id, role)
);

CREATE INDEX IF NOT EXISTS idx_drpa_hospital ON department_role_policy_assignments(hospital_provider_id);
CREATE INDEX IF NOT EXISTS idx_drpa_dept     ON department_role_policy_assignments(department_id);

CREATE TRIGGER update_drpa_updated_at
    BEFORE UPDATE ON department_role_policy_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 2 — PATIENT & NURSE PROFILES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- patients
-- Extended demographic profile for users with role='patient'.
-- UUID-keyed; links to users.user_id.
-- No CREATE TABLE exists in any SQL migration — defined purely in service model.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
    patient_id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID          UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    first_name            VARCHAR(100),
    last_name             VARCHAR(100),
    date_of_birth         DATE,
    gender                VARCHAR(20),
    blood_group           VARCHAR(10),
    phone_number          VARCHAR(20),
    email                 VARCHAR(255),
    abha_number           VARCHAR(100),
    driving_licence       VARCHAR(100),
    aadhar_number         VARCHAR(100),
    abdm_id               VARCHAR(100),
    is_walkin             BOOLEAN       DEFAULT FALSE,
    baseline_height_cm    DECIMAL(5,2),
    baseline_weight_kg    DECIMAL(5,2),
    chronic_conditions    JSONB,
    permanent_medications JSONB,
    known_allergies       JSONB,
    emergency_contact     JSONB,
    created_at            TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_patients_user_id      ON patients(user_id);
CREATE INDEX IF NOT EXISTS idx_patients_abha         ON patients(abha_number);

CREATE TRIGGER update_patients_updated_at
    BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- nurses
-- Extended professional profile for users with role='nurse'.
-- UUID-keyed; links to users.user_id.
-- department_id / hospital_provider_id added by nurse-dept-assignment-migration.sql
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurses (
    nurse_id                     UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID         REFERENCES users(user_id) ON DELETE CASCADE,
    registration_number          VARCHAR(100) UNIQUE,
    nursing_council_registration VARCHAR(255),
    qualification                VARCHAR(100),
    specialization               VARCHAR(100),
    experience_years             INTEGER      DEFAULT 0,
    license_number               VARCHAR(100),
    license_issuing_authority    VARCHAR(255),
    license_valid_from           DATE,
    license_valid_until          DATE,
    employment_type              VARCHAR(50),      -- FULL_TIME | PART_TIME | CONTRACT | AGENCY
    preferred_shift              VARCHAR(30),      -- DAY | NIGHT | ROTATING | FLEXIBLE
    license_verified             BOOLEAN      DEFAULT FALSE,
    is_verified                  BOOLEAN      DEFAULT FALSE,
    is_active                    BOOLEAN      DEFAULT TRUE,
    availability_status          VARCHAR(30)  DEFAULT 'AVAILABLE',
    -- AVAILABLE | ON_DUTY | ON_BREAK | OFF_DUTY | ON_LEAVE | UNAVAILABLE
    skills                       JSONB,
    certifications               JSONB,
    languages                    JSONB,
    available_for_telehealth     BOOLEAN      DEFAULT TRUE,
    available_for_home_visits    BOOLEAN      DEFAULT FALSE,
    service_radius_km            INTEGER,
    max_hours_per_week           INTEGER      DEFAULT 40,
    work_schedule                JSONB,
    department_id                INTEGER      REFERENCES departments(id)  ON DELETE SET NULL,
    hospital_provider_id         INTEGER      REFERENCES providers(id)    ON DELETE SET NULL,
    created_at                   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at                   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_nurses_user_id             ON nurses(user_id);
CREATE INDEX IF NOT EXISTS idx_nurses_registration_number ON nurses(registration_number);
CREATE INDEX IF NOT EXISTS idx_nurses_availability        ON nurses(availability_status);
CREATE INDEX IF NOT EXISTS idx_nurses_department_id       ON nurses(department_id);
CREATE INDEX IF NOT EXISTS idx_nurses_hospital_provider   ON nurses(hospital_provider_id);

CREATE TRIGGER update_nurses_updated_at
    BEFORE UPDATE ON nurses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 3 — APPOINTMENT TABLE
-- =============================================================================

-- ---------------------------------------------------------------------------
-- appointments
-- Core scheduling table.  doctor_id was renamed to provider_id via migration.
-- virtual_care_id added by patch-virtual-care.sql.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
    id                       SERIAL        PRIMARY KEY,
    patient_id               INTEGER       NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    provider_id              INTEGER       NOT NULL REFERENCES providers(id)  ON DELETE CASCADE,
    appointment_date         TIMESTAMP     NOT NULL,
    duration_minutes         INTEGER       DEFAULT 30,
    status                   VARCHAR(50)   DEFAULT 'scheduled',
    -- scheduled | confirmed | completed | cancelled | no_show
    reason                   TEXT,
    notes                    TEXT,
    cancellation_reason      TEXT,
    type                     VARCHAR(100),
    appointment_id           VARCHAR(24)   UNIQUE,   -- human-readable ID e.g. APT-20250101-XXXX
    served_at                TIMESTAMP,
    served_by_provider_id    INTEGER       REFERENCES providers(id),
    appointment_source       VARCHAR(50)   DEFAULT 'direct',
    -- direct | referral | virtual_care | walk_in
    voice_note_transcript    TEXT,
    voice_note_audio_base64  TEXT,
    voice_note_mime_type     VARCHAR(64),
    department_id            INTEGER       REFERENCES departments(id),
    hospital_id              INTEGER       REFERENCES providers(id),
    virtual_care_id          INTEGER,      -- FK to virtual_care_centers added below
    created_at               TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient          ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_provider         ON appointments(provider_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date             ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status           ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_department       ON appointments(department_id);

CREATE TRIGGER update_appointments_updated_at
    BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 4 — MEDICAL RECORDS & CLINICAL SUB-TABLES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- medical_records
-- parent record for a clinical encounter.  vitals/prescriptions/labs hang off
-- this via medical_record_id FK.
-- doctor_id is the specific consulting provider (may differ from provider_id
-- when records are entered by staff on behalf of the doctor).
-- virtual_care_id / care_context added by patch-virtual-care.sql.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medical_records (
    id               SERIAL        PRIMARY KEY,
    patient_id       INTEGER       NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    provider_id      INTEGER       REFERENCES providers(id)          ON DELETE SET NULL,
    doctor_id        INTEGER       REFERENCES providers(id)          ON DELETE SET NULL,
    appointment_id   INTEGER       REFERENCES appointments(id)       ON DELETE SET NULL,
    record_type      VARCHAR(100),
    title            VARCHAR(255)  NOT NULL,
    description      TEXT,
    diagnosis        TEXT,
    prescription     TEXT,
    medications      TEXT,
    lab_results      TEXT,
    file_url         TEXT,
    file_name        VARCHAR(255),
    file_type        VARCHAR(50),
    record_date      DATE,
    visit_date       DATE,
    is_sensitive     BOOLEAN       DEFAULT FALSE,
    ai_suggested     TEXT,
    voice_transcript TEXT,
    virtual_care_id  INTEGER,      -- FK to virtual_care_centers added below
    care_context     VARCHAR(50)   DEFAULT 'clinic',
    -- clinic | hospital | virtual_care | home
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_medical_records_patient     ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_provider    ON medical_records(provider_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor      ON medical_records(doctor_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_appointment ON medical_records(appointment_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_date        ON medical_records(record_date);
CREATE INDEX IF NOT EXISTS idx_medical_records_type        ON medical_records(record_type);

CREATE TRIGGER update_medical_records_updated_at
    BEFORE UPDATE ON medical_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- vitals
-- One set of vitals per appointment/visit, linked to a medical record.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vitals (
    id                 SERIAL    PRIMARY KEY,
    medical_record_id  INTEGER   REFERENCES medical_records(id) ON DELETE CASCADE,
    patient_id         INTEGER   NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    doctor_id          INTEGER   REFERENCES providers(id)        ON DELETE SET NULL,
    appointment_id     INTEGER   REFERENCES appointments(id)     ON DELETE SET NULL,
    visit_date         DATE,
    bp                 VARCHAR(20),    -- blood pressure   e.g. "120/80"
    hr                 VARCHAR(20),    -- heart rate       e.g. "72"
    spo2               VARCHAR(20),    -- oxygen saturation e.g. "98"
    temp               VARCHAR(20),    -- temperature      e.g. "98.6"
    weight             VARCHAR(20),    -- kg
    height             VARCHAR(20),    -- cm
    notes              TEXT,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vitals_patient    ON vitals(patient_id);
CREATE INDEX IF NOT EXISTS idx_vitals_record     ON vitals(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_vitals_appointment ON vitals(appointment_id);
CREATE INDEX IF NOT EXISTS idx_vitals_visit_date ON vitals(visit_date);

CREATE TRIGGER update_vitals_updated_at
    BEFORE UPDATE ON vitals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- prescriptions
-- One prescription per appointment (UNIQUE on appointment_id).
-- AI-assist fields: ai_symptoms, ai_history, ai_meds, ai_suggested.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prescriptions (
    id                 SERIAL    PRIMARY KEY,
    medical_record_id  INTEGER   REFERENCES medical_records(id) ON DELETE CASCADE,
    patient_id         INTEGER   NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    doctor_id          INTEGER   REFERENCES providers(id)        ON DELETE SET NULL,
    appointment_id     INTEGER   UNIQUE REFERENCES appointments(id) ON DELETE SET NULL,
    visit_date         DATE,
    prescription_text  TEXT,
    ai_suggested       TEXT,
    ai_symptoms        TEXT,
    ai_history         TEXT,
    ai_meds            TEXT,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient    ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_record     ON prescriptions(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor     ON prescriptions(doctor_id);

CREATE TRIGGER update_prescriptions_updated_at
    BEFORE UPDATE ON prescriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- labs
-- One-to-many lab/imaging results per appointment or medical record.
-- assigned_lab_provider_id: lab provider (type='lab') assigned to fulfil the order.
-- doctor_id is nullable — lab orders can be created without an ordering doctor.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS labs (
    id                       SERIAL        PRIMARY KEY,
    medical_record_id        INTEGER       REFERENCES medical_records(id) ON DELETE CASCADE,
    patient_id               INTEGER       NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    doctor_id                INTEGER       REFERENCES providers(id)        ON DELETE SET NULL,
    appointment_id           INTEGER       REFERENCES appointments(id)     ON DELETE SET NULL,
    visit_date               DATE,
    name                     VARCHAR(255)  NOT NULL,   -- test name e.g. "CBC", "Chest X-Ray"
    result                   TEXT,
    units                    VARCHAR(50),
    normal_range             VARCHAR(100),
    status                   VARCHAR(50)   DEFAULT 'ordered',
    -- ordered | in_progress | resulted | reviewed
    notes                    TEXT,
    assigned_lab_provider_id INTEGER       REFERENCES providers(id)        ON DELETE SET NULL,
    created_at               TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_labs_patient     ON labs(patient_id);
CREATE INDEX IF NOT EXISTS idx_labs_record      ON labs(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_labs_appointment ON labs(appointment_id);
CREATE INDEX IF NOT EXISTS idx_labs_status      ON labs(status);

CREATE TRIGGER update_labs_updated_at
    BEFORE UPDATE ON labs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 5 — CONSENT TABLE
-- =============================================================================

-- ---------------------------------------------------------------------------
-- consents
-- ABDM-style patient consent for data access.
-- doctor_id = the requesting provider (Consent.js uses this column name).
-- provider_id = the data-holding provider (original init-db.sql column).
-- status column supersedes the boolean is_active for richer lifecycle.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consents (
    id                  SERIAL        PRIMARY KEY,
    patient_id          INTEGER       NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    doctor_id           INTEGER       REFERENCES providers(id)          ON DELETE CASCADE,
    provider_id         INTEGER       REFERENCES providers(id)          ON DELETE CASCADE,
    third_party_id      INTEGER       REFERENCES providers(id)          ON DELETE SET NULL,
    consent_type        VARCHAR(100)  NOT NULL,
    data_scope          JSONB,
    purpose             TEXT,
    status              VARCHAR(50)   DEFAULT 'pending',
    -- pending | active | rejected | revoked | expired
    granted_at          TIMESTAMP,
    expires_at          TIMESTAMP,
    revoked_at          TIMESTAMP,
    revocation_reason   TEXT,
    is_active           BOOLEAN       DEFAULT TRUE,
    created_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consents_patient    ON consents(patient_id);
CREATE INDEX IF NOT EXISTS idx_consents_doctor     ON consents(doctor_id);
CREATE INDEX IF NOT EXISTS idx_consents_provider   ON consents(provider_id);
CREATE INDEX IF NOT EXISTS idx_consents_status     ON consents(status);
CREATE INDEX IF NOT EXISTS idx_consents_active     ON consents(is_active);
CREATE INDEX IF NOT EXISTS idx_consents_expires    ON consents(expires_at);

CREATE TRIGGER update_consents_updated_at
    BEFORE UPDATE ON consents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 6 — BILLING TABLES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- subscriptions
-- Platform subscription plans per user.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscriptions (
    id                  SERIAL        PRIMARY KEY,
    user_id             INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_name           VARCHAR(100)  NOT NULL,
    billing_cycle       VARCHAR(50)   DEFAULT 'monthly',
    amount              DECIMAL(10,2) NOT NULL,
    currency            VARCHAR(3)    DEFAULT 'USD',
    status              VARCHAR(50)   DEFAULT 'active',
    start_date          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    end_date            TIMESTAMP,
    cancelled_at        TIMESTAMP,
    next_billing_date   TIMESTAMP,
    payment_method      JSONB,
    created_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user         ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status       ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_billing ON subscriptions(next_billing_date);

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- transactions
-- Payment event log for subscriptions and ad-hoc charges.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
    id                      SERIAL        PRIMARY KEY,
    user_id                 INTEGER       NOT NULL REFERENCES users(id)          ON DELETE CASCADE,
    subscription_id         INTEGER       REFERENCES subscriptions(id)           ON DELETE SET NULL,
    amount                  DECIMAL(10,2) NOT NULL,
    currency                VARCHAR(3)    DEFAULT 'USD',
    status                  VARCHAR(50)   DEFAULT 'pending',
    transaction_type        VARCHAR(50),
    payment_method          VARCHAR(50),
    transaction_reference   VARCHAR(255),
    description             TEXT,
    metadata                JSONB,
    processed_at            TIMESTAMP,
    created_at              TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_transactions_user          ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_subscription  ON transactions(subscription_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status        ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_reference     ON transactions(transaction_reference);


-- =============================================================================
-- SECTION 7 — ANALYTICS & FHIR CACHE
-- =============================================================================

-- ---------------------------------------------------------------------------
-- analytics_events
-- Generic event log for product analytics and audit trail.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analytics_events (
    id          SERIAL        PRIMARY KEY,
    event_type  VARCHAR(100)  NOT NULL,
    user_id     INTEGER       REFERENCES users(id) ON DELETE SET NULL,
    session_id  VARCHAR(255),
    event_data  JSONB,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    timestamp   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type      ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user      ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session   ON analytics_events(session_id);


-- ---------------------------------------------------------------------------
-- fhir_resources
-- Cache for FHIR R4 resources synced from/to external FHIR servers.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fhir_resources (
    resource_type    TEXT      NOT NULL,
    resource_id      TEXT      NOT NULL,
    resource_version TEXT,
    payload          JSONB     NOT NULL,
    last_changed     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (resource_type, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_fhir_resources_type         ON fhir_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_fhir_resources_last_changed ON fhir_resources(last_changed);


-- =============================================================================
-- SECTION 8 — VIRTUAL CARE SYSTEM
-- =============================================================================

-- ---------------------------------------------------------------------------
-- virtual_homes
-- Organisations that manage home-care and tele-care programmes.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS virtual_homes (
    id          SERIAL        PRIMARY KEY,
    name        VARCHAR(200)  NOT NULL,
    description TEXT,
    admin_id    INTEGER       REFERENCES users(id) ON DELETE SET NULL,
    address     TEXT,
    city        VARCHAR(100),
    state       VARCHAR(100),
    country     VARCHAR(100)  DEFAULT 'India',
    phone       VARCHAR(20),
    email       VARCHAR(150),
    is_active   BOOLEAN       DEFAULT TRUE,
    created_at  TIMESTAMP     DEFAULT NOW(),
    updated_at  TIMESTAMP     DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_virtual_homes_admin ON virtual_homes(admin_id);

CREATE TRIGGER update_virtual_homes_updated_at
    BEFORE UPDATE ON virtual_homes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- virtual_care_templates
-- Reusable care programme definitions (Diabetes Care, Cardio Care, …).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS virtual_care_templates (
    id          SERIAL        PRIMARY KEY,
    name        VARCHAR(200)  NOT NULL UNIQUE,
    description TEXT,
    care_type   VARCHAR(100)  NOT NULL,
    -- diabetes | cardio | mental_health | maternal | oncology | respiratory | ortho | paediatric
    color       VARCHAR(20)   DEFAULT '#00796B',
    icon        VARCHAR(50)   DEFAULT 'LocalHospital',
    created_by  INTEGER       REFERENCES users(id) ON DELETE SET NULL,
    is_active   BOOLEAN       DEFAULT TRUE,
    created_at  TIMESTAMP     DEFAULT NOW(),
    updated_at  TIMESTAMP     DEFAULT NOW()
);

CREATE TRIGGER update_virtual_care_templates_updated_at
    BEFORE UPDATE ON virtual_care_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- virtual_care_centers
-- A deployed instance of a care template within a virtual home.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS virtual_care_centers (
    id               SERIAL        PRIMARY KEY,
    template_id      INTEGER       REFERENCES virtual_care_templates(id) ON DELETE SET NULL,
    virtual_home_id  INTEGER       REFERENCES virtual_homes(id)          ON DELETE CASCADE,
    name             VARCHAR(200)  NOT NULL,
    description      TEXT,
    admin_id         INTEGER       REFERENCES users(id) ON DELETE SET NULL,
    is_active        BOOLEAN       DEFAULT TRUE,
    created_at       TIMESTAMP     DEFAULT NOW(),
    updated_at       TIMESTAMP     DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vcc_home     ON virtual_care_centers(virtual_home_id);
CREATE INDEX IF NOT EXISTS idx_vcc_template ON virtual_care_centers(template_id);

CREATE TRIGGER update_virtual_care_centers_updated_at
    BEFORE UPDATE ON virtual_care_centers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Now that virtual_care_centers exists, add the deferred FKs
ALTER TABLE appointments   ADD COLUMN IF NOT EXISTS virtual_care_id INTEGER REFERENCES virtual_care_centers(id);
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS virtual_care_id INTEGER REFERENCES virtual_care_centers(id);

CREATE INDEX IF NOT EXISTS idx_appointments_vc   ON appointments(virtual_care_id);
CREATE INDEX IF NOT EXISTS idx_med_records_vc    ON medical_records(virtual_care_id);


-- ---------------------------------------------------------------------------
-- virtual_care_members
-- Providers (doctors, nurses, labs) who are part of a virtual care centre.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS virtual_care_members (
    id               SERIAL      PRIMARY KEY,
    virtual_care_id  INTEGER     REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
    provider_id      INTEGER     REFERENCES providers(id)            ON DELETE CASCADE,
    member_role      VARCHAR(50) DEFAULT 'member',
    -- lead_doctor | member | support
    is_active        BOOLEAN     DEFAULT TRUE,
    joined_at        TIMESTAMP   DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vcm_unique
    ON virtual_care_members(virtual_care_id, provider_id) WHERE is_active = TRUE;


-- ---------------------------------------------------------------------------
-- virtual_care_enrollments
-- Patient enrolments in a virtual care centre.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS virtual_care_enrollments (
    id               SERIAL      PRIMARY KEY,
    virtual_care_id  INTEGER     REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
    patient_id       INTEGER     REFERENCES users(id)                ON DELETE CASCADE,
    enrolled_at      TIMESTAMP   DEFAULT NOW(),
    enrolled_by      INTEGER     REFERENCES users(id),
    status           VARCHAR(30) DEFAULT 'active',
    -- active | paused | discharged
    notes            TEXT,
    UNIQUE (virtual_care_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_vce_patient ON virtual_care_enrollments(patient_id);


-- ---------------------------------------------------------------------------
-- home_registrations
-- Patient home address and primary-condition profile for home/VHC assignment.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS home_registrations (
    id                        SERIAL      PRIMARY KEY,
    user_id                   INTEGER     REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    address                   TEXT        NOT NULL,
    city                      VARCHAR(100),
    state                     VARCHAR(100),
    pin_code                  VARCHAR(10),
    latitude                  DECIMAL(9,6),
    longitude                 DECIMAL(9,6),
    primary_conditions        TEXT[],
    care_preferences          TEXT[],
    assigned_virtual_home_id  INTEGER     REFERENCES virtual_homes(id),
    assigned_virtual_care_id  INTEGER     REFERENCES virtual_care_centers(id),
    created_at                TIMESTAMP   DEFAULT NOW(),
    updated_at                TIMESTAMP   DEFAULT NOW()
);

CREATE TRIGGER update_home_registrations_updated_at
    BEFORE UPDATE ON home_registrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- referrals
-- Provider-to-provider or provider-to-virtual-care referrals.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS referrals (
    id                  SERIAL        PRIMARY KEY,
    from_provider_id    INTEGER       REFERENCES providers(id),
    to_provider_id      INTEGER       REFERENCES providers(id),
    to_virtual_care_id  INTEGER       REFERENCES virtual_care_centers(id),
    patient_id          INTEGER       REFERENCES users(id)         ON DELETE CASCADE,
    appointment_id      INTEGER       REFERENCES appointments(id),
    referral_reason     TEXT,
    clinical_notes      TEXT,
    priority            VARCHAR(20)   DEFAULT 'routine',
    -- routine | urgent | emergency
    status              VARCHAR(30)   DEFAULT 'pending',
    -- pending | accepted | rejected | completed
    referred_at         TIMESTAMP     DEFAULT NOW(),
    responded_at        TIMESTAMP,
    created_at          TIMESTAMP     DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referrals_patient ON referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status  ON referrals(status);


-- =============================================================================
-- SECTION 9 — BED MANAGEMENT
-- =============================================================================

-- ---------------------------------------------------------------------------
-- department_beds
-- Individual numbered beds per department per hospital.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department_beds (
    id                    SERIAL      PRIMARY KEY,
    department_id         INTEGER     NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    hospital_provider_id  INTEGER     NOT NULL REFERENCES providers(id)   ON DELETE CASCADE,
    bed_number            VARCHAR(30) NOT NULL,
    bed_type              VARCHAR(30) NOT NULL DEFAULT 'GENERAL',
    -- GENERAL | ICU | HDU | ISOLATION | PAEDIATRIC
    is_active             BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_dept_bed UNIQUE (department_id, hospital_provider_id, bed_number)
);

CREATE INDEX IF NOT EXISTS idx_dept_beds_dept     ON department_beds(department_id);
CREATE INDEX IF NOT EXISTS idx_dept_beds_hospital ON department_beds(hospital_provider_id);


-- ---------------------------------------------------------------------------
-- patient_admissions
-- Tracks admitted patients, bed assignment, and full discharge record.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_admissions (
    id                          SERIAL      PRIMARY KEY,
    admission_number            VARCHAR(30) NOT NULL UNIQUE,     -- ADM-2026-0001
    patient_id                  UUID        NOT NULL REFERENCES users(user_id)     ON DELETE RESTRICT,
    bed_id                      INTEGER     NOT NULL REFERENCES department_beds(id) ON DELETE RESTRICT,
    department_id               INTEGER     NOT NULL REFERENCES departments(id)    ON DELETE RESTRICT,
    hospital_provider_id        INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
    admitting_provider_id       INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
    appointment_id              INTEGER              REFERENCES appointments(id)    ON DELETE SET NULL,
    criticality                 VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    -- LOW | MEDIUM | HIGH | CRITICAL
    status                      VARCHAR(20) NOT NULL DEFAULT 'ADMITTED',
    -- ADMITTED | DISCHARGED | TRANSFERRED
    admitted_at                 TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    discharged_at               TIMESTAMP,
    discharged_by_provider_id   INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
    discharge_diagnosis         TEXT,
    discharge_notes             TEXT,
    discharge_medications       JSONB,
    discharge_instructions      TEXT,
    follow_up_date              DATE,
    created_at                  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admissions_patient  ON patient_admissions(patient_id);
CREATE INDEX IF NOT EXISTS idx_admissions_bed      ON patient_admissions(bed_id);
CREATE INDEX IF NOT EXISTS idx_admissions_dept     ON patient_admissions(department_id);
CREATE INDEX IF NOT EXISTS idx_admissions_status   ON patient_admissions(status);

CREATE TRIGGER update_patient_admissions_updated_at
    BEFORE UPDATE ON patient_admissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 10 — NURSE MANAGEMENT TABLES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 10.1 nurse_patient_assignments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_patient_assignments (
    assignment_id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)     ON DELETE CASCADE,
    patient_id           UUID        NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    appointment_id       INTEGER              REFERENCES appointments(id)     ON DELETE SET NULL,
    hospital_provider_id INTEGER              REFERENCES providers(id)        ON DELETE SET NULL,
    department_id        INTEGER              REFERENCES departments(id)      ON DELETE SET NULL,
    assignment_type      VARCHAR(50)          DEFAULT 'PRIMARY',
    -- PRIMARY | SECONDARY | HANDOVER | RELIEF
    assigned_at          TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    unassigned_at        TIMESTAMP,
    is_active            BOOLEAN              DEFAULT TRUE,
    notes                TEXT,
    assigned_by          UUID                 REFERENCES users(user_id)       ON DELETE SET NULL,
    created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_patient_assignments_type_check
        CHECK (assignment_type IN ('PRIMARY','SECONDARY','HANDOVER','RELIEF'))
);

CREATE INDEX IF NOT EXISTS idx_npa_nurse_id   ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_npa_patient_id ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_npa_is_active  ON nurse_patient_assignments(is_active);

CREATE TRIGGER update_nurse_patient_assignments_updated_at
    BEFORE UPDATE ON nurse_patient_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.2 nurse_tasks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_tasks (
    task_id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id          UUID         NOT NULL REFERENCES nurses(nurse_id)     ON DELETE CASCADE,
    patient_id        UUID                  REFERENCES patients(patient_id) ON DELETE SET NULL,
    appointment_id    INTEGER               REFERENCES appointments(id)     ON DELETE SET NULL,
    task_type         VARCHAR(50)  NOT NULL,
    -- MEDICATION | VITALS | WOUND_CARE | IV_INFUSION | PATIENT_EDUCATION | DOCUMENTATION | OTHER
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    priority          VARCHAR(20)           DEFAULT 'MEDIUM',
    -- LOW | MEDIUM | HIGH | URGENT
    status            VARCHAR(30)           DEFAULT 'PENDING',
    -- PENDING | IN_PROGRESS | COMPLETED | CANCELLED | OVERDUE
    scheduled_at      TIMESTAMP,
    due_at            TIMESTAMP,
    started_at        TIMESTAMP,
    completed_at      TIMESTAMP,
    completion_notes  TEXT,
    created_by        UUID                  REFERENCES users(user_id) ON DELETE SET NULL,
    created_at        TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_tasks_priority_check
        CHECK (priority IN ('LOW','MEDIUM','HIGH','URGENT')),
    CONSTRAINT nurse_tasks_status_check
        CHECK (status IN ('PENDING','IN_PROGRESS','COMPLETED','CANCELLED','OVERDUE'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_tasks_nurse_id   ON nurse_tasks(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_patient_id ON nurse_tasks(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_status     ON nurse_tasks(status);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_due_at     ON nurse_tasks(due_at);

CREATE TRIGGER update_nurse_tasks_updated_at
    BEFORE UPDATE ON nurse_tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.3 nurse_shifts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_shifts (
    shift_id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id              UUID        NOT NULL REFERENCES nurses(nurse_id) ON DELETE CASCADE,
    hospital_provider_id  INTEGER              REFERENCES providers(id)   ON DELETE SET NULL,
    department_id         INTEGER              REFERENCES departments(id) ON DELETE SET NULL,
    shift_type            VARCHAR(30) NOT NULL,
    -- DAY | NIGHT | EVENING | ROTATING | WEEKEND
    shift_date            DATE        NOT NULL,
    start_time            TIME        NOT NULL,
    end_time              TIME        NOT NULL,
    actual_start_time     TIMESTAMP,
    actual_end_time       TIMESTAMP,
    status                VARCHAR(30)          DEFAULT 'SCHEDULED',
    -- SCHEDULED | ACTIVE | COMPLETED | CANCELLED | ABSENT
    break_duration_mins   INTEGER              DEFAULT 30,
    overtime_minutes      INTEGER              DEFAULT 0,
    notes                 TEXT,
    created_by            UUID                 REFERENCES users(user_id) ON DELETE SET NULL,
    created_at            TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_shifts_status_check
        CHECK (status IN ('SCHEDULED','ACTIVE','COMPLETED','CANCELLED','ABSENT')),
    CONSTRAINT nurse_shifts_shift_type_check
        CHECK (shift_type IN ('DAY','NIGHT','EVENING','ROTATING','WEEKEND'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_shifts_nurse_id   ON nurse_shifts(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_shift_date ON nurse_shifts(shift_date);
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_status     ON nurse_shifts(status);

CREATE TRIGGER update_nurse_shifts_updated_at
    BEFORE UPDATE ON nurse_shifts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.4 nurse_leave_requests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_leave_requests (
    leave_id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id          UUID        NOT NULL REFERENCES nurses(nurse_id) ON DELETE CASCADE,
    leave_type        VARCHAR(50) NOT NULL,
    -- SICK | CASUAL | ANNUAL | MATERNITY | PATERNITY | EMERGENCY | COMPENSATORY
    start_date        DATE        NOT NULL,
    end_date          DATE        NOT NULL,
    reason            TEXT,
    status            VARCHAR(30)          DEFAULT 'PENDING',
    -- PENDING | APPROVED | REJECTED | WITHDRAWN
    approved_by       UUID                 REFERENCES users(user_id) ON DELETE SET NULL,
    approved_at       TIMESTAMP,
    rejection_reason  TEXT,
    created_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_leave_requests_status_check
        CHECK (status IN ('PENDING','APPROVED','REJECTED','WITHDRAWN')),
    CONSTRAINT nurse_leave_valid_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_nurse_leave_nurse_id ON nurse_leave_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_leave_status   ON nurse_leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_nurse_leave_dates    ON nurse_leave_requests(start_date, end_date);

CREATE TRIGGER update_nurse_leave_requests_updated_at
    BEFORE UPDATE ON nurse_leave_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.5 nurse_skills
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_skills (
    skill_id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id              UUID         NOT NULL REFERENCES nurses(nurse_id) ON DELETE CASCADE,
    skill_name            VARCHAR(100) NOT NULL,
    skill_category        VARCHAR(50),
    -- CLINICAL | TECHNICAL | ADMINISTRATIVE | SOFT_SKILLS
    proficiency_level     VARCHAR(20)           DEFAULT 'BASIC',
    -- BASIC | INTERMEDIATE | ADVANCED | EXPERT
    years_of_experience   INTEGER               DEFAULT 0,
    last_practiced        DATE,
    is_certified          BOOLEAN               DEFAULT FALSE,
    certification_body    VARCHAR(255),
    certificate_number    VARCHAR(100),
    valid_from            DATE,
    valid_until           DATE,
    created_at            TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_skills_proficiency_check
        CHECK (proficiency_level IN ('BASIC','INTERMEDIATE','ADVANCED','EXPERT')),
    UNIQUE (nurse_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_nurse_skills_nurse_id ON nurse_skills(nurse_id);

CREATE TRIGGER update_nurse_skills_updated_at
    BEFORE UPDATE ON nurse_skills
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.6 nurse_training
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_training (
    training_id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id          UUID         NOT NULL REFERENCES nurses(nurse_id) ON DELETE CASCADE,
    training_name     VARCHAR(255) NOT NULL,
    training_type     VARCHAR(50),
    -- ORIENTATION | MANDATORY | PROFESSIONAL_DEVELOPMENT | CERTIFICATION | SIMULATION
    provider          VARCHAR(255),
    description       TEXT,
    start_date        DATE,
    end_date          DATE,
    completion_date   DATE,
    status            VARCHAR(30)           DEFAULT 'SCHEDULED',
    -- SCHEDULED | IN_PROGRESS | COMPLETED | FAILED | CANCELLED
    score             NUMERIC(5,2),
    pass_score        NUMERIC(5,2),
    certificate_url   TEXT,
    created_by        UUID                  REFERENCES users(user_id) ON DELETE SET NULL,
    created_at        TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP             DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_training_status_check
        CHECK (status IN ('SCHEDULED','IN_PROGRESS','COMPLETED','FAILED','CANCELLED'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_training_nurse_id ON nurse_training(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_training_status   ON nurse_training(status);

CREATE TRIGGER update_nurse_training_updated_at
    BEFORE UPDATE ON nurse_training
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.7 nurse_performance
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_performance (
    performance_id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id                    UUID        NOT NULL REFERENCES nurses(nurse_id) ON DELETE CASCADE,
    evaluation_period_start     DATE        NOT NULL,
    evaluation_period_end       DATE        NOT NULL,
    overall_rating              NUMERIC(3,1),
    patient_care_rating         NUMERIC(3,1),
    communication_rating        NUMERIC(3,1),
    punctuality_rating          NUMERIC(3,1),
    teamwork_rating             NUMERIC(3,1),
    technical_skills_rating     NUMERIC(3,1),
    attendance_score            NUMERIC(5,2),
    tasks_completed             INTEGER              DEFAULT 0,
    tasks_on_time               INTEGER              DEFAULT 0,
    patient_satisfaction_score  NUMERIC(4,2),
    strengths                   TEXT,
    areas_for_improvement       TEXT,
    goals                       TEXT,
    comments                    TEXT,
    evaluated_by                UUID                 REFERENCES users(user_id) ON DELETE SET NULL,
    evaluated_at                TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    created_at                  TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_performance_valid_period   CHECK (evaluation_period_end >= evaluation_period_start),
    CONSTRAINT nurse_performance_overall_range  CHECK (overall_rating BETWEEN 0 AND 5)
);

CREATE INDEX IF NOT EXISTS idx_nurse_perf_nurse_id ON nurse_performance(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_perf_period   ON nurse_performance(evaluation_period_start, evaluation_period_end);

CREATE TRIGGER update_nurse_performance_updated_at
    BEFORE UPDATE ON nurse_performance
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.8 nurse_patient_communication
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_patient_communication (
    communication_id     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)     ON DELETE CASCADE,
    patient_id           UUID        NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    appointment_id       INTEGER              REFERENCES appointments(id)     ON DELETE SET NULL,
    communication_type   VARCHAR(50) NOT NULL,
    -- IN_PERSON | PHONE | EMAIL | SMS | TELEHEALTH | APP
    direction            VARCHAR(10)          DEFAULT 'OUTBOUND',
    -- INBOUND | OUTBOUND
    subject              VARCHAR(255),
    message              TEXT,
    response             TEXT,
    status               VARCHAR(30)          DEFAULT 'SENT',
    -- SENT | RECEIVED | READ | FAILED
    is_urgent            BOOLEAN              DEFAULT FALSE,
    communicated_at      TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_comm_direction_check
        CHECK (direction IN ('INBOUND','OUTBOUND')),
    CONSTRAINT nurse_comm_status_check
        CHECK (status IN ('SENT','RECEIVED','READ','FAILED'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_comm_nurse_id   ON nurse_patient_communication(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_comm_patient_id ON nurse_patient_communication(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_comm_urgent     ON nurse_patient_communication(is_urgent) WHERE is_urgent = TRUE;

CREATE TRIGGER update_nurse_patient_communication_updated_at
    BEFORE UPDATE ON nurse_patient_communication
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 10.9 nurse_notes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_notes (
    note_id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    nurse_id         UUID        NOT NULL REFERENCES nurses(nurse_id)     ON DELETE CASCADE,
    patient_id       UUID        NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    appointment_id   INTEGER              REFERENCES appointments(id)     ON DELETE SET NULL,
    note_type        VARCHAR(50)          DEFAULT 'GENERAL',
    -- GENERAL | ASSESSMENT | HANDOVER | MEDICATION | VITALS | INCIDENT | DISCHARGE
    title            VARCHAR(255),
    content          TEXT        NOT NULL,
    is_confidential  BOOLEAN              DEFAULT FALSE,
    is_flagged       BOOLEAN              DEFAULT FALSE,
    flag_reason      TEXT,
    created_at       TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_notes_type_check
        CHECK (note_type IN ('GENERAL','ASSESSMENT','HANDOVER','MEDICATION','VITALS','INCIDENT','DISCHARGE'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_notes_nurse_id   ON nurse_notes(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_notes_patient_id ON nurse_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_notes_flagged     ON nurse_notes(is_flagged) WHERE is_flagged = TRUE;

CREATE TRIGGER update_nurse_notes_updated_at
    BEFORE UPDATE ON nurse_notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- SECTION 11 — ROLE GRANTS
-- =============================================================================

-- Create application user (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'healthcare') THEN
        CREATE USER healthcare WITH PASSWORD 'healthcare123';
    END IF;
END $$;

GRANT ALL PRIVILEGES ON DATABASE healthcaredb TO healthcare;
ALTER USER healthcare CREATEDB;
GRANT ALL ON SCHEMA public TO healthcare;
GRANT ALL PRIVILEGES ON ALL TABLES    IN SCHEMA public TO healthcare;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO healthcare;


-- =============================================================================
-- SECTION 12 — VIEWS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- active_subscriptions
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW active_subscriptions AS
SELECT
    s.id,
    s.user_id,
    u.email,
    u.first_name,
    u.last_name,
    s.plan_name,
    s.billing_cycle,
    s.amount,
    s.status,
    s.next_billing_date
FROM subscriptions s
JOIN users u ON s.user_id = u.id
WHERE s.status = 'active'
  AND (s.end_date IS NULL OR s.end_date > CURRENT_TIMESTAMP);


-- ---------------------------------------------------------------------------
-- upcoming_appointments
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW upcoming_appointments AS
SELECT
    a.id,
    a.appointment_date,
    a.duration_minutes,
    a.status,
    a.reason,
    u.id            AS patient_id,
    u.first_name    AS patient_first_name,
    u.last_name     AS patient_last_name,
    u.email         AS patient_email,
    p.id            AS provider_id,
    p.name          AS provider_name,
    p.type          AS provider_type
FROM appointments a
JOIN users     u ON a.patient_id  = u.id
JOIN providers p ON a.provider_id = p.id
WHERE a.appointment_date > CURRENT_TIMESTAMP
  AND a.status = 'scheduled'
ORDER BY a.appointment_date;


-- ---------------------------------------------------------------------------
-- nurse_caseload  — live patient count and pending tasks per nurse
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW nurse_caseload AS
SELECT
    n.nurse_id,
    n.user_id,
    n.registration_number,
    n.specialization,
    n.availability_status,
    n.employment_type,
    COUNT(DISTINCT npa.patient_id)  FILTER (WHERE npa.is_active = TRUE)                        AS active_patients,
    COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status IN ('PENDING','IN_PROGRESS'))       AS pending_tasks,
    COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status = 'COMPLETED'
                                              AND nt.completed_at >= CURRENT_DATE)              AS tasks_completed_today,
    COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status IN ('PENDING','OVERDUE')
                                              AND nt.due_at < NOW())                            AS overdue_tasks,
    COUNT(DISTINCT ns.shift_id)     FILTER (WHERE ns.shift_date = CURRENT_DATE)                 AS shifts_today
FROM nurses n
LEFT JOIN nurse_patient_assignments npa ON n.nurse_id = npa.nurse_id
LEFT JOIN nurse_tasks               nt  ON n.nurse_id = nt.nurse_id
LEFT JOIN nurse_shifts              ns  ON n.nurse_id = ns.nurse_id
GROUP BY n.nurse_id, n.user_id, n.registration_number,
         n.specialization, n.availability_status, n.employment_type;


-- ---------------------------------------------------------------------------
-- nurse_daily_activity  — per-nurse activity snapshot for today
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW nurse_daily_activity AS
SELECT
    n.nurse_id,
    n.registration_number,
    CURRENT_DATE                                                                                    AS activity_date,
    COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.scheduled_at::date = CURRENT_DATE)               AS tasks_scheduled_today,
    COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.status = 'COMPLETED'
                                         AND nt.completed_at::date = CURRENT_DATE)                AS tasks_completed_today,
    COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.status IN ('PENDING','OVERDUE')
                                         AND nt.due_at < NOW())                                   AS overdue_tasks,
    COUNT(DISTINCT npa.patient_id) FILTER (WHERE npa.is_active = TRUE)                            AS active_patient_assignments,
    COUNT(DISTINCT nc.communication_id) FILTER (WHERE nc.communicated_at::date = CURRENT_DATE)    AS communications_today,
    MIN(ns.start_time) FILTER (WHERE ns.shift_date = CURRENT_DATE)                                AS shift_start,
    MAX(ns.end_time)   FILTER (WHERE ns.shift_date = CURRENT_DATE)                                AS shift_end,
    (ARRAY_AGG(ns.status ORDER BY ns.start_time)
       FILTER (WHERE ns.shift_date = CURRENT_DATE))[1]                                            AS shift_status
FROM nurses n
LEFT JOIN nurse_tasks                  nt  ON n.nurse_id = nt.nurse_id
LEFT JOIN nurse_patient_assignments    npa ON n.nurse_id = npa.nurse_id
LEFT JOIN nurse_patient_communication  nc  ON n.nurse_id = nc.nurse_id
LEFT JOIN nurse_shifts                 ns  ON n.nurse_id = ns.nurse_id
GROUP BY n.nurse_id, n.registration_number;


-- =============================================================================
-- SECTION 13 — SEED DATA
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 16 System Departments
-- ---------------------------------------------------------------------------
INSERT INTO departments (name, description, phone) VALUES
  ('Cardiology',       'Heart and vascular care',                 '111-200-0001'),
  ('Orthopedics',      'Bone, joint, and spine care',             '111-200-0002'),
  ('Pediatrics',       'Child health services',                   '111-200-0003'),
  ('OB/GYN',           'Obstetrics and gynecology',               '111-200-0004'),
  ('Oncology',         'Cancer diagnosis and treatment',          '111-200-0005'),
  ('Radiology',        'Imaging and diagnostics',                 '111-200-0006'),
  ('Pathology',        'Laboratory diagnostics',                  '111-200-0007'),
  ('Emergency',        'Emergency and trauma care',               '111-200-0008'),
  ('Neurology',        'Brain and nervous system',                '111-200-0009'),
  ('Dermatology',      'Skin and hair care',                      '111-200-0010'),
  ('ENT',              'Ear, nose, and throat care',              '111-200-0011'),
  ('Urology',          'Urinary tract and male health',           '111-200-0012'),
  ('Gastroenterology', 'Digestive health',                        '111-200-0013'),
  ('Nephrology',       'Kidney care',                             '111-200-0014'),
  ('Endocrinology',    'Hormone and metabolism',                  '111-200-0015'),
  ('Pulmonology',      'Lung and respiratory care',               '111-200-0016')
ON CONFLICT (name) DO NOTHING;


-- ---------------------------------------------------------------------------
-- 8 Virtual Care Templates
-- ---------------------------------------------------------------------------
INSERT INTO virtual_care_templates (name, description, care_type, color, icon) VALUES
  ('Virtual Diabetes Care',    'Continuous glucose monitoring, diet counseling and endocrinology follow-ups',    'diabetes',     '#F57C00', 'Science'),
  ('Virtual Cardio Care',      'Cardiac monitoring, hypertension management and lifestyle coaching',              'cardio',       '#C62828', 'Favorite'),
  ('Virtual Mental Health',    'Counseling, therapy sessions and psychiatric follow-ups',                        'mental_health','#6A1B9A', 'Psychology'),
  ('Virtual Maternal Care',    'Prenatal and postnatal care, lactation support and gynaecology consultations',   'maternal',     '#AD1457', 'ChildCare'),
  ('Virtual Oncology Care',    'Cancer care coordination, treatment tracking and palliative support',            'oncology',     '#37474F', 'LocalHospital'),
  ('Virtual Respiratory Care', 'COPD, asthma management and pulmonology consultations',                         'respiratory',  '#01579B', 'Air'),
  ('Virtual Ortho Care',       'Physiotherapy, post-surgical rehabilitation and orthopaedic consultations',     'ortho',        '#2E7D32', 'AccessibilityNew'),
  ('Virtual Paediatric Care',  'Child health monitoring, immunisation tracking and paediatric consultations',   'paediatric',   '#00838F', 'ChildFriendly')
ON CONFLICT (name) DO NOTHING;


-- ---------------------------------------------------------------------------
-- 5 Sample Providers
-- ---------------------------------------------------------------------------
INSERT INTO providers (name, type, email, phone, city, state, specialization, is_verified, rating) VALUES
  ('City General Hospital',  'hospital',  'contact@cityhospital.com',    '555-0100', 'New York',     'NY', 'General Medicine',      TRUE, 4.5),
  ('Dr. Sarah Johnson',      'doctor',    'dr.johnson@health.com',       '555-0101', 'New York',     'NY', 'Cardiology',            TRUE, 4.8),
  ('HealthLab Diagnostics',  'lab',       'info@healthlab.com',          '555-0102', 'New York',     'NY', 'Blood Tests, X-Ray',    TRUE, 4.3),
  ('Community Pharmacy',     'pharmacy',  'info@communitypharm.com',     '555-0103', 'New York',     'NY', 'Prescription, OTC',     TRUE, 4.6),
  ('Wellness Clinic',        'clinic',    'contact@wellnessclinic.com',  '555-0104', 'Los Angeles',  'CA', 'Primary Care',          TRUE, 4.4)
ON CONFLICT DO NOTHING;


-- =============================================================================
-- SECTION 14 — LAB BROADCAST & DEMO REQUESTS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- lab_requests
-- Uber-style "broadcast" table: a doctor posts a lab test request and the
-- first lab to claim it wins (first-come-first-served, atomic accept).
-- Real-time notifications are pushed via GCP Pub/Sub → SSE (lab-events topic,
-- per-instance subscriptions in medical-records-service).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab_requests (
    id               SERIAL        PRIMARY KEY,
    patient_id       INTEGER       NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    doctor_id        INTEGER                REFERENCES providers(id) ON DELETE SET NULL,
    appointment_id   INTEGER                REFERENCES appointments(id) ON DELETE SET NULL,
    medical_record_id INTEGER               REFERENCES medical_records(id) ON DELETE SET NULL,
    test_name        VARCHAR(255)  NOT NULL,
    visit_date       DATE,
    notes            TEXT,
    status           VARCHAR(30)   NOT NULL DEFAULT 'pending',
    -- pending | accepted | cancelled
    accepted_lab_id  INTEGER                REFERENCES providers(id) ON DELETE SET NULL,
    accepted_at      TIMESTAMP,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lab_requests_status      ON lab_requests(status);
CREATE INDEX IF NOT EXISTS idx_lab_requests_patient     ON lab_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_requests_doctor      ON lab_requests(doctor_id);
CREATE INDEX IF NOT EXISTS idx_lab_requests_accepted    ON lab_requests(accepted_lab_id);

CREATE TRIGGER update_lab_requests_updated_at
    BEFORE UPDATE ON lab_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ---------------------------------------------------------------------------
-- demo_requests
-- "Request a Demo" leads captured from the public landing page.
-- Managed by GeoAdmin users; status lifecycle: new → reviewed → contacted → closed.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS demo_requests (
    id           SERIAL        PRIMARY KEY,
    full_name    VARCHAR(200)  NOT NULL,
    email        VARCHAR(255)  NOT NULL,
    phone        VARCHAR(20),
    organization VARCHAR(200),
    role         VARCHAR(100),
    message      TEXT,
    status       VARCHAR(30)   NOT NULL DEFAULT 'new',
    -- new | reviewed | contacted | closed
    admin_notes  TEXT,
    created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_demo_requests_email  ON demo_requests(email);
CREATE INDEX IF NOT EXISTS idx_demo_requests_status ON demo_requests(status);

CREATE TRIGGER update_demo_requests_updated_at
    BEFORE UPDATE ON demo_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- DONE
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=============================================================';
    RAISE NOTICE 'GEOMEDICO Healthcare Platform — DDL applied successfully';
    RAISE NOTICE '';
    RAISE NOTICE 'Tables created (39 total):';
    RAISE NOTICE '  Core        : users, providers, departments, hospital_departments,';
    RAISE NOTICE '                department_users, department_role_policy_assignments';
    RAISE NOTICE '  Profiles    : patients, nurses';
    RAISE NOTICE '  Clinical    : appointments, medical_records, vitals, prescriptions, labs';
    RAISE NOTICE '  Consent     : consents';
    RAISE NOTICE '  Billing     : subscriptions, transactions';
    RAISE NOTICE '  Analytics   : analytics_events, fhir_resources';
    RAISE NOTICE '  Virtual Care: virtual_homes, virtual_care_templates, virtual_care_centers,';
    RAISE NOTICE '                virtual_care_members, virtual_care_enrollments,';
    RAISE NOTICE '                home_registrations, referrals';
    RAISE NOTICE '  Bed Mgmt    : department_beds, patient_admissions';
    RAISE NOTICE '  Nurse Mgmt  : nurse_patient_assignments, nurse_tasks, nurse_shifts,';
    RAISE NOTICE '                nurse_leave_requests, nurse_skills, nurse_training,';
    RAISE NOTICE '                nurse_performance, nurse_patient_communication, nurse_notes';
    RAISE NOTICE '  Lab/Demo    : lab_requests, demo_requests';
    RAISE NOTICE '';
    RAISE NOTICE 'Views (4): active_subscriptions, upcoming_appointments,';
    RAISE NOTICE '           nurse_caseload, nurse_daily_activity';
    RAISE NOTICE '=============================================================';
END $$;
