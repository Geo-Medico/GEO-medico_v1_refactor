#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print('Lines 1136-1155 (IIFE area):')
for i, l in enumerate(lines[1135:1155], 1136):
    print(f'{i}: {repr(l)}')
