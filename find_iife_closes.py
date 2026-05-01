#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
# Let's look at where the IIFE })()  appears and compare with nearby structure
print('All })()  occurrences:')
for i, l in enumerate(lines, 1):
    if '})()' in l:
        print(f'{i}: {repr(l)}')
        # print context
        for j in range(max(0,i-4), min(len(lines), i+4)):
            print(f'  ctx {j+1}: {repr(lines[j])}')
        print()
