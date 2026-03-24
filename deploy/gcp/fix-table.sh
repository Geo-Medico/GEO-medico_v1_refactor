#!/bin/bash
set -e
echo "=== checking tables ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb \
  -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'department_role%';"

echo "=== creating table if not exists (direct) ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "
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
"

echo "=== final table list ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb \
  -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'department_role%';"

echo "=== provider service logs (last 15 lines) ==="
docker logs healthcare-provider-service-1 --tail 15 2>&1

echo "=== DONE ==="
