#!/usr/bin/env python3
"""Final remaining Dashboard.jsx patches."""
import re

DASH = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'

with open(DASH) as f:
    src = f.read()

changed = False

# ── 1. Doctor: ID Card button in header ────────────────────────────────────────
if 'setDrIdCardOpen(true)' not in src:
    # Find the welcome heading
    OLD = "          <Typography variant=\"h5\" fontWeight={700} color=\"#1a1a2e\">\n            Welcome back, Dr. {user?.firstName"
    idx = src.find(OLD)
    if idx != -1:
        # Find end of this Typography
        end_typo = src.find('</Typography>', idx) + len('</Typography>')
        full = src[idx:end_typo]
        replacement = (
            "          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>\n"
            "          " + full + "\n"
            "            <Button size=\"small\" variant=\"outlined\"\n"
            "              onClick={() => setDrIdCardOpen(true)}\n"
            "              sx={{ textTransform: 'none', borderRadius: 2, borderColor: '#6c63ff', color: '#6c63ff', whiteSpace: 'nowrap' }}\n"
            "            >My ID Card</Button>\n"
            "          </Box>"
        )
        src = src[:idx] + replacement + src[end_typo:]
        changed = True
        print('OK: Doctor ID Card button added')
    else:
        print('MISS: Doctor welcome heading not found')
else:
    print('SKIP: Doctor ID Card button already present')

# ── 2. Doctor: IdCardModal render ─────────────────────────────────────────────
if 'IdCardModal open={drIdCardOpen}' not in src:
    # Find the end of DoctorDashboard function body
    # PatientDashboard comment is our landmark
    idx = src.find('// \u2500\u2500\u2500 Patient-only dashboard')
    if idx == -1:
        idx = src.find('const PatientDashboard')
    if idx != -1:
        # Walk backwards to find the last </Box> before this point
        close_box = src.rfind('    </Box>\n  );\n};', 0, idx)
        if close_box != -1:
            insert_pos = close_box  # insert before "    </Box>"
            insert_text = '      <IdCardModal open={drIdCardOpen} onClose={() => setDrIdCardOpen(false)} userId={user?.id} />\n'
            src = src[:insert_pos] + insert_text + src[insert_pos:]
            changed = True
            print('OK: Doctor IdCardModal render added')
        else:
            print('MISS: Doctor close box not found')
    else:
        print('MISS: PatientDashboard boundary not found')
else:
    print('SKIP: Doctor IdCardModal already present')

# ── 3. Patient: IdCardModal render ────────────────────────────────────────────
if 'IdCardModal open={ptIdCardOpen}' not in src:
    # Find SymptomBookingBot in patient dashboard
    idx = src.find('      <SymptomBookingBot />')
    if idx != -1:
        # Insert IdCardModal just after it
        after = idx + len('      <SymptomBookingBot />')
        src = src[:after] + '\n      <IdCardModal open={ptIdCardOpen} onClose={() => setPtIdCardOpen(false)} userId={user?.id} />' + src[after:]
        changed = True
        print('OK: Patient IdCardModal render added')
    else:
        print('MISS: SymptomBookingBot not found in patient dashboard')
else:
    print('SKIP: Patient IdCardModal already present')

if changed:
    with open(DASH, 'w') as f:
        f.write(src)
    print('\nDashboard.jsx updated.')
else:
    print('\nNo changes needed.')
