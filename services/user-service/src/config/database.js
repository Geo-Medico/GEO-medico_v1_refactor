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
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'patient',
        phone VARCHAR(20),
        date_of_birth DATE,
        address TEXT,
        is_active BOOLEAN DEFAULT true,
        email_verified BOOLEAN DEFAULT false,
        user_id UUID DEFAULT uuid_generate_v4(),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    `);

    await client.query(`
      UPDATE users SET user_id = uuid_generate_v4() WHERE user_id IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_user_id ON users(user_id);

      CREATE TABLE IF NOT EXISTS patients (
        patient_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(user_id),
        abha_number VARCHAR(17),
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        date_of_birth DATE,
        gender VARCHAR(10),
        blood_group VARCHAR(5),
        phone_number VARCHAR(15),
        email VARCHAR(255),
        baseline_height_cm DECIMAL(5,2),
        baseline_weight_kg DECIMAL(5,2),
        chronic_conditions JSONB,
        permanent_medications JSONB,
        known_allergies JSONB,
        emergency_contact JSONB,
        driving_licence VARCHAR(20),
        aadhar_last4 VARCHAR(20),
        abdm_id VARCHAR(32),
        abha_address VARCHAR(100),
        abha_verified BOOLEAN DEFAULT false,
        abha_linked_at TIMESTAMPTZ,
        abha_txn_id VARCHAR(100),
        is_walkin BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_user_id ON patients(user_id);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_driving_licence ON patients(driving_licence) WHERE driving_licence IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_abdm_id         ON patients(abdm_id)          WHERE abdm_id         IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_patients_abha_address ON patients(abha_address) WHERE abha_address IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone           ON patients(phone_number)     WHERE phone_number   IS NOT NULL;
      INSERT INTO patients (
        patient_id,
        user_id,
        first_name,
        last_name,
        date_of_birth,
        phone_number,
        email,
        created_at,
        updated_at
      )
      SELECT
        uuid_generate_v4(),
        u.user_id,
        u.first_name,
        u.last_name,
        u.date_of_birth,
        u.phone,
        u.email,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      FROM users u
      WHERE u.role = 'patient'
        AND u.user_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM patients p WHERE p.user_id = u.user_id
        );
    `);

    // Idempotent migrations for identity columns (existing DBs)
    await client.query(`
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS driving_licence VARCHAR(20);
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS aadhar_last4   VARCHAR(20);
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abdm_id        VARCHAR(32);
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS is_walkin      BOOLEAN DEFAULT false;
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_address   VARCHAR(100);
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_verified  BOOLEAN DEFAULT false;
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_linked_at TIMESTAMPTZ;
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_txn_id    VARCHAR(100);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_driving_licence ON patients(driving_licence) WHERE driving_licence IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_abdm_id         ON patients(abdm_id)          WHERE abdm_id        IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone           ON patients(phone_number)     WHERE phone_number IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_patients_abha_address           ON patients(abha_address)     WHERE abha_address   IS NOT NULL;
    `);

    // Widen abha_number to fit formatted ABHA numbers like 91-7561-4088-8857 (17 chars)
    await client.query(`
      ALTER TABLE patients ALTER COLUMN abha_number TYPE VARCHAR(17);
    `).catch(() => {});

    // Widen abha_number to fit formatted ABHA numbers like 91-7561-4088-8857 (17 chars)
    await client.query(`
      ALTER TABLE patients ALTER COLUMN abha_number TYPE VARCHAR(17);
    `).catch(() => {});

    // Avatar column migration (idempotent)
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT;
    `);

    // Approval workflow migration (idempotent)
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'approved';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_by     INTEGER REFERENCES users(id);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_at     TIMESTAMP;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
      CREATE INDEX IF NOT EXISTS idx_users_approval_status ON users(approval_status);
    `);

    // QR card send tracking (idempotent)
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_card_sent_count INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_card_last_sent  TIMESTAMP;
    `);

    // ABHA x-token persistence — allows re-download of ABHA card after re-login (idempotent)
    await client.query(`
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_x_token       TEXT;
      ALTER TABLE patients ADD COLUMN IF NOT EXISTS abha_x_token_expiry TIMESTAMPTZ;
    `);

    // Demo requests table (idempotent)
    await client.query(`
      CREATE TABLE IF NOT EXISTS demo_requests (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(200) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        organization VARCHAR(200),
        role VARCHAR(100),
        message TEXT,
        status VARCHAR(30) NOT NULL DEFAULT 'new',
        admin_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_demo_requests_email  ON demo_requests(email);
      CREATE INDEX IF NOT EXISTS idx_demo_requests_status ON demo_requests(status);
    `);

    // Notifications table (shared with appointment-service; idempotent)
    await client.query(`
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

    // Appointment messages (patient ↔ doctor chat)
    await client.query(`
      CREATE TABLE IF NOT EXISTS appointment_messages (
        id SERIAL PRIMARY KEY,
        appointment_id INTEGER NOT NULL,
        sender_id INTEGER NOT NULL,
        sender_role VARCHAR(20) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_appt_messages_appt ON appointment_messages(appointment_id);
    `);

    // Tracks when each user last read messages for an appointment (for unread badge)
    await client.query(`
      CREATE TABLE IF NOT EXISTS message_reads (
        appointment_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        last_read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (appointment_id, user_id)
      );
    `);

    console.log('User Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
