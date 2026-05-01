import subprocess

q = "SELECT id, appointment_id, appointment_date, appointment_source, status, patient_id FROM appointments WHERE appointment_source='emergency' OR type='emergency' ORDER BY created_at DESC LIMIT 20"

r = subprocess.run(
    ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
     'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q],
    capture_output=True, text=True
)
print(r.stdout or r.stderr)

# Also check for any null appointment_dates
q2 = "SELECT id, appointment_id, appointment_date, type FROM appointments WHERE appointment_date IS NULL LIMIT 10"
r2 = subprocess.run(
    ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
     'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q2],
    capture_output=True, text=True
)
print("\n--- NULL appointment_dates ---")
print(r2.stdout or r2.stderr)
