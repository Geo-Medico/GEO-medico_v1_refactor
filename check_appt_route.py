import subprocess

# Find the route prefix
r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
     'sh', '-c', 'grep -E "app.use|listen|prefix|router|route" /usr/src/app/src/index.js | head -20'],
    capture_output=True, text=True
)
print("Index routes:", r.stdout or r.stderr)

# Try calling the API
for path in ['/appointments', '/api/appointments', '/api/v1/appointments', '/v1/appointments']:
    r2 = subprocess.run(
        ['sudo', 'docker', 'exec', 'healthcare-appointment-service-1',
         'wget', '-qO-', f'http://localhost:3003{path}?patientId=5&limit=1'],
        capture_output=True, text=True
    )
    if r2.returncode == 0 and len(r2.stdout) > 5:
        print(f"Found at {path}: {r2.stdout[:500]}")
        break
    else:
        print(f"{path}: {r2.stderr.strip() or 'no output'}")
