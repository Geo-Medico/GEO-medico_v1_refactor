#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
for i, l in enumerate(lines, 1):
    if 'borderTop' in l and 'rgba' in l:
        print(i, repr(l))
