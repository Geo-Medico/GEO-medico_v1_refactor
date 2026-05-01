#!/usr/bin/env python3
import subprocess

q = """SELECT id, appointment_id, status, appointment_date::text, updated_at::text 
FROM appointments 
WHERE status = 'completed' 
ORDER BY updated_at DESC LIMIT 10;"""

r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q],
    capture_output=True, text=True
)
print(r.stdout)
print(r.stderr)
