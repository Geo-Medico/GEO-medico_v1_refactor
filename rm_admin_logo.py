#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/components/AdminDashboard.jsx'
with open(FILE, 'r') as f:
    src = f.read()

old = '              <img src="/logo.png" alt="GeoMedico" style={{ height: 36, width: \'auto\', borderRadius: 6, background: \'#fff\', padding: \'2px 6px\', display: \'block\' }} />\n'
new = ''
if old in src:
    src = src.replace(old, new, 1)
    print('OK: logo removed')
else:
    # try without trailing newline
    old2 = '<img src="/logo.png" alt="GeoMedico"'
    import re
    src, n = re.subn(r'<img src="/logo\.png"[^/]*/>', '', src, count=1)
    print(f'OK: logo removed via regex ({n} replacements)' if n else 'MISS: logo not found')

with open(FILE, 'w') as f:
    f.write(src)
