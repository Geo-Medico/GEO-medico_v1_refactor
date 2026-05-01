-- ============================================================
-- Performance indexes for high-join queries
-- Run once: psql -U <user> -d healthcaredb < optimize-indexes.sql
-- All statements use IF NOT EXISTS — safe to re-run.
-- ============================================================

-- ── patient_admissions ────────────────────────────────────────
-- Used by GET /beds/queue/:hospitalId (5-JOIN, filters on hospital + status)
CREATE INDEX IF NOT EXISTS idx_pa_hospital_status
    ON patient_admissions (hospital_provider_id, status);

-- Used by bed-occupancy joins: ON a.bed_id = b.id AND a.status = 'ADMITTED'
CREATE INDEX IF NOT EXISTS idx_pa_bed_status
    ON patient_admissions (bed_id, status);

-- ── appointments ──────────────────────────────────────────────
-- Used by Appointment.list() EXISTS subquery for departmentId filter
CREATE INDEX IF NOT EXISTS idx_appt_doctor_id
    ON appointments (doctor_id);

CREATE INDEX IF NOT EXISTS idx_appt_department_id
    ON appointments (department_id);

CREATE INDEX IF NOT EXISTS idx_appt_hospital_id
    ON appointments (hospital_id);

CREATE INDEX IF NOT EXISTS idx_appt_patient_id
    ON appointments (patient_id);

-- ── prescriptions ─────────────────────────────────────────────
-- Used by the 3×LATERAL subqueries in MedicalRecord.findById / list()
CREATE INDEX IF NOT EXISTS idx_rx_appointment_id
    ON prescriptions (appointment_id);

CREATE INDEX IF NOT EXISTS idx_rx_medical_record_id
    ON prescriptions (medical_record_id);

CREATE INDEX IF NOT EXISTS idx_rx_patient_doctor
    ON prescriptions (patient_id, doctor_id);

-- ── labs ──────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_labs_appointment_id
    ON labs (appointment_id);

CREATE INDEX IF NOT EXISTS idx_labs_medical_record_id
    ON labs (medical_record_id);

CREATE INDEX IF NOT EXISTS idx_labs_patient_doctor
    ON labs (patient_id, doctor_id);

-- ── vitals ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_vitals_appointment_id
    ON vitals (appointment_id);

CREATE INDEX IF NOT EXISTS idx_vitals_medical_record_id
    ON vitals (medical_record_id);

CREATE INDEX IF NOT EXISTS idx_vitals_patient_doctor
    ON vitals (patient_id, doctor_id);

-- ── department_beds ───────────────────────────────────────────
-- Used by /hospital/:id report queries that join through hospital_departments
CREATE INDEX IF NOT EXISTS idx_dept_beds_hospital_dept
    ON department_beds (hospital_provider_id, department_id)
    WHERE is_active = true;

-- ── providers work_schedule JSONB (deptAssignments) ──────────
-- Used by Appointment.list() EXISTS(jsonb_array_elements(...)) filter
-- GIN index enables containment checks on the JSONB column
CREATE INDEX IF NOT EXISTS idx_providers_work_schedule
    ON providers USING GIN (work_schedule);
