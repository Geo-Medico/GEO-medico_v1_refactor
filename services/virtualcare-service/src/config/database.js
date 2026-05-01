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
  console.warn('[VirtualCare DB] Idle client error (recoverable):', err.message)
);

// Create only virtual-care tables — idempotent.
// The users table and shared schema are managed by user-service.
const initDatabase = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS virtual_homes (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(200) NOT NULL,
        description TEXT,
        admin_id    INTEGER,
        address     TEXT,
        city        VARCHAR(100),
        state       VARCHAR(100),
        phone       VARCHAR(20),
        email       VARCHAR(255),
        is_active   BOOLEAN DEFAULT true,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_vh_active ON virtual_homes(is_active);

      CREATE TABLE IF NOT EXISTS virtual_care_centers (
        id              SERIAL PRIMARY KEY,
        virtual_home_id INTEGER REFERENCES virtual_homes(id) ON DELETE CASCADE,
        name            VARCHAR(200) NOT NULL,
        description     TEXT,
        admin_id        INTEGER,
        care_template_id INTEGER,
        address         TEXT,
        city            VARCHAR(100),
        state           VARCHAR(100),
        phone           VARCHAR(20),
        email           VARCHAR(255),
        is_active       BOOLEAN DEFAULT true,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_vcc_home   ON virtual_care_centers(virtual_home_id);
      CREATE INDEX IF NOT EXISTS idx_vcc_active ON virtual_care_centers(is_active);

      CREATE TABLE IF NOT EXISTS virtual_care_templates (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(200) NOT NULL,
        description TEXT,
        care_type   VARCHAR(50),
        conditions  JSONB DEFAULT '[]',
        protocols   JSONB DEFAULT '[]',
        is_active   BOOLEAN DEFAULT true,
        created_by  INTEGER,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_vct_active ON virtual_care_templates(is_active);

      CREATE TABLE IF NOT EXISTS virtual_care_enrollments (
        id          SERIAL PRIMARY KEY,
        center_id   INTEGER REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
        patient_id  INTEGER NOT NULL,
        status      VARCHAR(30) NOT NULL DEFAULT 'active',
        enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        discharged_at TIMESTAMP,
        notes       TEXT,
        UNIQUE (center_id, patient_id)
      );
      CREATE INDEX IF NOT EXISTS idx_vce_center  ON virtual_care_enrollments(center_id);
      CREATE INDEX IF NOT EXISTS idx_vce_patient ON virtual_care_enrollments(patient_id);

      CREATE TABLE IF NOT EXISTS virtual_care_team_members (
        id        SERIAL PRIMARY KEY,
        center_id INTEGER REFERENCES virtual_care_centers(id) ON DELETE CASCADE,
        user_id   INTEGER NOT NULL,
        role      VARCHAR(50) NOT NULL DEFAULT 'member',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (center_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_vctm_center ON virtual_care_team_members(center_id);

      CREATE TABLE IF NOT EXISTS virtual_care_referrals (
        id              SERIAL PRIMARY KEY,
        from_center_id  INTEGER REFERENCES virtual_care_centers(id),
        to_center_id    INTEGER REFERENCES virtual_care_centers(id),
        patient_id      INTEGER NOT NULL,
        reason          TEXT,
        status          VARCHAR(30) NOT NULL DEFAULT 'pending',
        notes           TEXT,
        created_by      INTEGER,
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_vcr_from    ON virtual_care_referrals(from_center_id);
      CREATE INDEX IF NOT EXISTS idx_vcr_to      ON virtual_care_referrals(to_center_id);
      CREATE INDEX IF NOT EXISTS idx_vcr_patient ON virtual_care_referrals(patient_id);
    `);
    console.log('[VirtualCare] Database tables ready');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
