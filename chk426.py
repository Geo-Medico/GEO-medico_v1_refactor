#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r') as f:
    lines = f.readlines()
print('Total lines:', len(lines))
print('Lines 423-430:')
for i, l in enumerate(lines[422:430], 423):
    print(i, repr(l))
