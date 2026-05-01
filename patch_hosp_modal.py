#!/usr/bin/env python3
HOSP = '/opt/healthcare/frontend/src/pages/HospitalDashboard.jsx'
with open(HOSP) as f:
    s = f.read()

old = '        />\n      </Box>\n    </Box>\n  );\n};\n\nexport default HospitalDashboard;\n'
new = '        />\n      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={user?.id} />\n      </Box>\n    </Box>\n  );\n};\n\nexport default HospitalDashboard;\n'

if 'IdCardModal open={idCardOpen}' in s:
    print('SKIP: already present')
elif old in s:
    s = s.replace(old, new, 1)
    with open(HOSP, 'w') as f:
        f.write(s)
    print('OK: Hospital IdCardModal render added')
else:
    print('MISS: anchor not found')
    # Debug: show last 300 chars
    print(repr(s[-300:]))
