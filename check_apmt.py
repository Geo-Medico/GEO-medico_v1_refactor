#!/usr/bin/env python3
import subprocess

queries = [
    # Check the specific appointment
    "SELECT id, appointment_id, status, appointment_date, updated_at, doctor_name, patient_name FROM appointments WHERE appointment_id = 'APMT8447469012';",
    # Check autoNoShow scheduler logic
    "SELECT id, appointment_id, status, appointment_date FROM appointments WHERE appointment_date < NOW() - INTERVAL '1 hour' AND status NOT IN ('cancelled','rejected','served','completed','no-show') ORDER BY appointment_date DESC LIMIT 10;",
]

for q in queries:
    result = subprocess.run(
        ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q],
        capture_output=True, text=True
    )
    print(result.stdout)
    print(result.stderr)
    print('---')
