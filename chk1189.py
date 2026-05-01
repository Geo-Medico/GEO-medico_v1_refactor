#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print(f'Total lines: {len(lines)}')
print('Lines 1184-1198:')
for i, l in enumerate(lines[1183:1198], 1184):
    print(f'{i}: {repr(l)}')
