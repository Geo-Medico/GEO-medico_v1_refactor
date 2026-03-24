-- =============================================================================
-- Nurse Schema Migration
-- Compatible with existing healthcaredb entities:
--   users(user_id uuid), patients(patient_id uuid), nurses(nurse_id uuid)
--   appointments(id integer), providers(id integer), departments(id integer)
-- nurses table already exists — only related tables are created here
-- =============================================================================

-- Ensure uuid extension is available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------------
-- 1. nurse_patient_assignments
--    Links nurses to the patients they are actively managing
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_patient_assignments (
  assignment_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)       ON DELETE CASCADE,
  patient_id           UUID        NOT NULL REFERENCES patients(patient_id)   ON DELETE CASCADE,
  appointment_id       INTEGER              REFERENCES appointments(id)        ON DELETE SET NULL,
  hospital_provider_id INTEGER              REFERENCES providers(id)           ON DELETE SET NULL,
  department_id        INTEGER              REFERENCES departments(id)         ON DELETE SET NULL,
  assignment_type      VARCHAR(50)          DEFAULT 'PRIMARY',   -- PRIMARY | SECONDARY | HANDOVER
  assigned_at          TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  unassigned_at        TIMESTAMP,
  is_active            BOOLEAN              DEFAULT TRUE,
  notes                TEXT,
  assigned_by          UUID                 REFERENCES users(user_id)          ON DELETE SET NULL,
  created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_patient_assignments_type_check
    CHECK (assignment_type IN ('PRIMARY','SECONDARY','HANDOVER','RELIEF'))
);

CREATE INDEX IF NOT EXISTS idx_npa_nurse_id     ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_npa_patient_id   ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_npa_is_active    ON nurse_patient_assignments(is_active);

