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
      ALTER TABLE providers ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2) DEFAULT 0;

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

      -- ================================================================
      -- DEPARTMENT-LEVEL BILLING TABLES
      -- ================================================================

      CREATE TABLE IF NOT EXISTS invoices (
        invoice_id      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_number  VARCHAR(50)   UNIQUE NOT NULL,
        billed_to_id    INTEGER       NOT NULL,
        billed_to_type  VARCHAR(50)   NOT NULL DEFAULT 'DEPARTMENT',
        total_amount    DECIMAL(12,2) NOT NULL DEFAULT 0,
        due_date        DATE,
        description     TEXT,
        status          VARCHAR(30)   DEFAULT 'PENDING'
                          CHECK (status IN ('PENDING','PAID','OVERDUE','CANCELLED')),
        created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS department_subscription_plans (
        id                        SERIAL        PRIMARY KEY,
        department_id             INTEGER       NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        plan_name                 VARCHAR(100)  NOT NULL,
        plan_tier                 VARCHAR(50)   NOT NULL
                                    CHECK (plan_tier IN ('BASIC','STANDARD','PREMIUM','ENTERPRISE')),
        monthly_fee               DECIMAL(12,2) NOT NULL,
        yearly_fee                DECIMAL(12,2),
        setup_fee                 DECIMAL(12,2) DEFAULT 0,
        modules_included          JSONB         NOT NULL DEFAULT '[]',
        max_doctors               INTEGER       DEFAULT 10,
        max_staff                 INTEGER       DEFAULT 50,
        max_monthly_appointments  INTEGER       DEFAULT 500,
        storage_gb                INTEGER       DEFAULT 10,
        features                  JSONB,
        is_active                 BOOLEAN       DEFAULT TRUE,
        created_at                TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at                TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(department_id, plan_tier)
      );
      CREATE INDEX IF NOT EXISTS idx_dsp_dept       ON department_subscription_plans(department_id);
      CREATE INDEX IF NOT EXISTS idx_dsp_tier       ON department_subscription_plans(plan_tier);

      CREATE TABLE IF NOT EXISTS department_subscriptions (
        id                    SERIAL        PRIMARY KEY,
        department_id         INTEGER       NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        plan_id               INTEGER       NOT NULL REFERENCES department_subscription_plans(id),
        hospital_provider_id  INTEGER       REFERENCES providers(id),
        start_date            DATE          NOT NULL,
        end_date              DATE          NOT NULL,
        auto_renew            BOOLEAN       DEFAULT TRUE,
        billing_cycle         VARCHAR(20)   DEFAULT 'MONTHLY'
                                CHECK (billing_cycle IN ('MONTHLY','QUARTERLY','YEARLY')),
        amount_paid           DECIMAL(12,2),
        payment_status        VARCHAR(30)   DEFAULT 'PENDING'
                                CHECK (payment_status IN ('PENDING','PAID','OVERDUE','CANCELLED')),
        last_invoice_id       UUID          REFERENCES invoices(invoice_id),
        next_billing_date     DATE,
        current_usage         JSONB,
        subscription_status   VARCHAR(30)   DEFAULT 'ACTIVE'
                                CHECK (subscription_status IN ('ACTIVE','TRIAL','EXPIRED','CANCELLED','SUSPENDED')),
        created_at            TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at            TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(department_id, plan_id, start_date)
      );
      CREATE INDEX IF NOT EXISTS idx_ds_department ON department_subscriptions(department_id);
      CREATE INDEX IF NOT EXISTS idx_ds_status     ON department_subscriptions(subscription_status);
      CREATE INDEX IF NOT EXISTS idx_ds_dates      ON department_subscriptions(start_date, end_date);

      CREATE TABLE IF NOT EXISTS department_billing_items (
        id               SERIAL        PRIMARY KEY,
        department_id    INTEGER       NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        subscription_id  INTEGER       REFERENCES department_subscriptions(id),
        invoice_number   VARCHAR(50)   UNIQUE NOT NULL,
        transaction_date DATE          NOT NULL DEFAULT CURRENT_DATE,
        charge_type      VARCHAR(50)   NOT NULL
                           CHECK (charge_type IN (
                             'SUBSCRIPTION','PER_APPOINTMENT','PER_DOCTOR','PER_STAFF',
                             'TELEMEDICINE_USAGE','LAB_INTEGRATION','PHARMACY_INTEGRATION',
                             'CUSTOMIZATION','TRAINING','SUPPORT'
                           )),
        unit_price         DECIMAL(12,2),
        quantity           INTEGER       DEFAULT 1,
        subtotal           DECIMAL(12,2),
        discount_amount    DECIMAL(12,2) DEFAULT 0,
        tax_percentage     DECIMAL(5,2)  DEFAULT 18,
        tax_amount         DECIMAL(12,2) DEFAULT 0,
        total_amount       DECIMAL(12,2),
        reference_type     VARCHAR(50),
        description        TEXT,
        payment_status     VARCHAR(30)   DEFAULT 'PENDING'
                             CHECK (payment_status IN ('PENDING','PAID','FAILED','REFUNDED')),
        payment_date       TIMESTAMP,
        payment_method     VARCHAR(50),
        transaction_id     VARCHAR(100),
        created_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_dbi_department ON department_billing_items(department_id);
      CREATE INDEX IF NOT EXISTS idx_dbi_date       ON department_billing_items(transaction_date);
      CREATE INDEX IF NOT EXISTS idx_dbi_status     ON department_billing_items(payment_status);

      CREATE TABLE IF NOT EXISTS department_revenue (
        id               SERIAL        PRIMARY KEY,
        department_id    INTEGER       NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        revenue_date     DATE          NOT NULL DEFAULT CURRENT_DATE,
        revenue_type     VARCHAR(50)   NOT NULL
                           CHECK (revenue_type IN (
                             'CONSULTATION_FEE','PROCEDURE_FEE','LAB_TEST','RADIOLOGY',
                             'PHARMACY_SALES','TELEMEDICINE','HOME_CARE','PACKAGE'
                           )),
        amount           DECIMAL(12,2) NOT NULL,
        gst_amount       DECIMAL(12,2) DEFAULT 0,
        total_amount     DECIMAL(12,2),
        collected_amount DECIMAL(12,2) DEFAULT 0,
        pending_amount   DECIMAL(12,2),
        appointment_id   INTEGER,
        patient_id       INTEGER,
        invoice_id       UUID          REFERENCES invoices(invoice_id),
        payment_status   VARCHAR(30)   DEFAULT 'PENDING'
                           CHECK (payment_status IN ('PENDING','PARTIAL','PAID','REFUNDED')),
        created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_dr_department ON department_revenue(department_id);
      CREATE INDEX IF NOT EXISTS idx_dr_date       ON department_revenue(revenue_date);
      CREATE INDEX IF NOT EXISTS idx_dr_type       ON department_revenue(revenue_type);
    `);
    console.log('Provider Service database initialized');
  } finally {
    client.release();
  }
};

module.exports = { pool, initDatabase };
