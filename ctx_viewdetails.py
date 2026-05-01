#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
# Show context around line 1629 (View Details)
print('=== View Details context (lines 1615-1645) ===')
for i, l in enumerate(lines[1614:1645], 1615):
    print(f'{i}: {repr(l)}')

# Show context around line 1977 (the other navigate call)
print('\n=== Past appts navigate context (lines 1940-1990) ===')
for i, l in enumerate(lines[1939:1990], 1940):
    print(f'{i}: {repr(l)}')
