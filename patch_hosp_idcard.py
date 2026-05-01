#!/usr/bin/env python3
"""
Add ID Card button to HospitalDashboard and Admin pages.
"""
import sys

# ── HospitalDashboard.jsx ─────────────────────────────────────────────────────
HOSP = '/opt/healthcare/frontend/src/pages/HospitalDashboard.jsx'
with open(HOSP) as f:
    src = f.read()

changed = False

# 1. Import IdCardModal
MODAL_IMP = "import IdCardModal from '../components/IdCardModal';"
if MODAL_IMP not in src:
    lines = src.split('\n')
    last_imp = 0
    for i, l in enumerate(lines):
        if l.strip().startswith('import '):
            last_imp = i
    lines.insert(last_imp + 1, MODAL_IMP)
    src = '\n'.join(lines)
    changed = True
    print('OK: HospitalDashboard import added')

# 2. Add idCardOpen state – insert after first useState in HospitalDashboard
HOSP_STATE_OLD = "  const [active, setActive]       = useState('overview');"
HOSP_STATE_NEW = (
    "  const [active, setActive]       = useState('overview');\n"
    "  const [idCardOpen, setIdCardOpen] = useState(false);"
)
if HOSP_STATE_OLD in src and 'idCardOpen' not in src:
    src = src.replace(HOSP_STATE_OLD, HOSP_STATE_NEW, 1)
    changed = True
    print('OK: HospitalDashboard idCardOpen state added')

# 3. Add ID Card button next to the Refresh button in the overview header
REFRESH_OLD = (
    '                  <Tooltip title="Refresh all">\n'
    '                    <IconButton onClick={loadAll} sx={{ bgcolor: \'#fff\', border: \'1px solid #E8ECF0\', borderRadius: 2 }}>\n'
    '                      <RefreshRoundedIcon sx={{ fontSize: 18 }} />\n'
    '                    </IconButton>\n'
    '                  </Tooltip>'
)
REFRESH_NEW = (
    '                  <Button size="small" variant="outlined"\n'
    '                    onClick={() => setIdCardOpen(true)}\n'
    '                    sx={{ textTransform: \'none\', borderRadius: 2, borderColor: \'#6c63ff\', color: \'#6c63ff\', whiteSpace: \'nowrap\', mr: 1 }}\n'
    '                  >My ID Card</Button>\n'
    '                  <Tooltip title="Refresh all">\n'
    '                    <IconButton onClick={loadAll} sx={{ bgcolor: \'#fff\', border: \'1px solid #E8ECF0\', borderRadius: 2 }}>\n'
    '                      <RefreshRoundedIcon sx={{ fontSize: 18 }} />\n'
    '                    </IconButton>\n'
    '                  </Tooltip>'
)
if REFRESH_OLD in src and 'setIdCardOpen(true)' not in src:
    src = src.replace(REFRESH_OLD, REFRESH_NEW, 1)
    changed = True
    print('OK: HospitalDashboard ID Card button added')
else:
    print('SKIP/MISS: Hospital ID Card button', 'already' if 'setIdCardOpen(true)' in src else 'anchor not found')

# 4. Add IdCardModal render – before the last closing </Box> and export
HOSP_CLOSE_OLD = '\nexport default HospitalDashboard;'
HOSP_CLOSE_NEW = '\n      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={user?.id} />\nexport default HospitalDashboard;'

# Find where the main return closes – search for last occurrence of ");  \n}\n\nexport"
import re
m = list(re.finditer(r'(\n\s*\);\s*\n\})\s*\nexport default HospitalDashboard', src))
if m:
    last = m[-1]
    insert_pos = last.start(1) + len(last.group(1))
    if 'IdCardModal open={idCardOpen}' not in src:
        src = src[:insert_pos] + '\n      <IdCardModal open={idCardOpen} onClose={() => setIdCardOpen(false)} userId={user?.id} />' + src[insert_pos:]
        changed = True
        print('OK: HospitalDashboard IdCardModal render added')
    else:
        print('SKIP: Hospital IdCardModal already present')
else:
    print('MISS: Hospital closing return not found')

if changed:
    with open(HOSP, 'w') as f:
        f.write(src)
    print('HospitalDashboard.jsx updated.')
else:
    print('HospitalDashboard.jsx – no changes.')

print()

# ── AdminUsers.jsx (or similar admin page) ────────────────────────────────────
import os, glob
admin_files = glob.glob('/opt/healthcare/frontend/src/**/*Admin*.jsx', recursive=True)
admin_files += glob.glob('/opt/healthcare/frontend/src/pages/Admin*.jsx')
admin_files = list(set(admin_files))
print('Admin files found:', admin_files)

# Check if there's a standalone admin dashboard
for af in admin_files:
    with open(af) as f:
        content = f.read()
    if 'useAuth' in content and 'user' in content and 'IdCardModal' not in content:
        # Add import
        if MODAL_IMP not in content:
            lines = content.split('\n')
            last_imp = 0
            for i, l in enumerate(lines):
                if l.strip().startswith('import '):
                    last_imp = i
            lines.insert(last_imp + 1, MODAL_IMP)
            content = '\n'.join(lines)
            print(f'Added IdCardModal import to {af}')
        with open(af, 'w') as f:
            f.write(content)
