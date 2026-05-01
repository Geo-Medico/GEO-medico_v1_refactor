import subprocess, json

# Check what patientId looks like in emergency_requests
queries = [
    'SELECT "patientId", "patientName", status FROM emergency_requests LIMIT 5',
    'SELECT id, email, first_name, last_name FROM users LIMIT 5',
    'SELECT "hospitalId", "hospitalName", "receivingDoctorId", status FROM ambulance_trips WHERE status=\'COMPLETED\' LIMIT 5',
]

for q in queries:
    print(f"\n--- {q[:60]} ---")
    result = subprocess.run(
        ['sudo', 'docker', 'exec', '-i', 'healthcare-postgres-1',
         'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', q],
        capture_output=True, text=True
    )
    print(result.stdout or result.stderr)
