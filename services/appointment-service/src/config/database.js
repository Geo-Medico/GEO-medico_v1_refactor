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
      CREATE TABLE IF NOT EXISTS appointments (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        provider_id INTEGER,
        appointment_date TIMESTAMP NOT NULL,
        duration_minutes INTEGER DEFAULT 30,
        status VARCHAR(50) DEFAULT 'scheduled',
        type VARCHAR(50) NOT NULL,
        reason TEXT,
        notes TEXT,
        cancellation_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_provider ON appointments(doctor_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
      CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS voice_note_transcript TEXT;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS voice_note_audio_base64 TEXT;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS voice_note_mime_type VARCHAR(64);

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS department_id INTEGER;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS hospital_id INTEGER;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS served_at TIMESTAMP;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS served_by_doctor_id INTEGER;

      ALTER TABLE appointments
        ADD COLUMN IF NOT EXISTS appointment_source VARCHAR(50) DEFAULT 'direct';

      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS proposed_time TIMESTAMP;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS proposed_note TEXT;

      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(80) NOT NULL,
        title TEXT NOT NULL,
        body TEXT,
        recipient_user_id INTEGER,
        appointment_id INTEGER,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_appt ON notifications(appointment_id);
    `);
    console.log('Appointment Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
