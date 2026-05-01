#!/usr/bin/env python3
import subprocess

# 1. Reset stale 'completed' appointments (auto-set by old reconcile code) back to 'no-show'
# These were marked completed by the frontend auto-reconcile, not by doctor action.
# The autoNoShow scheduler would have correctly set them to no-show if it had run first.
reset_sql = """
UPDATE appointments
SET status = 'no-show',
    cancellation_reason = 'Auto-marked no-show: previously incorrectly set to completed by system reconciliation without doctor consultation.',
    updated_at = CURRENT_TIMESTAMP
WHERE status = 'completed'
  AND appointment_date < NOW()
  AND id IN (
    SELECT id FROM appointments
    WHERE status = 'completed'
      AND appointment_date < NOW()
      AND (served_by_doctor_id IS NULL)
      AND (diagnosis IS NULL OR diagnosis = '')
      AND (doctor_notes IS NULL OR doctor_notes = '')
  )
RETURNING id, appointment_id, appointment_date;
"""

r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', reset_sql],
    capture_output=True, text=True
)
print('Reset result:')
print(r.stdout)
if r.stderr:
    print('STDERR:', r.stderr)

# 2. Verify
check_sql = "SELECT id, appointment_id, status FROM appointments WHERE status IN ('completed','no-show') ORDER BY updated_at DESC LIMIT 10;"
r2 = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', check_sql],
    capture_output=True, text=True
)
print('\nAfter fix:')
print(r2.stdout)
