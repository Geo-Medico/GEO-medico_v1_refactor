-- Migration: Add departments, hospital_departments, department_users tables
-- Run: psql -U postgres -d healthcaredb -f migrate-departments.sql

ALTER TABLE providers ADD COLUMN IF NOT EXISTS license_number VARCHAR(100);
ALTER TABLE providers ADD COLUMN IF NOT EXISTS experience_years INTEGER;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10,2);
ALTER TABLE providers ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(50) DEFAULT 'basic';
ALTER TABLE providers ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS hospital_id INTEGER;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS department_id INTEGER;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    phone VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_departments_name ON departments(name);

CREATE TABLE IF NOT EXISTS hospital_departments (
    id SERIAL PRIMARY KEY,
    hospital_provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (hospital_provider_id, department_id)
);
CREATE INDEX IF NOT EXISTS idx_hospital_departments_hospital ON hospital_departments(hospital_provider_id);
CREATE INDEX IF NOT EXISTS idx_hospital_departments_dept ON hospital_departments(department_id);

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

INSERT INTO departments (name, description, phone) VALUES
  ('Cardiology','Heart and vascular care','111-200-0001'),
  ('Orthopedics','Bone, joint, and spine care','111-200-0002'),
  ('Pediatrics','Child health services','111-200-0003'),
  ('OB/GYN','Obstetrics and gynecology','111-200-0004'),
  ('Oncology','Cancer diagnosis and treatment','111-200-0005'),
  ('Radiology','Imaging and diagnostics','111-200-0006'),
  ('Pathology','Laboratory diagnostics','111-200-0007'),
  ('Emergency','Emergency and trauma care','111-200-0008'),
  ('Neurology','Brain and nervous system','111-200-0009'),
  ('Dermatology','Skin and hair care','111-200-0010'),
  ('ENT','Ear, nose, and throat care','111-200-0011'),
  ('Urology','Urinary tract and male health','111-200-0012'),
  ('Gastroenterology','Digestive health','111-200-0013'),
  ('Nephrology','Kidney care','111-200-0014'),
  ('Endocrinology','Hormone and metabolism','111-200-0015'),
  ('Pulmonology','Lung and respiratory care','111-200-0016')
ON CONFLICT (name) DO NOTHING;

SELECT 'departments: ' || COUNT(*) FROM departments;
SELECT 'department_users table: OK' FROM information_schema.tables WHERE table_name='department_users';
