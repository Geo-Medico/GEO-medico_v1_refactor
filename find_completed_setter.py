#!/usr/bin/env python3
import subprocess, os

files = [
    '/opt/healthcare/frontend/src/pages/Appointments.jsx',
    '/opt/healthcare/frontend/src/pages/Dashboard.jsx',
    '/opt/healthcare/frontend/src/pages/DepartmentAppointments.jsx',
]

# Search for 'completed' being SET as a status value via API calls
for f in files:
    r = subprocess.run(['sudo', 'grep', '-n', "status.*'completed'", f], capture_output=True, text=True)
    for line in r.stdout.splitlines():
        if any(x in line for x in ['api.', 'axios.', 'fetch(', 'patch(', 'put(', 'post(', 'newStatus', '= completed', "= 'completed'"]):
            print(f'{os.path.basename(f)}:{line}')

# Also check: does reconcilePastAppointments use 'served' or 'completed'?
r = subprocess.run(['sudo', 'grep', '-n', 'newStatus', '/opt/healthcare/frontend/src/pages/Appointments.jsx'], capture_output=True, text=True)
print('\nnewStatus in Appointments.jsx:')
print(r.stdout)
