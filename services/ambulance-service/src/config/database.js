const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis:       30000,
});

pool.on('error', (err) =>
  console.warn('[Ambulance DB] Idle client error (recoverable):', err.message)
);

const initDatabase = async () => {
  const client = await pool.connect();
  try {
    // Ambulance staff — separate accounts from the main users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ambulance_staff (
        id             SERIAL PRIMARY KEY,
        email          VARCHAR(255) UNIQUE NOT NULL,
        password_hash  VARCHAR(255) NOT NULL,
        first_name     VARCHAR(100) NOT NULL,
        last_name      VARCHAR(100) NOT NULL,
        role           VARCHAR(30)  NOT NULL DEFAULT 'driver',
        -- role: driver | dispatcher | supervisor
        phone          VARCHAR(20),
        vehicle_number VARCHAR(20),
        is_active      BOOLEAN DEFAULT true,
        is_available   BOOLEAN DEFAULT true,
        last_lat       DECIMAL(10,7),
        last_lng       DECIMAL(10,7),
        last_location_at TIMESTAMP,
        created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_ambu_staff_email ON ambulance_staff(email);
      CREATE INDEX IF NOT EXISTS idx_ambu_staff_role  ON ambulance_staff(role);
    `);

    // Trip lifecycle
    await client.query(`
      CREATE TABLE IF NOT EXISTS ambulance_trips (
        id               SERIAL PRIMARY KEY,
        status           VARCHAR(30)  NOT NULL DEFAULT 'requested',
        -- requested | broadcast | accepted | en_route | at_scene | transporting | completed | cancelled
        priority         VARCHAR(10)  NOT NULL DEFAULT 'high',
        -- low | medium | high | critical
        patient_name     VARCHAR(200),
        patient_phone    VARCHAR(20),
        pickup_address   TEXT         NOT NULL,
        pickup_lat       DECIMAL(10,7),
        pickup_lng       DECIMAL(10,7),
        dropoff_address  TEXT,
        dropoff_lat      DECIMAL(10,7),
        dropoff_lng      DECIMAL(10,7),
        hospital_id      INTEGER,
        hospital_name    VARCHAR(200),
        chief_complaint  TEXT,
        dispatcher_id    INTEGER REFERENCES ambulance_staff(id),
        driver_id        INTEGER REFERENCES ambulance_staff(id),
        accepted_at      TIMESTAMP,
        arrived_at       TIMESTAMP,
        completed_at     TIMESTAMP,
        broadcast_expires_at TIMESTAMP,
        notes            TEXT,
        created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_ambu_trips_status     ON ambulance_trips(status);
      CREATE INDEX IF NOT EXISTS idx_ambu_trips_driver     ON ambulance_trips(driver_id);
      CREATE INDEX IF NOT EXISTS idx_ambu_trips_dispatcher ON ambulance_trips(dispatcher_id);
    `);

    // Real-time GPS pings
    await client.query(`
      CREATE TABLE IF NOT EXISTS ambulance_locations (
        id          SERIAL PRIMARY KEY,
        trip_id     INTEGER REFERENCES ambulance_trips(id) ON DELETE CASCADE,
        staff_id    INTEGER REFERENCES ambulance_staff(id),
        lat         DECIMAL(10,7) NOT NULL,
        lng         DECIMAL(10,7) NOT NULL,
        speed_kmh   DECIMAL(5,1),
        heading     DECIMAL(5,1),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_ambu_loc_trip  ON ambulance_locations(trip_id, recorded_at DESC);
      CREATE INDEX IF NOT EXISTS idx_ambu_loc_staff ON ambulance_locations(staff_id);
    `);

    // Extra columns added for patient emergency requests (idempotent)
    await client.query(`
      ALTER TABLE ambulance_trips
        ADD COLUMN IF NOT EXISTS patient_id           VARCHAR(50),
        ADD COLUMN IF NOT EXISTS patient_age          INTEGER,
        ADD COLUMN IF NOT EXISTS patient_blood_group  VARCHAR(10),
        ADD COLUMN IF NOT EXISTS patient_allergies    TEXT,
        ADD COLUMN IF NOT EXISTS emergency_type       VARCHAR(50),
        ADD COLUMN IF NOT EXISTS severity             VARCHAR(20),
        ADD COLUMN IF NOT EXISTS requested_by         VARCHAR(200),
        ADD COLUMN IF NOT EXISTS requested_by_phone   VARCHAR(20),
        ADD COLUMN IF NOT EXISTS requested_by_relation VARCHAR(50),
        ADD COLUMN IF NOT EXISTS appointment_ref      VARCHAR(50);
    `);

    // Dispatch ↔ crew chat
    await client.query(`
      CREATE TABLE IF NOT EXISTS ambulance_messages (
        id          SERIAL PRIMARY KEY,
        trip_id     INTEGER REFERENCES ambulance_trips(id) ON DELETE CASCADE,
        sender_id   INTEGER REFERENCES ambulance_staff(id),
        sender_role VARCHAR(30),
        message     TEXT NOT NULL,
        sent_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_ambu_msg_trip ON ambulance_messages(trip_id, sent_at DESC);
    `);

    console.log('[Ambulance] Database tables ready');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
