#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

# Find dependants/family member related code
print('=== Dependants section ===')
for i, l in enumerate(lines, 1):
    if any(k in l for k in ['ependant', 'amily', 'addDep', 'depDialog', 'dependant', 'Dependant', 'Add New']):
        print(f'{i}: {repr(l)}')
