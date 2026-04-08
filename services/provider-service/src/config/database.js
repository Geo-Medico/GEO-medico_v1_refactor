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

// Prevent unhandled errors from idle pool clients crashing the process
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
      CREATE TABLE IF NOT EXISTS providers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL,
        specialization VARCHAR(255),
        license_number VARCHAR(100),
        experience_years INTEGER,
        consultation_fee NUMERIC(10,2),
        subscription_tier VARCHAR(50),
        bio TEXT,
        email VARCHAR(255),
        phone VARCHAR(20),
        address TEXT,
        city VARCHAR(100),
        state VARCHAR(50),
        zip_code VARCHAR(20),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        rating DECIMAL(3, 2) DEFAULT 0,
        is_verified BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        operating_hours JSONB,
        services JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_providers_type ON providers(type);
      CREATE INDEX IF NOT EXISTS idx_providers_city ON providers(city);
      CREATE INDEX IF NOT EXISTS idx_providers_specialization ON providers(specialization);
      CREATE INDEX IF NOT EXISTS idx_providers_is_active ON providers(is_active);

      ALTER TABLE providers ADD COLUMN IF NOT EXISTS hospital_id INTEGER;
      ALTER TABLE providers ADD COLUMN IF NOT EXISTS department_id INTEGER;
      CREATE INDEX IF NOT EXISTS idx_providers_hospital_id ON providers(hospital_id);
      CREATE INDEX IF NOT EXISTS idx_providers_department_id ON providers(department_id);

      ALTER TABLE providers ADD COLUMN IF NOT EXISTS experience_years INTEGER;
      ALTER TABLE providers ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC(10,2);
      ALTER TABLE providers ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(50);
      ALTER TABLE providers ADD COLUMN IF NOT EXISTS bio TEXT;

      CREATE TABLE IF NOT EXISTS department_users (
        id SERIAL PRIMARY KEY,
        department_id INTEGER NOT NULL,
        email VARCHAR(255) NOT NULL,
        password_hash TEXT NOT NULL,
        name VARCHAR(255),
        role VARCHAR(50) DEFAULT 'department_admin',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (email, department_id)
      );
      -- Migration: drop old single-column unique on email if it still exists
      DO $deptuq$ BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
          WHERE tc.constraint_type = 'UNIQUE'
            AND tc.table_name = 'department_users'
            AND kcu.column_name = 'email'
            AND NOT EXISTS (
              SELECT 1 FROM information_schema.key_column_usage kcu2
              WHERE kcu2.constraint_name = tc.constraint_name AND kcu2.column_name = 'department_id'
            )
        ) THEN
          ALTER TABLE department_users DROP CONSTRAINT IF EXISTS department_users_email_key;
        END IF;
      END $deptuq$;
      CREATE INDEX IF NOT EXISTS idx_department_users_department_id ON department_users(department_id);

      -- -------------------------------------------------------
      -- DEPARTMENT ROLE POLICY ASSIGNMENTS (per hospital+dept)
      -- -------------------------------------------------------
      -- Migration: if table exists but is missing the role column, drop it so it is
      -- recreated correctly by the CREATE TABLE below (safe — no live data ever existed).
      DO $migration$ BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'department_role_policy_assignments'
        ) AND NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name  = 'department_role_policy_assignments'
            AND column_name = 'role'
        ) THEN
          DROP TABLE department_role_policy_assignments;
        END IF;
      END $migration$;

      CREATE TABLE IF NOT EXISTS department_role_policy_assignments (
        id                  SERIAL PRIMARY KEY,
        hospital_provider_id INTEGER NOT NULL,
        department_id        INTEGER NOT NULL,
        role                 VARCHAR(50) NOT NULL,
        view_patients BOOLEAN DEFAULT false,
        edit_records  BOOLEAN DEFAULT false,
        book_appts    BOOLEAN DEFAULT false,
        prescribe     BOOLEAN DEFAULT false,
        order_tests   BOOLEAN DEFAULT false,
        view_reports  BOOLEAN DEFAULT false,
        enter_vitals  BOOLEAN DEFAULT false,
        billing       BOOLEAN DEFAULT false,
        dept_reports  BOOLEAN DEFAULT false,
        updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (hospital_provider_id, department_id, role)
      );

      CREATE INDEX IF NOT EXISTS idx_drpa_hospital_dept ON department_role_policy_assignments(hospital_provider_id, department_id);
    `);
    console.log('Provider Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
