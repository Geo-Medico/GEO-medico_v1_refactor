#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print('Lines 1155-1195:')
for i, l in enumerate(lines[1154:1195], 1155):
    print(f'{i}: {repr(l)}')
