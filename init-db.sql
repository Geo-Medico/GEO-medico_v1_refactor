-- Healthcare Platform Database Schema
-- Run this file to initialize your PostgreSQL database
-- psql -U postgres -d healthcaredb -f init-db.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'patient',
    phone VARCHAR(20),
    date_of_birth DATE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================
-- PROVIDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS providers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    specialization TEXT,
    services TEXT,
    rating DECIMAL(3, 2) DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    operating_hours JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_providers_type ON providers(type);
CREATE INDEX idx_providers_city ON providers(city);
CREATE INDEX idx_providers_location ON providers(latitude, longitude);

-- Backfill missing provider columns for existing deployments
ALTER TABLE providers ADD COLUMN IF NOT EXISTS license_number VARCHAR(100);
ALTER TABLE providers ADD COLUMN IF NOT EXISTS experience_years INTEGER;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10, 2);
ALTER TABLE providers ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(50) DEFAULT 'basic';
ALTER TABLE providers ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS hospital_id INTEGER REFERENCES providers(id) ON DELETE SET NULL;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS department_id INTEGER;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- ============================================
-- DEPARTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    phone VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_departments_name ON departments(name);

-- ============================================
-- HOSPITAL ↔ DEPARTMENT LINK TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS hospital_departments (
    id SERIAL PRIMARY KEY,
    hospital_provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (hospital_provider_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_hospital_departments_hospital ON hospital_departments(hospital_provider_id);
CREATE INDEX IF NOT EXISTS idx_hospital_departments_dept ON hospital_departments(department_id);

-- ============================================
-- DEPARTMENT USERS (staff who log in per dept)
-- ============================================
CREATE TABLE IF NOT EXISTS department_users (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(200),
    role VARCHAR(50) DEFAULT 'department_admin',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_department_users_email ON department_users(email);
CREATE INDEX IF NOT EXISTS idx_department_users_dept ON department_users(department_id);

-- ============================================
-- APPOINTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    appointment_date TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    status VARCHAR(50) DEFAULT 'scheduled',
    reason TEXT,
    notes TEXT,
    cancellation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_provider ON appointments(provider_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_status ON appointments(status);

-- Backfill/migrate existing deployments to duration_minutes
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 30;
UPDATE appointments
SET duration_minutes = COALESCE(duration_minutes, duration, 30)
WHERE duration_minutes IS NULL;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS type VARCHAR(100);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_id VARCHAR(24);
CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_appointment_id ON appointments(appointment_id) WHERE appointment_id IS NOT NULL;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS served_at TIMESTAMP;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS served_by_provider_id INTEGER;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_source VARCHAR(50) DEFAULT 'direct';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS voice_note_transcript TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS voice_note_audio_base64 TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS voice_note_mime_type VARCHAR(64);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS department_id INTEGER;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS hospital_id INTEGER;

-- ============================================
-- MEDICAL RECORDS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS medical_records (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id INTEGER REFERENCES providers(id) ON DELETE SET NULL,
    record_type VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    diagnosis TEXT,
    prescription TEXT,
    lab_results TEXT,
    file_url TEXT,
    file_name VARCHAR(255),
    record_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_medical_records_patient ON medical_records(patient_id);
CREATE INDEX idx_medical_records_provider ON medical_records(provider_id);
CREATE INDEX idx_medical_records_date ON medical_records(record_date);
CREATE INDEX idx_medical_records_type ON medical_records(record_type);

-- Backfill missing columns for existing deployments
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL;
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS medications TEXT;
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS file_type VARCHAR(50);
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS visit_date DATE;
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS is_sensitive BOOLEAN DEFAULT FALSE;
ALTER TABLE medical_records ADD COLUMN IF NOT EXISTS ai_suggested TEXT;

-- ============================================
-- CONSENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS consents (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id INTEGER REFERENCES providers(id) ON DELETE CASCADE,
    third_party_id INTEGER REFERENCES providers(id) ON DELETE SET NULL,
    consent_type VARCHAR(100) NOT NULL,
    data_scope JSONB,
    purpose TEXT,
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    revoked_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_consents_patient ON consents(patient_id);
CREATE INDEX idx_consents_provider ON consents(provider_id);
CREATE INDEX idx_consents_active ON consents(is_active);
CREATE INDEX idx_consents_expires ON consents(expires_at);

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL,
    billing_cycle VARCHAR(50) DEFAULT 'monthly',
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(50) DEFAULT 'active',
    start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP,
    cancelled_at TIMESTAMP,
    next_billing_date TIMESTAMP,
    payment_method JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_next_billing ON subscriptions(next_billing_date);

-- ============================================
-- TRANSACTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(50) DEFAULT 'pending',
    transaction_type VARCHAR(50),
    payment_method VARCHAR(50),
    transaction_reference VARCHAR(255),
    description TEXT,
    metadata JSONB,
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_subscription ON transactions(subscription_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_reference ON transactions(transaction_reference);

-- ============================================
-- ANALYTICS EVENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS analytics_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    session_id VARCHAR(255),
    event_data JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX idx_analytics_events_user ON analytics_events(user_id);
CREATE INDEX idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX idx_analytics_events_session ON analytics_events(session_id);

-- ============================================
-- FHIR RESOURCES CACHE TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS fhir_resources (
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    resource_version TEXT,
    payload JSONB NOT NULL,
    last_changed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (resource_type, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_fhir_resources_type ON fhir_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_fhir_resources_last_changed ON fhir_resources(last_changed);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_providers_updated_at BEFORE UPDATE ON providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_records_updated_at BEFORE UPDATE ON medical_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SEED DATA (Optional)
-- ============================================

-- Insert sample providers
INSERT INTO providers (name, type, email, phone, city, state, specialization, is_verified, rating)
VALUES 
    ('City General Hospital', 'hospital', 'contact@cityhospital.com', '555-0100', 'New York', 'NY', 'General Medicine', true, 4.5),
    ('Dr. Sarah Johnson', 'doctor', 'dr.johnson@health.com', '555-0101', 'New York', 'NY', 'Cardiology', true, 4.8),
    ('HealthLab Diagnostics', 'lab', 'info@healthlab.com', '555-0102', 'New York', 'NY', 'Blood Tests, X-Ray', true, 4.3),
    ('Community Pharmacy', 'pharmacy', 'info@communitypharm.com', '555-0103', 'New York', 'NY', 'Prescription, OTC', true, 4.6),
    ('Wellness Clinic', 'clinic', 'contact@wellnessclinic.com', '555-0104', 'Los Angeles', 'CA', 'Primary Care', true, 4.4)
ON CONFLICT DO NOTHING;

-- Sample subscription plans metadata (stored in analytics for reference)
INSERT INTO analytics_events (event_type, event_data)
VALUES 
    ('subscription_plans', '{
        "basic": {"name": "Basic", "monthly": 9.99, "yearly": 99.99},
        "premium": {"name": "Premium", "monthly": 19.99, "yearly": 199.99},
        "family": {"name": "Family", "monthly": 29.99, "yearly": 299.99}
    }'::jsonb)
ON CONFLICT DO NOTHING;

-- ============================================
-- VIEWS FOR COMMON QUERIES
-- ============================================

-- Ensure prescriptions link to appointments uniquely (idempotent)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prescriptions') THEN
        ALTER TABLE prescriptions ADD COLUMN IF NOT EXISTS appointment_id INTEGER;
        -- Full unique index satisfies ON CONFLICT (appointment_id); multiple NULLs are allowed by Postgres
        CREATE UNIQUE INDEX IF NOT EXISTS idx_prescriptions_appointment ON prescriptions(appointment_id);
    END IF;
END $$;

-- Active subscriptions view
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
WHERE s.status = 'active' AND (s.end_date IS NULL OR s.end_date > CURRENT_TIMESTAMP);

-- Upcoming appointments view
CREATE OR REPLACE VIEW upcoming_appointments AS
SELECT 
    a.id,
    a.appointment_date,
    COALESCE(a.duration_minutes, a.duration) AS duration_minutes,
    a.status,
    a.reason,
    u.id as patient_id,
    u.first_name as patient_first_name,
    u.last_name as patient_last_name,
    u.email as patient_email,
    p.id as provider_id,
    p.name as provider_name,
    p.type as provider_type
FROM appointments a
JOIN users u ON a.patient_id = u.id
JOIN providers p ON a.provider_id = p.id
WHERE a.appointment_date > CURRENT_TIMESTAMP AND a.status = 'scheduled'
ORDER BY a.appointment_date;

-- ============================================
-- COMPLETION MESSAGE
-- ============================================

DO $$
BEGIN
    RAISE NOTICE '✅ Healthcare Platform Database Schema initialized successfully!';
    RAISE NOTICE '📊 Created 8 tables: users, providers, appointments, medical_records, consents, subscriptions, transactions, analytics_events';
    RAISE NOTICE '🔍 Created indexes for optimized queries';
    RAISE NOTICE '⚡ Created triggers for automatic timestamp updates';
    RAISE NOTICE '📈 Created views for common queries';
    RAISE NOTICE '🌱 Sample data inserted';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Update DATABASE_URL in .env file';
    RAISE NOTICE '2. Run: .\start-dev.ps1 -InstallDeps';
    RAISE NOTICE '3. Run: .\start-dev.ps1';
END $$;
