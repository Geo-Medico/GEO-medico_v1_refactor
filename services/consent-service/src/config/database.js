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
