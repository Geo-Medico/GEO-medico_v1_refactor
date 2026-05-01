import subprocess, json

# Call the appointment API for patient 5 and check what appointment_date looks like
# First, find the appointment service URL/port
r = subprocess.run(
    ['sudo', 'docker', 'inspect', '--format', '{{range $p, $conf := .NetworkSettings.Ports}}{{$p}} -> {{(index $conf 0).HostPort}}\n{{end}}', 'healthcare-appointment-service-1'],
    capture_output=True, text=True
)
print("Appointment service ports:", r.stdout)

# Try to curl the appointment API
r2 = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
     'sh', '-c', 'wget -qO- "http://localhost:3003/appointments?patientId=5&limit=3" | head -c 2000'],
    capture_output=True, text=True
)
if r2.returncode == 0:
    print("API response:", r2.stdout[:2000])
else:
    # Try different port
    r3 = subprocess.run(
        ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
         'sh', '-c', 'wget -qO- "http://localhost:3000/appointments?patientId=5&limit=3" | head -c 2000'],
        capture_output=True, text=True
    )
    print("API response (3000):", r3.stdout[:2000] or r3.stderr)
