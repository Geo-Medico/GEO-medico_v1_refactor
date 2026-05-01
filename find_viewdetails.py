#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
for i, l in enumerate(lines, 1):
    if 'View Details' in l or 'pastAppt' in l or 'Past Appt' in l or '/appointments' in l:
        print(i, repr(l))
