#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
# Look for IIFE opening near line 1189
print('Lines 1095-1135 (looking for IIFE open):')
for i, l in enumerate(lines[1094:1135], 1095):
    print(f'{i}: {repr(l)}')
