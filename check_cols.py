#!/usr/bin/env python3
import subprocess

# Check actual columns on appointments table
col_sql = "SELECT column_name FROM information_schema.columns WHERE table_name = 'appointments' ORDER BY ordinal_position;"
r = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', col_sql],
    capture_output=True, text=True
)
print('Columns:', r.stdout)

# Also check what served_by_doctor_id contains for these 6 completed rows
check_sql = """SELECT id, appointment_id, status, served_by_doctor_id, served_at
FROM appointments
WHERE status = 'completed'
ORDER BY updated_at DESC LIMIT 10;"""
r2 = subprocess.run(
    ['sudo', 'docker', 'exec', 'healthcare-postgres-1', 'psql', '-U', 'healthcare', '-d', 'healthcaredb', '-c', check_sql],
    capture_output=True, text=True
)
print('Completed rows:', r2.stdout)
