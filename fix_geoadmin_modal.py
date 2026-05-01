#!/usr/bin/env python3
GEO = '/opt/healthcare/frontend/src/pages/GeoAdmin.jsx'
with open(GEO) as f:
    s = f.read()

old = (
    "    </Container>\n"
    "      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={JSON.parse(localStorage.getItem('user') || '{}').id} />\n"
    "  );\n"
    "}\n"
)
new = (
    "      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={JSON.parse(localStorage.getItem('user') || '{}').id} />\n"
    "    </Container>\n"
    "  );\n"
    "}\n"
)

if old in s:
    s = s.replace(old, new, 1)
    with open(GEO, 'w') as f:
        f.write(s)
    print('OK: Fixed modal placement')
else:
    # Show context around </Container>
    idx = s.rfind('</Container>')
    print('Context around </Container>:')
    print(repr(s[idx-20:idx+200]))
