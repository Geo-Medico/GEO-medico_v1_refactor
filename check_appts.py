import subprocess

q = "SELECT appointment_id, patient_id, patient_name, type, appointment_source, status, doctor_name, LEFT(notes, 40) as notes FROM appointments WHERE appointment_source='emergency' ORDER BY created_at DESC LIMIT 10"

r = subprocess.run(
    ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
     'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q],
    capture_output=True, text=True
)
print(r.stdout or r.stderr)
