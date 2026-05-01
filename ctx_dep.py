#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print('=== Dependants section (lines 1989-2030) ===')
for i, l in enumerate(lines[1988:2030], 1989):
    print(f'{i}: {repr(l)}')
