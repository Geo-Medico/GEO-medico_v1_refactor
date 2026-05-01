import subprocess, json

# Try to check appointment dates via direct container exec
r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
     'sh', '-c', 'wget -qO- "http://localhost:3003/appointments?patientId=5" 2>&1 | head -c 3000'],
    capture_output=True, text=True
)
print("wget output:", r.stdout[:3000] or r.stderr[:500])

r2 = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
     'sh', '-c', 'curl -s "http://localhost:3003/appointments?patientId=5" | head -c 3000'],
    capture_output=True, text=True
)
print("curl output:", r2.stdout[:3000] or r2.stderr[:500])
