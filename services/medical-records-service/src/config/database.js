const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => console.warn('[DB Pool] Idle client error (recoverable):', err.message));

const RETRYABLE_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', '57P03', '08006', '08001', '08P01']);

const connectWithRetry = async (retries = 10, delayMs = 2000) => {
  for (let i = 1; i <= retries; i++) {
    try {
      return await pool.connect();
    } catch (err) {
      const code = String(err.code || '');
      if (!RETRYABLE_CODES.has(code) || i === retries) throw err;
      console.warn(`[DB] Connect attempt ${i}/${retries} failed (${code}) — retrying in ${delayMs}ms…`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
};

const initDatabase = async () => {
  const client = await connectWithRetry();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS medical_records (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_id INTEGER,
        record_type VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        diagnosis TEXT,
        medications JSONB,
        lab_results JSONB,
        file_url TEXT,
        file_type VARCHAR(50),
        visit_date DATE,
        is_sensitive BOOLEAN DEFAULT false,
        ai_suggested TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE medical_records
        ADD COLUMN IF NOT EXISTS ai_suggested TEXT;

      ALTER TABLE medical_records
        ADD COLUMN IF NOT EXISTS appointment_id INTEGER;

      ALTER TABLE medical_records
        ADD COLUMN IF NOT EXISTS voice_transcript TEXT;

      ALTER TABLE medical_records
        ADD COLUMN IF NOT EXISTS provider_id INTEGER;

      ALTER TABLE medical_records
        ADD COLUMN IF NOT EXISTS symptom_category VARCHAR(100);

      CREATE INDEX IF NOT EXISTS idx_records_patient ON medical_records(patient_id);
      CREATE INDEX IF NOT EXISTS idx_records_provider ON medical_records(doctor_id);
      CREATE INDEX IF NOT EXISTS idx_records_type ON medical_records(record_type);
      CREATE INDEX IF NOT EXISTS idx_records_visit_date ON medical_records(visit_date);
      CREATE INDEX IF NOT EXISTS idx_records_appointment_id ON medical_records(appointment_id);

      CREATE TABLE IF NOT EXISTS prescriptions (
        id SERIAL PRIMARY KEY,
        medical_record_id INTEGER REFERENCES medical_records(id) ON DELETE CASCADE,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_id INTEGER,
        visit_date DATE,
        prescription_text TEXT,
        ai_suggested TEXT,
        ai_symptoms TEXT,
        ai_history TEXT,
        ai_meds TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE prescriptions
        ADD COLUMN IF NOT EXISTS appointment_id INTEGER;

      DROP INDEX IF EXISTS idx_prescriptions_patient_provider_visit;
      -- Full unique index on appointment_id (NULLs allowed) so ON CONFLICT works
      CREATE UNIQUE INDEX IF NOT EXISTS idx_prescriptions_appointment
        ON prescriptions(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_provider_visit_appt
        ON prescriptions(patient_id, doctor_id, visit_date, appointment_id);
      CREATE INDEX IF NOT EXISTS idx_prescriptions_medical_record_id ON prescriptions(medical_record_id);

      CREATE TABLE IF NOT EXISTS labs (
        id SERIAL PRIMARY KEY,
        medical_record_id INTEGER REFERENCES medical_records(id) ON DELETE CASCADE,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_id INTEGER,
        visit_date DATE,
        name VARCHAR(255) NOT NULL,
        result TEXT,
        units VARCHAR(50),
        normal_range VARCHAR(100),
        status VARCHAR(50) DEFAULT 'ordered',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE labs
        ADD COLUMN IF NOT EXISTS appointment_id INTEGER;

      CREATE INDEX IF NOT EXISTS idx_labs_medical_record_id ON labs(medical_record_id);
      CREATE INDEX IF NOT EXISTS idx_labs_appointment_id ON labs(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_labs_patient_id ON labs(patient_id);
      CREATE INDEX IF NOT EXISTS idx_labs_provider_id ON labs(doctor_id);

      CREATE TABLE IF NOT EXISTS vitals (
        id SERIAL PRIMARY KEY,
        medical_record_id INTEGER REFERENCES medical_records(id) ON DELETE CASCADE,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        appointment_id INTEGER,
        visit_date DATE,
        bp VARCHAR(50),
        hr VARCHAR(50),
        spo2 VARCHAR(50),
        temp VARCHAR(50),
        weight VARCHAR(50),
        height VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE vitals
        ADD COLUMN IF NOT EXISTS appointment_id INTEGER;

      ALTER TABLE vitals
        ADD COLUMN IF NOT EXISTS glucose VARCHAR(50);

      CREATE INDEX IF NOT EXISTS idx_vitals_medical_record_id ON vitals(medical_record_id);
      CREATE INDEX IF NOT EXISTS idx_vitals_appointment_id ON vitals(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_vitals_patient_id ON vitals(patient_id);
      CREATE INDEX IF NOT EXISTS idx_vitals_provider_id ON vitals(doctor_id);

      CREATE TABLE IF NOT EXISTS lab_requests (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER,
        appointment_id INTEGER,
        medical_record_id INTEGER,
        test_name VARCHAR(255) NOT NULL,
        visit_date DATE,
        notes TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        accepted_lab_id INTEGER,
        accepted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_lab_requests_status ON lab_requests(status);
      CREATE INDEX IF NOT EXISTS idx_lab_requests_patient ON lab_requests(patient_id);
      CREATE INDEX IF NOT EXISTS idx_lab_requests_appointment ON lab_requests(appointment_id);

      CREATE TABLE IF NOT EXISTS lab_consent_requests (
        id SERIAL PRIMARY KEY,
        appointment_id INTEGER,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        lab_ids INTEGER[],
        status VARCHAR(30) DEFAULT 'pending',
        selected_lab_provider_id INTEGER,
        consent_given_at TIMESTAMP,
        discount_applied NUMERIC(5,2),
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_lcr_patient ON lab_consent_requests(patient_id);
      CREATE INDEX IF NOT EXISTS idx_lcr_status ON lab_consent_requests(status);
      CREATE INDEX IF NOT EXISTS idx_lcr_appointment ON lab_consent_requests(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_lcr_doctor ON lab_consent_requests(doctor_id);

      ALTER TABLE lab_consent_requests ADD COLUMN IF NOT EXISTS report_url TEXT;

      CREATE TABLE IF NOT EXISTS lab_ratings (
        id SERIAL PRIMARY KEY,
        lab_provider_id INTEGER NOT NULL,
        patient_id INTEGER NOT NULL,
        lab_consent_request_id INTEGER REFERENCES lab_consent_requests(id),
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(patient_id, lab_consent_request_id)
      );

      CREATE INDEX IF NOT EXISTS idx_lr_lab_provider ON lab_ratings(lab_provider_id);
      CREATE INDEX IF NOT EXISTS idx_lr_patient ON lab_ratings(patient_id);

      -- ═══════════════════════════════════════════════════════════
      -- LAB MODULE v2 — additive extensions (non-breaking)
      -- ═══════════════════════════════════════════════════════════

      -- Test master catalogue
      CREATE TABLE IF NOT EXISTS lab_test_master (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        category VARCHAR(100),
        requires_prescription BOOLEAN NOT NULL DEFAULT TRUE,
        default_unit VARCHAR(50),
        default_range_low NUMERIC(12,4),
        default_range_high NUMERIC(12,4),
        default_ref_text VARCHAR(200),
        turnaround_hours INTEGER DEFAULT 24,
        description TEXT,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_ltm_category ON lab_test_master(category);
      CREATE INDEX IF NOT EXISTS idx_ltm_active ON lab_test_master(is_active);

      -- Combo packages per lab
      CREATE TABLE IF NOT EXISTS lab_combo_packages (
        id SERIAL PRIMARY KEY,
        lab_provider_id INTEGER REFERENCES providers(id),
        name VARCHAR(200) NOT NULL,
        description TEXT,
        price NUMERIC(10,2),
        badge_text VARCHAR(100),
        is_featured BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_lcp_lab ON lab_combo_packages(lab_provider_id);

      -- Package → tests mapping
      CREATE TABLE IF NOT EXISTS lab_combo_package_tests (
        package_id INTEGER NOT NULL REFERENCES lab_combo_packages(id) ON DELETE CASCADE,
        test_master_id INTEGER NOT NULL REFERENCES lab_test_master(id),
        sort_order INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (package_id, test_master_id)
      );

      -- Lab orders — groups individual tests (labs rows) per appointment into one order
      CREATE TABLE IF NOT EXISTS lab_orders (
        id SERIAL PRIMARY KEY,
        order_code VARCHAR(30) UNIQUE NOT NULL,
        appointment_id INTEGER,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER,
        lab_provider_id INTEGER REFERENCES providers(id),
        consent_request_id INTEGER,
        order_type VARCHAR(20) NOT NULL DEFAULT 'consent',
        status VARCHAR(20) NOT NULL DEFAULT 'new',
        report_url TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_lab_orders_appt ON lab_orders(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_lab_orders_patient ON lab_orders(patient_id);
      CREATE INDEX IF NOT EXISTS idx_lab_orders_lab ON lab_orders(lab_provider_id);
      CREATE INDEX IF NOT EXISTS idx_lab_orders_status ON lab_orders(status);
      CREATE INDEX IF NOT EXISTS idx_lab_orders_consent ON lab_orders(consent_request_id);

      -- Extend labs table with order reference + richer result fields
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS lab_order_id INTEGER REFERENCES lab_orders(id);
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal';
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS interpretation VARCHAR(30);
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS result_value NUMERIC(14,4);
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS range_low NUMERIC(12,4);
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS range_high NUMERIC(12,4);
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS collected_at TIMESTAMP;
      ALTER TABLE labs ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP;
      CREATE INDEX IF NOT EXISTS idx_labs_order_id ON labs(lab_order_id);
      CREATE INDEX IF NOT EXISTS idx_labs_priority ON labs(priority);
      CREATE INDEX IF NOT EXISTS idx_labs_interpretation ON labs(interpretation);

      -- Audit trail for lab order lifecycle
      CREATE TABLE IF NOT EXISTS lab_order_audit (
        id SERIAL PRIMARY KEY,
        lab_order_id INTEGER REFERENCES lab_orders(id),
        lab_id INTEGER REFERENCES labs(id),
        actor_user_id INTEGER,
        actor_label VARCHAR(200),
        actor_role VARCHAR(50),
        trigger_type VARCHAR(30) DEFAULT 'manual',
        from_status VARCHAR(30),
        to_status VARCHAR(30),
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_lab_audit_order ON lab_order_audit(lab_order_id);
      CREATE INDEX IF NOT EXISTS idx_lab_audit_created ON lab_order_audit(created_at DESC);

      -- Seed common test master if table is empty
      INSERT INTO lab_test_master
        (name, code, category, requires_prescription, default_unit, default_range_low, default_range_high, default_ref_text, turnaround_hours)
      SELECT v.name, v.code, v.category, v.requires_prescription, v.default_unit, v.lo, v.hi, v.ref, v.tat
      FROM (VALUES
        ('Complete Blood Count','CBC','Haematology',false,'cells/μL',4000,11000,'4000–11000 cells/μL',4),
        ('Haemoglobin','HGB','Haematology',false,'g/dL',12,17,'12–17 g/dL',4),
        ('Platelet Count','PLT','Haematology',false,'×10³/μL',150,400,'150–400 ×10³/μL',4),
        ('Fasting Blood Glucose','FBG','Biochemistry',false,'mg/dL',70,99,'70–99 mg/dL',2),
        ('HbA1c','HBA1C','Biochemistry',false,'%',NULL,5.7,'<5.7% normal',6),
        ('Total Cholesterol','CHOL','Biochemistry',false,'mg/dL',NULL,200,'<200 mg/dL',8),
        ('LDL Cholesterol','LDL','Biochemistry',false,'mg/dL',NULL,100,'<100 mg/dL',8),
        ('HDL Cholesterol','HDL','Biochemistry',false,'mg/dL',40,NULL,'>40 mg/dL',8),
        ('Serum Creatinine','CREAT','Biochemistry',false,'mg/dL',0.6,1.2,'0.6–1.2 mg/dL',6),
        ('BUN','BUN','Biochemistry',false,'mg/dL',7,20,'7–20 mg/dL',6),
        ('SGPT / ALT','ALT','Biochemistry',false,'U/L',NULL,40,'<40 U/L',6),
        ('SGOT / AST','AST','Biochemistry',false,'U/L',NULL,40,'<40 U/L',6),
        ('Serum Uric Acid','URIC','Biochemistry',false,'mg/dL',2.4,6.0,'2.4–6.0 mg/dL',6),
        ('TSH','TSH','Hormones/Thyroid',true,'mIU/L',0.4,4.0,'0.4–4.0 mIU/L',12),
        ('T3','T3','Hormones/Thyroid',true,'ng/dL',80,200,'80–200 ng/dL',12),
        ('T4','T4','Hormones/Thyroid',true,'mcg/dL',5.0,12.0,'5.0–12.0 mcg/dL',12),
        ('Vitamin D','VITD','Biochemistry',false,'ng/mL',30,100,'30–100 ng/mL',12),
        ('Vitamin B12','B12','Biochemistry',false,'pg/mL',200,900,'200–900 pg/mL',12),
        ('CRP','CRP','Biochemistry',false,'mg/L',NULL,5,'<5 mg/L',4),
        ('Urinalysis','UA','Urinalysis',false,NULL,NULL,NULL,'See report',2),
        ('Urine Culture','UC','Microbiology',true,NULL,NULL,NULL,'No growth / Organism',48),
        ('Malaria RDT','MAL','Microbiology',false,NULL,NULL,NULL,'Positive / Negative',1),
        ('Dengue NS1','DENG','Microbiology',false,NULL,NULL,NULL,'Positive / Negative',4),
        ('HIV Test','HIV','Serology',false,NULL,NULL,NULL,'Positive / Negative',4),
        ('Hepatitis B Surface Antigen','HBSAG','Serology',false,NULL,NULL,NULL,'Positive / Negative',4),
        ('Chest X-Ray','CXR','Radiology',true,NULL,NULL,NULL,'Normal / Abnormal',4),
        ('ECG','ECG','Cardiology',false,NULL,NULL,NULL,'Normal sinus rhythm / Abnormal',1),
        ('Blood Culture','BC','Microbiology',true,NULL,NULL,NULL,'No growth / Organism',72),
        ('Lipid Panel','LIP','Biochemistry',false,'mg/dL',NULL,NULL,'See individual values',8),
        ('Liver Function Test','LFT','Biochemistry',false,NULL,NULL,NULL,'See individual values',6)
      ) AS v(name,code,category,requires_prescription,default_unit,lo,hi,ref,tat)
      WHERE NOT EXISTS (SELECT 1 FROM lab_test_master WHERE code = v.code);
    `);
    console.log('Medical Records Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
