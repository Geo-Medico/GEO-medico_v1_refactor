-- Lab Module Migration: new tables + non-breaking column additions
-- Safe to run multiple times (uses IF NOT EXISTS / IF EXISTS guards)

-- 1. lab_test_master — canonical test catalogue
CREATE TABLE IF NOT EXISTS lab_test_master (
  id                   SERIAL PRIMARY KEY,
  name                 VARCHAR(200) NOT NULL,
  code                 VARCHAR(50),
  category             VARCHAR(100),
  default_unit         VARCHAR(50),
  default_range_low    NUMERIC,
  default_range_high   NUMERIC,
  default_ref_text     VARCHAR(200),
  turnaround_hours     INTEGER,
  requires_prescription BOOLEAN DEFAULT FALSE,
  is_active            BOOLEAN DEFAULT TRUE,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

-- 2. lab_orders — doctor-initiated order lifecycle
CREATE TABLE IF NOT EXISTS lab_orders (
  id                   SERIAL PRIMARY KEY,
  order_code           VARCHAR(30) UNIQUE,
  appointment_id       INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
  patient_id           INTEGER NOT NULL REFERENCES users(id),
  provider_id          INTEGER REFERENCES providers(id) ON DELETE SET NULL,
  lab_provider_id      INTEGER REFERENCES providers(id) ON DELETE SET NULL,
  status               VARCHAR(30) DEFAULT 'new'
                         CHECK (status IN ('new','collected','review','completed','cancelled')),
  priority             VARCHAR(20) DEFAULT 'normal',
  notes                TEXT,
  report_url           TEXT,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

-- 3. lab_order_audit — immutable trail of every status change
CREATE TABLE IF NOT EXISTS lab_order_audit (
  id             SERIAL PRIMARY KEY,
  lab_order_id   INTEGER NOT NULL REFERENCES lab_orders(id) ON DELETE CASCADE,
  from_status    VARCHAR(30),
  to_status      VARCHAR(30) NOT NULL,
  trigger_type   VARCHAR(50) DEFAULT 'status_change',
  actor_id       INTEGER,
  actor_label    VARCHAR(200),
  actor_role     VARCHAR(50),
  notes          TEXT,
  occurred_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 4. lab_combo_packages — panel / package grouping
CREATE TABLE IF NOT EXISTS lab_combo_packages (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  description  TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 5. lab_combo_package_tests — M:N link
CREATE TABLE IF NOT EXISTS lab_combo_package_tests (
  package_id   INTEGER NOT NULL REFERENCES lab_combo_packages(id) ON DELETE CASCADE,
  test_id      INTEGER NOT NULL REFERENCES lab_test_master(id) ON DELETE CASCADE,
  PRIMARY KEY (package_id, test_id)
);

-- 6. Extend labs table (non-breaking, nullable additions)
ALTER TABLE labs ADD COLUMN IF NOT EXISTS priority      VARCHAR(20) DEFAULT 'normal';
ALTER TABLE labs ADD COLUMN IF NOT EXISTS lab_order_id  INTEGER REFERENCES lab_orders(id) ON DELETE SET NULL;
ALTER TABLE labs ADD COLUMN IF NOT EXISTS interpretation TEXT;

-- 7. Extend providers table
ALTER TABLE providers ADD COLUMN IF NOT EXISTS is_lab_verified BOOLEAN DEFAULT FALSE;

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_lab_orders_appointment   ON lab_orders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_patient       ON lab_orders(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_lab_provider  ON lab_orders(lab_provider_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_status        ON lab_orders(status);
CREATE INDEX IF NOT EXISTS idx_lab_order_audit_order    ON lab_order_audit(lab_order_id);
CREATE INDEX IF NOT EXISTS idx_lab_test_master_category ON lab_test_master(category);
