const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const initDatabase = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS consents (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL,
        provider_id INTEGER,
        consent_type VARCHAR(100) NOT NULL,
        purpose TEXT NOT NULL,
        data_scope JSONB,
        status VARCHAR(50) DEFAULT 'active',
        granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        revoked_at TIMESTAMP,
        revocation_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_consents_patient ON consents(patient_id);
      CREATE INDEX IF NOT EXISTS idx_consents_provider ON consents(provider_id);
      CREATE INDEX IF NOT EXISTS idx_consents_status ON consents(status);
      CREATE INDEX IF NOT EXISTS idx_consents_expires_at ON consents(expires_at);
    `);
    console.log('Consent Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