-- ---------------------------------------------------------------------------
-- 2. nurse_tasks
--    Clinical and administrative tasks assigned to or created by a nurse
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_tasks (
  task_id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id          UUID        NOT NULL REFERENCES nurses(nurse_id)       ON DELETE CASCADE,
  patient_id        UUID                 REFERENCES patients(patient_id)   ON DELETE SET NULL,
  appointment_id    INTEGER              REFERENCES appointments(id)        ON DELETE SET NULL,
  task_type         VARCHAR(50) NOT NULL,  -- MEDICATION | VITALS | WOUND_CARE | IV_INFUSION | PATIENT_EDUCATION | DOCUMENTATION | OTHER
  title             VARCHAR(255) NOT NULL,
  description       TEXT,
  priority          VARCHAR(20)          DEFAULT 'MEDIUM',   -- LOW | MEDIUM | HIGH | URGENT
  status            VARCHAR(30)          DEFAULT 'PENDING',  -- PENDING | IN_PROGRESS | COMPLETED | CANCELLED | OVERDUE
  scheduled_at      TIMESTAMP,
  due_at            TIMESTAMP,
  started_at        TIMESTAMP,
  completed_at      TIMESTAMP,
  completion_notes  TEXT,
  created_by        UUID                 REFERENCES users(user_id)          ON DELETE SET NULL,
  created_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_tasks_priority_check
    CHECK (priority IN ('LOW','MEDIUM','HIGH','URGENT')),
  CONSTRAINT nurse_tasks_status_check
    CHECK (status IN ('PENDING','IN_PROGRESS','COMPLETED','CANCELLED','OVERDUE'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_tasks_nurse_id   ON nurse_tasks(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_patient_id ON nurse_tasks(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_status     ON nurse_tasks(status);
CREATE INDEX IF NOT EXISTS idx_nurse_tasks_due_at     ON nurse_tasks(due_at);

-- ---------------------------------------------------------------------------
-- 3. nurse_shifts
--    Scheduled and actual shift records for nurses
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_shifts (
  shift_id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)   ON DELETE CASCADE,
  hospital_provider_id INTEGER              REFERENCES providers(id)       ON DELETE SET NULL,
  department_id        INTEGER              REFERENCES departments(id)     ON DELETE SET NULL,
  shift_type           VARCHAR(30) NOT NULL,  -- DAY | NIGHT | EVENING | ROTATING | WEEKEND
  shift_date           DATE        NOT NULL,
  start_time           TIME        NOT NULL,
  end_time             TIME        NOT NULL,
  actual_start_time    TIMESTAMP,
  actual_end_time      TIMESTAMP,
  status               VARCHAR(30)          DEFAULT 'SCHEDULED',  -- SCHEDULED | ACTIVE | COMPLETED | CANCELLED | ABSENT
  break_duration_mins  INTEGER              DEFAULT 30,
  overtime_minutes     INTEGER              DEFAULT 0,
  notes                TEXT,
  created_by           UUID                 REFERENCES users(user_id)      ON DELETE SET NULL,
  created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_shifts_status_check
    CHECK (status IN ('SCHEDULED','ACTIVE','COMPLETED','CANCELLED','ABSENT')),
  CONSTRAINT nurse_shifts_shift_type_check
    CHECK (shift_type IN ('DAY','NIGHT','EVENING','ROTATING','WEEKEND'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_shifts_nurse_id   ON nurse_shifts(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_shift_date ON nurse_shifts(shift_date);
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_status     ON nurse_shifts(status);

-- ---------------------------------------------------------------------------
-- 4. nurse_leave_requests
--    Leave application and approval workflow
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_leave_requests (
  leave_id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id          UUID        NOT NULL REFERENCES nurses(nurse_id)   ON DELETE CASCADE,
  leave_type        VARCHAR(50) NOT NULL,  -- SICK | CASUAL | ANNUAL | MATERNITY | PATERNITY | EMERGENCY | COMPENSATORY
  start_date        DATE        NOT NULL,
  end_date          DATE        NOT NULL,
  reason            TEXT,
  status            VARCHAR(30)          DEFAULT 'PENDING',  -- PENDING | APPROVED | REJECTED | WITHDRAWN
  approved_by       UUID                 REFERENCES users(user_id)      ON DELETE SET NULL,
  approved_at       TIMESTAMP,
  rejection_reason  TEXT,
  created_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_leave_requests_status_check
    CHECK (status IN ('PENDING','APPROVED','REJECTED','WITHDRAWN')),
  CONSTRAINT nurse_leave_valid_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_nurse_leave_nurse_id ON nurse_leave_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_leave_status   ON nurse_leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_nurse_leave_dates    ON nurse_leave_requests(start_date, end_date);

-- ---------------------------------------------------------------------------
-- 5. nurse_skills
--    Individual clinical/technical skills with proficiency and certification
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_skills (
  skill_id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)   ON DELETE CASCADE,
  skill_name           VARCHAR(100) NOT NULL,
  skill_category       VARCHAR(50),   -- CLINICAL | TECHNICAL | ADMINISTRATIVE | SOFT_SKILLS
  proficiency_level    VARCHAR(20)          DEFAULT 'BASIC',  -- BASIC | INTERMEDIATE | ADVANCED | EXPERT
  years_of_experience  INTEGER              DEFAULT 0,
  last_practiced       DATE,
  is_certified         BOOLEAN              DEFAULT FALSE,
  certification_body   VARCHAR(255),
  certificate_number   VARCHAR(100),
  valid_from           DATE,
  valid_until          DATE,
  created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_skills_proficiency_check
    CHECK (proficiency_level IN ('BASIC','INTERMEDIATE','ADVANCED','EXPERT')),
  UNIQUE (nurse_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_nurse_skills_nurse_id ON nurse_skills(nurse_id);

-- ---------------------------------------------------------------------------
-- 6. nurse_training
--    Training programmes, mandatory courses, and professional development
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_training (
  training_id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id           UUID        NOT NULL REFERENCES nurses(nurse_id)   ON DELETE CASCADE,
  training_name      VARCHAR(255) NOT NULL,
  training_type      VARCHAR(50),   -- ORIENTATION | MANDATORY | PROFESSIONAL_DEVELOPMENT | CERTIFICATION | SIMULATION
  provider           VARCHAR(255),
  description        TEXT,
  start_date         DATE,
  end_date           DATE,
  completion_date    DATE,
  status             VARCHAR(30)          DEFAULT 'SCHEDULED',  -- SCHEDULED | IN_PROGRESS | COMPLETED | FAILED | CANCELLED
  score              NUMERIC(5,2),
  pass_score         NUMERIC(5,2),
  certificate_url    TEXT,
  created_by         UUID                 REFERENCES users(user_id)      ON DELETE SET NULL,
  created_at         TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_training_status_check
    CHECK (status IN ('SCHEDULED','IN_PROGRESS','COMPLETED','FAILED','CANCELLED'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_training_nurse_id ON nurse_training(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_training_status   ON nurse_training(status);

-- ---------------------------------------------------------------------------
-- 7. nurse_performance
--    Periodic performance evaluations by supervisors
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_performance (
  performance_id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id                    UUID        NOT NULL REFERENCES nurses(nurse_id)   ON DELETE CASCADE,
  evaluation_period_start     DATE        NOT NULL,
  evaluation_period_end       DATE        NOT NULL,
  overall_rating              NUMERIC(3,1),  -- 0.0 – 5.0
  patient_care_rating         NUMERIC(3,1),
  communication_rating        NUMERIC(3,1),
  punctuality_rating          NUMERIC(3,1),
  teamwork_rating             NUMERIC(3,1),
  technical_skills_rating     NUMERIC(3,1),
  attendance_score            NUMERIC(5,2),  -- percentage
  tasks_completed             INTEGER              DEFAULT 0,
  tasks_on_time               INTEGER              DEFAULT 0,
  patient_satisfaction_score  NUMERIC(4,2),  -- avg from feedback
  strengths                   TEXT,
  areas_for_improvement       TEXT,
  goals                       TEXT,
  comments                    TEXT,
  evaluated_by                UUID                 REFERENCES users(user_id)      ON DELETE SET NULL,
  evaluated_at                TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  created_at                  TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at                  TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_performance_valid_period CHECK (evaluation_period_end >= evaluation_period_start),
  CONSTRAINT nurse_performance_overall_range CHECK (overall_rating BETWEEN 0 AND 5)
);

CREATE INDEX IF NOT EXISTS idx_nurse_perf_nurse_id ON nurse_performance(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_perf_period   ON nurse_performance(evaluation_period_start, evaluation_period_end);

-- ---------------------------------------------------------------------------
-- 8. nurse_patient_communication
--    Logs all communications between nurses and patients
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_patient_communication (
  communication_id     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id             UUID        NOT NULL REFERENCES nurses(nurse_id)       ON DELETE CASCADE,
  patient_id           UUID        NOT NULL REFERENCES patients(patient_id)   ON DELETE CASCADE,
  appointment_id       INTEGER              REFERENCES appointments(id)        ON DELETE SET NULL,
  communication_type   VARCHAR(50) NOT NULL,  -- IN_PERSON | PHONE | EMAIL | SMS | TELEHEALTH | APP
  direction            VARCHAR(10)          DEFAULT 'OUTBOUND',  -- INBOUND | OUTBOUND
  subject              VARCHAR(255),
  message              TEXT,
  response             TEXT,
  status               VARCHAR(30)          DEFAULT 'SENT',  -- SENT | RECEIVED | READ | FAILED
  is_urgent            BOOLEAN              DEFAULT FALSE,
  communicated_at      TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  created_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_comm_direction_check
    CHECK (direction IN ('INBOUND','OUTBOUND')),
  CONSTRAINT nurse_comm_status_check
    CHECK (status IN ('SENT','RECEIVED','READ','FAILED'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_comm_nurse_id   ON nurse_patient_communication(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_comm_patient_id ON nurse_patient_communication(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_comm_urgent      ON nurse_patient_communication(is_urgent) WHERE is_urgent = TRUE;

-- ---------------------------------------------------------------------------
-- 9. nurse_notes
--    Clinical and handover notes attached to a nurse-patient interaction
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nurse_notes (
  note_id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nurse_id         UUID        NOT NULL REFERENCES nurses(nurse_id)       ON DELETE CASCADE,
  patient_id       UUID        NOT NULL REFERENCES patients(patient_id)   ON DELETE CASCADE,
  appointment_id   INTEGER              REFERENCES appointments(id)        ON DELETE SET NULL,
  note_type        VARCHAR(50)          DEFAULT 'GENERAL',  -- GENERAL | ASSESSMENT | HANDOVER | MEDICATION | VITALS | INCIDENT | DISCHARGE
  title            VARCHAR(255),
  content          TEXT        NOT NULL,
  is_confidential  BOOLEAN              DEFAULT FALSE,
  is_flagged       BOOLEAN              DEFAULT FALSE,
  flag_reason      TEXT,
  created_at       TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP            DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT nurse_notes_type_check
    CHECK (note_type IN ('GENERAL','ASSESSMENT','HANDOVER','MEDICATION','VITALS','INCIDENT','DISCHARGE'))
);

CREATE INDEX IF NOT EXISTS idx_nurse_notes_nurse_id   ON nurse_notes(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_notes_patient_id ON nurse_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_notes_flagged     ON nurse_notes(is_flagged) WHERE is_flagged = TRUE;

-- ---------------------------------------------------------------------------
-- Auto-update triggers for updated_at on all new tables
-- (re-uses the existing update_updated_at_column() function in healthcaredb)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'nurse_patient_assignments',
    'nurse_tasks',
    'nurse_shifts',
    'nurse_leave_requests',
    'nurse_skills',
    'nurse_training',
    'nurse_performance',
    'nurse_patient_communication',
    'nurse_notes'
  ]
  LOOP
    EXECUTE format(
      'CREATE OR REPLACE TRIGGER update_%s_updated_at
         BEFORE UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. View: nurse_caseload  (live patient count + pending tasks per nurse)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW nurse_caseload AS
SELECT
  n.nurse_id,
  n.user_id,
  n.registration_number,
  n.specialization,
  n.availability_status,
  n.employment_type,
  COUNT(DISTINCT npa.patient_id)  FILTER (WHERE npa.is_active = TRUE)                        AS active_patients,
  COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status IN ('PENDING','IN_PROGRESS'))       AS pending_tasks,
  COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status = 'COMPLETED'
                                            AND nt.completed_at >= CURRENT_DATE)              AS tasks_completed_today,
  COUNT(DISTINCT nt.task_id)      FILTER (WHERE nt.status IN ('PENDING','OVERDUE')
                                            AND nt.due_at < NOW())                            AS overdue_tasks,
  COUNT(DISTINCT ns.shift_id)     FILTER (WHERE ns.shift_date = CURRENT_DATE)                 AS shifts_today
FROM nurses n
LEFT JOIN nurse_patient_assignments npa ON n.nurse_id = npa.nurse_id
LEFT JOIN nurse_tasks               nt  ON n.nurse_id = nt.nurse_id
LEFT JOIN nurse_shifts              ns  ON n.nurse_id = ns.nurse_id
GROUP BY n.nurse_id, n.user_id, n.registration_number,
         n.specialization, n.availability_status, n.employment_type;

-- ---------------------------------------------------------------------------
-- 11. View: nurse_daily_activity  (per-nurse activity snapshot for today)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW nurse_daily_activity AS
SELECT
  n.nurse_id,
  n.registration_number,
  CURRENT_DATE                                                                                  AS activity_date,
  COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.scheduled_at::date = CURRENT_DATE)             AS tasks_scheduled_today,
  COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.status = 'COMPLETED'
                                       AND nt.completed_at::date = CURRENT_DATE)              AS tasks_completed_today,
  COUNT(DISTINCT nt.task_id)  FILTER (WHERE nt.status IN ('PENDING','OVERDUE')
                                       AND nt.due_at < NOW())                                 AS overdue_tasks,
  COUNT(DISTINCT npa.patient_id) FILTER (WHERE npa.is_active = TRUE)                          AS active_patient_assignments,
  COUNT(DISTINCT nc.communication_id) FILTER (WHERE nc.communicated_at::date = CURRENT_DATE)  AS communications_today,
  MIN(ns.start_time) FILTER (WHERE ns.shift_date = CURRENT_DATE)                              AS shift_start,
  MAX(ns.end_time)   FILTER (WHERE ns.shift_date = CURRENT_DATE)                              AS shift_end,
  (array_agg(ns.status ORDER BY ns.start_time)
     FILTER (WHERE ns.shift_date = CURRENT_DATE))[1]                                          AS shift_status
FROM nurses n
LEFT JOIN nurse_tasks                  nt  ON n.nurse_id = nt.nurse_id
LEFT JOIN nurse_patient_assignments    npa ON n.nurse_id = npa.nurse_id
LEFT JOIN nurse_patient_communication  nc  ON n.nurse_id = nc.nurse_id
LEFT JOIN nurse_shifts                 ns  ON n.nurse_id = ns.nurse_id
GROUP BY n.nurse_id, n.registration_number;

-- Done
SELECT 'Nurse schema migration complete' AS result;
