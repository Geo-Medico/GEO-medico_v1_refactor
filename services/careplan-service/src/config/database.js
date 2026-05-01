const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis:       30000,
});

pool.on('error', (err) =>
  console.warn('[CarePlan DB] Idle client error (recoverable):', err.message)
);

// Only create care_plan tables — the main schema (users, providers, etc.)
// is managed by user-service. All queries are idempotent (CREATE IF NOT EXISTS).
const initDatabase = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS care_plans (
        id             SERIAL PRIMARY KEY,
        name           VARCHAR(200) NOT NULL,
        tier           VARCHAR(30)  NOT NULL DEFAULT 'basic',
        care_type      VARCHAR(50)  NOT NULL,
        hospital_name  VARCHAR(200),
        description    TEXT,
        price_setup    DECIMAL(10,2) DEFAULT 0,
        price_monthly  DECIMAL(10,2) DEFAULT 0,
        duration       VARCHAR(30)  DEFAULT 'ongoing',
        country        VARCHAR(100),
        state          VARCHAR(100),
        city           VARCHAR(100),
        is_published   BOOLEAN DEFAULT false,
        created_by     INTEGER,
        created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_care_plans_published ON care_plans(is_published);
      CREATE INDEX IF NOT EXISTS idx_care_plans_type      ON care_plans(care_type);

      CREATE TABLE IF NOT EXISTS care_plan_providers (
        id              SERIAL PRIMARY KEY,
        care_plan_id    INTEGER REFERENCES care_plans(id) ON DELETE CASCADE,
        provider_ref_id INTEGER,
        provider_name   VARCHAR(200) NOT NULL,
        provider_type   VARCHAR(50)  NOT NULL,
        role            VARCHAR(50)  DEFAULT 'member',
        price           DECIMAL(10,2) DEFAULT 0,
        is_active       BOOLEAN DEFAULT true,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (care_plan_id, provider_ref_id)
      );
      CREATE INDEX IF NOT EXISTS idx_cpp_plan      ON care_plan_providers(care_plan_id);
      CREATE INDEX IF NOT EXISTS idx_cpp_prov_ref  ON care_plan_providers(provider_ref_id);

      CREATE TABLE IF NOT EXISTS care_plan_enrollments (
        id           SERIAL PRIMARY KEY,
        care_plan_id INTEGER REFERENCES care_plans(id) ON DELETE CASCADE,
        patient_id   INTEGER NOT NULL,
        status       VARCHAR(30) NOT NULL DEFAULT 'pending',
        notes        TEXT,
        enrolled_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (care_plan_id, patient_id)
      );
      CREATE INDEX IF NOT EXISTS idx_cpe_plan    ON care_plan_enrollments(care_plan_id);
      CREATE INDEX IF NOT EXISTS idx_cpe_patient ON care_plan_enrollments(patient_id);
      CREATE INDEX IF NOT EXISTS idx_cpe_status  ON care_plan_enrollments(status);
    `);
    console.log('[CarePlan] Database tables ready');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
