#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

OLD = "                      Dr. {doc.name}"
NEW = "                      {doc.name.replace(/^Dr\\.\\s+/i, '')}"

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    print('OK: double Dr. fixed')
else:
    print('MISS')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
