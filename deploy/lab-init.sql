-- Lab module: create all tables needed by medical-records-service
-- Safe to run repeatedly (CREATE TABLE IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS lab_test_master (
  id                    SERIAL PRIMARY KEY,
  name                  VARCHAR(200) NOT NULL,
  code                  VARCHAR(50),
  category              VARCHAR(100),
  default_unit          VARCHAR(50),
  default_range_low     NUMERIC,
  default_range_high    NUMERIC,
  default_ref_text      VARCHAR(200),
  turnaround_hours      INTEGER,
  requires_prescription BOOLEAN DEFAULT FALSE,
  is_active             BOOLEAN DEFAULT TRUE,
  created_at            TIMESTAMP DEFAULT NOW(),
  updated_at            TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ltm_category ON lab_test_master(category);
CREATE INDEX IF NOT EXISTS idx_ltm_active   ON lab_test_master(is_active);

CREATE TABLE IF NOT EXISTS lab_combo_packages (
  id              SERIAL PRIMARY KEY,
  lab_provider_id INTEGER REFERENCES providers(id),
  name            VARCHAR(200) NOT NULL,
  description     TEXT,
  price           NUMERIC(10,2),
  badge_text      VARCHAR(100),
  is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lcp_lab ON lab_combo_packages(lab_provider_id);

CREATE TABLE IF NOT EXISTS lab_combo_package_tests (
  package_id     INTEGER NOT NULL REFERENCES lab_combo_packages(id) ON DELETE CASCADE,
  test_master_id INTEGER NOT NULL REFERENCES lab_test_master(id),
  sort_order     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (package_id, test_master_id)
);

CREATE TABLE IF NOT EXISTS lab_orders (
  id                 SERIAL PRIMARY KEY,
  order_code         VARCHAR(30) UNIQUE NOT NULL,
  appointment_id     INTEGER,
  patient_id         INTEGER NOT NULL,
  doctor_id          INTEGER,
  lab_provider_id    INTEGER REFERENCES providers(id),
  consent_request_id INTEGER,
  order_type         VARCHAR(20) NOT NULL DEFAULT 'consent',
  status             VARCHAR(20) NOT NULL DEFAULT 'new'
                       CHECK (status IN ('new','collected','review','completed','cancelled')),
  priority           VARCHAR(20) DEFAULT 'normal',
  report_url         TEXT,
  notes              TEXT,
  created_at         TIMESTAMP DEFAULT NOW(),
  updated_at         TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lab_orders_appt    ON lab_orders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_patient ON lab_orders(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_lab     ON lab_orders(lab_provider_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_status  ON lab_orders(status);
CREATE INDEX IF NOT EXISTS idx_lab_orders_consent ON lab_orders(consent_request_id);

CREATE TABLE IF NOT EXISTS lab_order_audit (
  id            SERIAL PRIMARY KEY,
  lab_order_id  INTEGER REFERENCES lab_orders(id),
  lab_id        INTEGER,
  actor_user_id INTEGER,
  actor_label   VARCHAR(200),
  actor_role    VARCHAR(50),
  trigger_type  VARCHAR(30) DEFAULT 'manual',
  from_status   VARCHAR(30),
  to_status     VARCHAR(30),
  notes         TEXT,
  created_at    TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lab_audit_order   ON lab_order_audit(lab_order_id);
CREATE INDEX IF NOT EXISTS idx_lab_audit_created ON lab_order_audit(created_at DESC);

ALTER TABLE labs ADD COLUMN IF NOT EXISTS lab_order_id    INTEGER REFERENCES lab_orders(id);
ALTER TABLE labs ADD COLUMN IF NOT EXISTS priority        VARCHAR(20) DEFAULT 'normal';
ALTER TABLE labs ADD COLUMN IF NOT EXISTS interpretation  VARCHAR(30);
ALTER TABLE labs ADD COLUMN IF NOT EXISTS result_value    NUMERIC(14,4);
ALTER TABLE labs ADD COLUMN IF NOT EXISTS range_low       NUMERIC(12,4);
ALTER TABLE labs ADD COLUMN IF NOT EXISTS range_high      NUMERIC(12,4);
ALTER TABLE labs ADD COLUMN IF NOT EXISTS collected_at    TIMESTAMP;
ALTER TABLE labs ADD COLUMN IF NOT EXISTS reviewed_at     TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_labs_order_id      ON labs(lab_order_id);
CREATE INDEX IF NOT EXISTS idx_labs_priority      ON labs(priority);
CREATE INDEX IF NOT EXISTS idx_labs_interpretation ON labs(interpretation);

ALTER TABLE providers ADD COLUMN IF NOT EXISTS is_lab_verified BOOLEAN DEFAULT FALSE;

INSERT INTO lab_test_master (name,code,category,requires_prescription,default_unit,default_range_low,default_range_high,default_ref_text,turnaround_hours)
SELECT v.name,v.code,v.category,v.rp,v.unit,v.lo,v.hi,v.ref,v.tat
FROM (VALUES
  ('Complete Blood Count','CBC','Haematology',false,'cells/uL',4000,11000,'4000-11000 cells/uL',4),
  ('Haemoglobin','HGB','Haematology',false,'g/dL',12,17,'12-17 g/dL',4),
  ('Platelet Count','PLT','Haematology',false,'x10 3/uL',150,400,'150-400',4),
  ('Fasting Blood Glucose','FBG','Biochemistry',false,'mg/dL',70,99,'70-99 mg/dL',2),
  ('HbA1c','HBA1C','Biochemistry',false,'%',NULL,5.7,'Less than 5.7pct normal',6),
  ('Total Cholesterol','CHOL','Biochemistry',false,'mg/dL',NULL,200,'Less than 200 mg/dL',8),
  ('LDL Cholesterol','LDL','Biochemistry',false,'mg/dL',NULL,100,'Less than 100 mg/dL',8),
  ('HDL Cholesterol','HDL','Biochemistry',false,'mg/dL',40,NULL,'Greater than 40 mg/dL',8),
  ('Serum Creatinine','CREAT','Biochemistry',false,'mg/dL',0.6,1.2,'0.6-1.2 mg/dL',6),
  ('BUN','BUN','Biochemistry',false,'mg/dL',7,20,'7-20 mg/dL',6),
  ('SGPT / ALT','ALT','Biochemistry',false,'U/L',NULL,40,'Less than 40 U/L',6),
  ('SGOT / AST','AST','Biochemistry',false,'U/L',NULL,40,'Less than 40 U/L',6),
  ('TSH','TSH','Hormones/Thyroid',true,'mIU/L',0.4,4.0,'0.4-4.0 mIU/L',12),
  ('T3','T3','Hormones/Thyroid',true,'ng/dL',80,200,'80-200 ng/dL',12),
  ('T4','T4','Hormones/Thyroid',true,'mcg/dL',5.0,12.0,'5.0-12.0 mcg/dL',12),
  ('Vitamin D','VITD','Biochemistry',false,'ng/mL',30,100,'30-100 ng/mL',12),
  ('Urinalysis','UA','Urinalysis',false,NULL,NULL,NULL,'See report',2),
  ('Malaria RDT','MAL','Microbiology',false,NULL,NULL,NULL,'Positive / Negative',1),
  ('HIV Test','HIV','Serology',false,NULL,NULL,NULL,'Positive / Negative',4),
  ('ECG','ECG','Cardiology',false,NULL,NULL,NULL,'Normal / Abnormal',1)
) AS v(name,code,category,rp,unit,lo,hi,ref,tat)
WHERE NOT EXISTS (SELECT 1 FROM lab_test_master WHERE code = v.code);

SELECT 'Lab module tables ready' AS status;
