#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()

# Search for the double comma issue around backdropFilter + background + borderTop
for i, l in enumerate(lines, 1):
    if 'backdropFilter' in l and 'blur(16px)' in l:
        print(f'backdropFilter found at line {i}')
        print('Context:')
        for j in range(max(0,i-2), min(len(lines), i+8)):
            print(f'  {j+1}: {repr(lines[j])}')
        print()
