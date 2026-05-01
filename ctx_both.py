#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

# View Details button full context
print('=== View Details button (lines 2040-2060) ===')
for i, l in enumerate(lines[2039:2060], 2040):
    print(f'{i}: {repr(l)}')

# Notifications section full context  
print('\n=== Notifications section (lines 1935-1985) ===')
for i, l in enumerate(lines[1934:1985], 1935):
    print(f'{i}: {repr(l)}')
