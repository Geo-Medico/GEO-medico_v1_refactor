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
      CREATE TABLE IF NOT EXISTS analytics_events (
        id SERIAL PRIMARY KEY,
        event_type VARCHAR(100) NOT NULL,
        event_source VARCHAR(50) NOT NULL,
        user_id INTEGER,
        metadata JSONB,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events(event_type);
      CREATE INDEX IF NOT EXISTS idx_analytics_event_source ON analytics_events(event_source);
      CREATE INDEX IF NOT EXISTS idx_analytics_user_id ON analytics_events(user_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_timestamp ON analytics_events(timestamp);

      ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS metadata JSONB;
    `);
    console.log('Analytics Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
