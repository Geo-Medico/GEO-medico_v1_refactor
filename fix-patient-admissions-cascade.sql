-- Fix: change patient_admissions.bed_id FK from RESTRICT to CASCADE
-- so deleting a provider (cascades to department_beds) auto-removes admissions

ALTER TABLE patient_admissions
  DROP CONSTRAINT IF EXISTS patient_admissions_bed_id_fkey;

ALTER TABLE patient_admissions
  ADD CONSTRAINT patient_admissions_bed_id_fkey
  FOREIGN KEY (bed_id)
  REFERENCES department_beds(id)
  ON DELETE CASCADE;
