#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print('Lines 630-642:')
for i, l in enumerate(lines[629:641], 630):
    print(i, repr(l))
