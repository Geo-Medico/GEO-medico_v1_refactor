#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

OLD = "                      {doc.name.replace(/^Dr\\.\\s+/i, '')}"
NEW = "                      Dr. {doc.name.replace(/^Dr\\.?\\s+/i, '')}"

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    print('OK')
else:
    print('MISS - current line:')
    idx = src.find('doc.name')
    print(repr(src[idx-30:idx+80]))

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
