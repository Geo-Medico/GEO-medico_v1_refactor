#!/usr/bin/env python3
ADM = '/opt/healthcare/frontend/src/pages/AdminUsers.jsx'
with open(ADM) as f:
    s = f.read()

old = (
    "      </Container>\n"
    "    </Box>\n"
    "  );\n"
    "};\n"
    "\n"
    "      <IdCardModal open={Boolean(cardUserId)} onClose={() => setCardUserId(null)} userId={cardUserId} />\n"
    "export default AdminUsers;"
)
new = (
    "      <IdCardModal open={Boolean(cardUserId)} onClose={() => setCardUserId(null)} userId={cardUserId} />\n"
    "      </Container>\n"
    "    </Box>\n"
    "  );\n"
    "};\n"
    "\n"
    "export default AdminUsers;"
)

if old in s:
    s = s.replace(old, new, 1)
    with open(ADM, 'w') as f:
        f.write(s)
    print('OK: Fixed AdminUsers modal placement')
else:
    print('MISS')
    idx = s.rfind('</Container>')
    print(repr(s[idx-10:idx+200]))
