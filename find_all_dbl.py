#!/usr/bin/env python3
# Search for double comma anywhere in Dashboard.jsx
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    content = f.read()
    lines = content.splitlines()

print(f'Total lines: {len(lines)}')
# Find anything ending with ,, (double comma) before a newline  
for i, l in enumerate(lines, 1):
    stripped = l.rstrip()
    if stripped.endswith(',,') or ',,' in l:
        print(f'Line {i}: {repr(l)}')

# Also look at the borderTop line
print('\n--- bordertop context ---')
for i, l in enumerate(lines, 1):
    if 'borderTop' in l:
        start = max(0, i-3)
        end = min(len(lines), i+3)
        for j in range(start, end):
            print(f'{j+1}: {repr(lines[j])}')
        print()
