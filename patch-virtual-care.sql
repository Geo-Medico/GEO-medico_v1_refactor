-- ============================================================
-- Virtual Care System Migration
-- Run after init-db.sql to add virtual care functionality
-- Safe to re-run: all CREATE TABLE / ADD COLUMN use IF NOT EXISTS
-- ============================================================

-- Virtual Homes (organisations that manage home+virtual care)
CREATE TABLE IF NOT EXISTS virtual_homes (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    phone VARCHAR(20),
    email VARCHAR(150),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_virtual_homes_admin ON virtual_homes(admin_id);

-- Virtual Care Templates (reusable care type definitions)
CREATE TABLE IF NOT EXISTS virtual_care_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL UNIQUE,
    description TEXT,
    care_type VARCHAR(100) NOT NULL,   -- diabetes | cardio | mental_health | maternal | ...
    color VARCHAR(20) DEFAULT '#00796B',
    icon VARCHAR(50) DEFAULT 'LocalHospital',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Virtual Care Centers (deployed instances of a template within a virtual home)
CREATE TABLE IF NOT EXISTS virtual_care_centers (
    id SERIAL PRIMARY KEY,
    template_id INTEGER REFERENCES virtual_care_templates(id) ON DELETE SET NULL,
    virtual_home_id INTEGER REFERENCES virtual_homes(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vcc_home     ON virtual_care_centers(virtual_home_id);
CREATE INDEX IF NOT EXISTS idx_vcc_template ON virtual_care_centers(template_id);

-- Members (doctors, nurses, labs, pharmacies) of a virtual care center
CREATE TABLE IF NOT EXISTS virtual_care_members (
    id SERIAL PRIMARY KEY,
    virtual_care_id INTEGER REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
    provider_id INTEGER REFERENCES providers(id) ON DELETE CASCADE,
    member_role VARCHAR(50) DEFAULT 'member',  -- lead_doctor | member | support
    is_active BOOLEAN DEFAULT TRUE,
    joined_at TIMESTAMP DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vcm_unique
    ON virtual_care_members(virtual_care_id, provider_id) WHERE is_active = TRUE;

-- Patient enrollments in virtual care centers
CREATE TABLE IF NOT EXISTS virtual_care_enrollments (
    id SERIAL PRIMARY KEY,
    virtual_care_id INTEGER REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
    patient_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP DEFAULT NOW(),
    enrolled_by INTEGER REFERENCES users(id),
    status VARCHAR(30) DEFAULT 'active',  -- active | paused | discharged
    notes TEXT,
    UNIQUE(virtual_care_id, patient_id)
);
CREATE INDEX IF NOT EXISTS idx_vce_patient ON virtual_care_enrollments(patient_id);

-- Home registrations (patient home address + disease profile)
CREATE TABLE IF NOT EXISTS home_registrations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    address TEXT NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    pin_code VARCHAR(10),
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    primary_conditions TEXT[],
    care_preferences TEXT[],
    assigned_virtual_home_id INTEGER REFERENCES virtual_homes(id),
    assigned_virtual_care_id INTEGER REFERENCES virtual_care_centers(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Referrals (doctor → provider or virtual care center)
CREATE TABLE IF NOT EXISTS referrals (
    id SERIAL PRIMARY KEY,
    from_provider_id INTEGER REFERENCES providers(id),
    to_provider_id INTEGER REFERENCES providers(id),
    to_virtual_care_id INTEGER REFERENCES virtual_care_centers(id),
    patient_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    appointment_id INTEGER REFERENCES appointments(id),
    referral_reason TEXT,
    clinical_notes TEXT,
    priority VARCHAR(20) DEFAULT 'routine',  -- routine | urgent | emergency
    status VARCHAR(30) DEFAULT 'pending',    -- pending | accepted | rejected | completed
    referred_at TIMESTAMP DEFAULT NOW(),
    responded_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_referrals_patient ON referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status  ON referrals(status);

-- Extend existing tables with virtual care context
ALTER TABLE appointments  ADD COLUMN IF NOT EXISTS virtual_care_id INTEGER REFERENCES virtual_care_centers(id);
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS virtual_care_id INTEGER REFERENCES virtual_care_centers(id);
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS care_context VARCHAR(50) DEFAULT 'clinic';
-- care_context values: clinic | hospital | virtual_care | home

-- Seed default care templates
INSERT INTO virtual_care_templates (name, description, care_type, color, icon)
VALUES
  ('Virtual Diabetes Care',    'Continuous glucose monitoring, diet counseling and endocrinology follow-ups',     'diabetes',     '#F57C00', 'Science'),
  ('Virtual Cardio Care',      'Cardiac monitoring, hypertension management and lifestyle coaching',               'cardio',       '#C62828', 'Favorite'),
  ('Virtual Mental Health',    'Counseling, therapy sessions and psychiatric follow-ups',                         'mental_health','#6A1B9A', 'Psychology'),
  ('Virtual Maternal Care',    'Prenatal and postnatal care, lactation support and gynaecology consultations',    'maternal',     '#AD1457', 'ChildCare'),
  ('Virtual Oncology Care',    'Cancer care coordination, treatment tracking and palliative support',             'oncology',     '#37474F', 'LocalHospital'),
  ('Virtual Respiratory Care', 'COPD, asthma management and pulmonology consultations',                          'respiratory',  '#01579B', 'Air'),
  ('Virtual Ortho Care',       'Physiotherapy, post-surgical rehabilitation and orthopaedic consultations',      'ortho',        '#2E7D32', 'AccessibilityNew'),
  ('Virtual Paediatric Care',  'Child health monitoring, immunisation tracking and paediatric consultations',    'paediatric',   '#00838F', 'ChildFriendly')
ON CONFLICT (name) DO NOTHING;
