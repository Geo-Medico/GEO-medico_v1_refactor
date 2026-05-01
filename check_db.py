import subprocess, sys

# DB check
r = subprocess.run(
    ['docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'postgres', 'healthcaredb',
     '-c', 'SELECT id,email,role FROM users LIMIT 5;'],
    capture_output=True, text=True
)
print(r.stdout)
print(r.stderr)

# Also check qr_token and user_id_code columns exist
r2 = subprocess.run(
    ['docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'postgres', 'healthcaredb',
     '-c', "SELECT id,email,user_id_code,LEFT(qr_token,10) as qr_prefix FROM users WHERE user_id_code IS NOT NULL LIMIT 5;"],
    capture_output=True, text=True
)
print(r2.stdout)
print(r2.stderr)
