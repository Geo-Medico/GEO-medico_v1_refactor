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
    `);
    console.log('Medical Records Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
