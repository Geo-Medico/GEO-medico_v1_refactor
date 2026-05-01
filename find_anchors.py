#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

# Find hasApptOnDay
print('=== hasApptOnDay ===')
for i, l in enumerate(lines, 1):
    if 'hasApptOnDay' in l:
        print(f'{i}: {repr(l)}')

# Find Promise.all in PatientDashboard
print('\n=== Promise.all in PatientDashboard ===')
in_patient = False
for i, l in enumerate(lines, 1):
    if 'const PatientDashboard' in l:
        in_patient = True
    if in_patient and 'Promise.all' in l:
        print(f'{i}: {repr(l)}')
    if in_patient and i > 2600:
        break

# Find setEnrollments
print('\n=== setEnrollments ===')
for i, l in enumerate(lines, 1):
    if 'setEnrollments' in l:
        print(f'{i}: {repr(l)}')
