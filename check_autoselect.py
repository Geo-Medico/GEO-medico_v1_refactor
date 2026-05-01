#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Appointments.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

print('=== apptId auto-select effect ===')
for i, l in enumerate(lines, 1):
    if 'apptId' in l or 'targetId' in l or 'auto-select' in l.lower():
        start = max(0, i-2)
        end = min(len(lines), i+6)
        for j in range(start, end):
            print(f'{j+1}: {repr(lines[j])}')
        print()
