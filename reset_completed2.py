#!/usr/bin/env python3
# This file is now repurposed to fix the Provider display in the appointments table

FPATH = '/opt/healthcare/frontend/src/pages/Appointments.jsx'

OLD = '''                            <TableCell>
                              <Stack spacing={0.25}>
                                <Typography variant="body2">{getProviderDisplayName(appointment)}</Typography>'''

NEW = '''                            <TableCell>
                              <Stack spacing={0.25}>
                                <Typography variant="body2">{appointment.doctor_name || appointment.doctorName || getProviderDisplayName(appointment)}</Typography>'''

with open(FPATH, 'r', encoding='utf-8') as f:
    src = f.read()

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    with open(FPATH, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK')
else:
    print('MISS')

import subprocess
# Reset all 6 incorrectly-completed appointments to no-show
# (served_by_doctor_id IS NULL and served_at IS NULL = doctor never actually served them)
reset_sql = """
UPDATE appointments
SET status = 'no-show',
    cancellation_reason = 'Auto-corrected: previously marked completed by system without doctor consultation.',
    updated_at = CURRENT_TIMESTAMP
WHERE status = 'completed'
  AND served_by_doctor_id IS NULL
  AND served_at IS NULL
RETURNING id, appointment_id, status;
"""

r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', reset_sql],
    capture_output=True, text=True
)
print(r.stdout)
if r.stderr:
    print('ERR:', r.stderr)
