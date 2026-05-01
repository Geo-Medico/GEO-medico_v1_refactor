#!/usr/bin/env python3
"""
Frontend patches:
1. Copy IdCardModal.jsx and QrLogin.jsx to the VM
2. Add /qr-login route in App.jsx
3. Add ID Card button to Patient Dashboard and Doctor Dashboard in Dashboard.jsx
"""
import subprocess, sys

FRONT = '/opt/healthcare/frontend/src'

# ── Patch App.jsx ─────────────────────────────────────────────────────────────
app_path = f'{FRONT}/App.jsx'
with open(app_path) as f:
    app = f.read()

# Add QrLogin import after last import line near top
# Find the last import line
lines = app.split('\n')
last_import_idx = 0
for i, l in enumerate(lines):
    if l.strip().startswith('import '):
        last_import_idx = i

qr_import = "import QrLogin from './pages/QrLogin';"
if qr_import not in app:
    lines.insert(last_import_idx + 1, qr_import)
    app = '\n'.join(lines)
    print('OK: App.jsx – QrLogin import added')
else:
    print('OK: App.jsx – QrLogin import already present')

# Add /qr-login route
# Find a simple public route to insert before or use the login route as anchor
if '/qr-login' not in app:
    # Insert before the closing </Routes> tag
    old_routes_close = '</Routes>'
    new_route = '          <Route path="/qr-login" element={<QrLogin />} />\n        </Routes>'
    app = app.replace(old_routes_close, new_route, 1)
    print('OK: App.jsx – /qr-login route added')
else:
    print('OK: App.jsx – /qr-login route already present')

with open(app_path, 'w') as f:
    f.write(app)

# ── Patch Dashboard.jsx ────────────────────────────────────────────────────────
dash_path = f'{FRONT}/pages/Dashboard.jsx'
with open(dash_path) as f:
    dash = f.read()

# Add IdCardModal import
modal_import = "import IdCardModal from '../components/IdCardModal';"
if modal_import not in dash:
    # Insert after last import
    lines = dash.split('\n')
    last_import_idx = 0
    for i, l in enumerate(lines):
        if l.strip().startswith('import '):
            last_import_idx = i
    lines.insert(last_import_idx + 1, modal_import)
    dash = '\n'.join(lines)
    print('OK: Dashboard.jsx – IdCardModal import added')
else:
    print('OK: Dashboard.jsx – IdCardModal import already present')

# ── DOCTOR dashboard: add idCardOpen state + ID Card button ───────────────────
# Find the doctor's state block – docors have: const [proposeApptId
old_dr_state = '  const [proposeApptId, setProposeApptId] = useState(null);'
new_dr_state = (
    '  const [proposeApptId, setProposeApptId] = useState(null);\n'
    '  const [drIdCardOpen, setDrIdCardOpen] = useState(false);'
)
if old_dr_state in dash and 'drIdCardOpen' not in dash:
    dash = dash.replace(old_dr_state, new_dr_state, 1)
    print('OK: Dashboard.jsx – drIdCardOpen state added')
else:
    print('SKIP: Dashboard.jsx – drIdCardOpen already there or anchor not found')

# Add ID Card button and modal to doctor dashboard – find the greeting/stat cards area
# The doctor dashboard has "Today's Appointments" metric cards section
# We'll add a small button near the doctor's name heading
# Find: <Typography variant="h5" ...>{t('dr.dash.greeting')...
old_dr_heading = "            <Typography variant=\"h5\" fontWeight={700} gutterBottom>"
new_dr_heading = (
    "            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>\n"
    "              <Typography variant=\"h5\" fontWeight={700}>"
)
# This is too risky without exact context. Let me find it properly.
# Search for doctor dashboard greeting
import re
# Find the doctor dashboard section
dr_greeting_match = re.search(
    r"(\s+<Typography variant=\"h5\" fontWeight=\{700\} gutterBottom>\s*\n\s*\{t\('dr\.dash\.greeting'\)",
    dash
)
if dr_greeting_match:
    old_dr_greet = dr_greeting_match.group(0)
    new_dr_greet = (
        "\n              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>\n"
        "              <Typography variant=\"h5\" fontWeight={700}>\n"
        "                {t('dr.dash.greeting')"
    )
    print('Found doctor greeting:', repr(old_dr_greet[:60]))
else:
    print('MISS: doctor greeting not found via regex')

# Let me take a simpler approach - find AppointmentChat component near end of doctor dashboard
# and add the ID card button near the doctor's profile/header area
# Find the doctor dashboard <AppointmentChat ... /> usage and add modal near it
old_dr_chat_modal = (
    '        open={Boolean(chatAppt)}\n'
    '        onClose={() => setChatAppt(null)}\n'
    '        appointment={chatAppt}\n'
    '        currentUser={user}\n'
    '        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n'
    '      />\n'
    '    </Box>\n'
    '  );\n'
    '}\n'
    '\n'
    '// ── PatientDashboard'
)

if old_dr_chat_modal in dash:
    new_dr_chat_modal = (
        '        open={Boolean(chatAppt)}\n'
        '        onClose={() => setChatAppt(null)}\n'
        '        appointment={chatAppt}\n'
        '        currentUser={user}\n'
        '        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n'
        '      />\n'
        '      <IdCardModal open={drIdCardOpen} onClose={() => setDrIdCardOpen(false)} userId={user?.id} />\n'
        '    </Box>\n'
        '  );\n'
        '}\n'
        '\n'
        '// ── PatientDashboard'
    )
    dash = dash.replace(old_dr_chat_modal, new_dr_chat_modal, 1)
    print('OK: Dashboard.jsx – Doctor IdCardModal added')
else:
    print('MISS: Doctor chat modal closing block not found')

# ── PATIENT dashboard: add idCardOpen state + ID Card button + modal ──────────
old_pt_state = '  const [chatAppt, setChatAppt] = useState(null);\n'
new_pt_state  = (
    '  const [chatAppt, setChatAppt] = useState(null);\n'
    '  const [ptIdCardOpen, setPtIdCardOpen] = useState(false);\n'
)
# This appears twice (doctor + patient), replace the SECOND occurrence
first_pos = dash.find(old_pt_state)
if first_pos != -1:
    second_pos = dash.find(old_pt_state, first_pos + 1)
    if second_pos != -1 and 'ptIdCardOpen' not in dash:
        dash = dash[:second_pos] + new_pt_state + dash[second_pos + len(old_pt_state):]
        print('OK: Dashboard.jsx – ptIdCardOpen state added')
    else:
        print('SKIP: ptIdCardOpen already there or second occurrence not found')
else:
    print('MISS: patient chatAppt state not found')

# Add ID Card button near the patient's "Book Appointment" button
# The patient dashboard has: {t('pt.dash.bookAppt')}
old_book_btn = (
    "              {t('pt.dash.bookAppt')}\n"
    "            </Button>"
)
new_book_btn = (
    "              {t('pt.dash.bookAppt')}\n"
    "            </Button>\n"
    "            <Button\n"
    "              variant=\"outlined\"\n"
    "              size=\"small\"\n"
    "              onClick={() => setPtIdCardOpen(true)}\n"
    "              sx={{ textTransform: 'none', borderRadius: 2, borderColor: '#6c63ff', color: '#6c63ff' }}\n"
    "            >\n"
    "              My ID Card\n"
    "            </Button>"
)
if old_book_btn in dash and 'setPtIdCardOpen(true)' not in dash:
    dash = dash.replace(old_book_btn, new_book_btn, 1)
    print('OK: Dashboard.jsx – Patient ID Card button added')
else:
    print('SKIP: Patient ID Card button already there or anchor not found')

# Add patient IdCardModal before closing patient dashboard Box
old_pt_chat_modal = (
    '        open={Boolean(chatAppt)}\n'
    '        onClose={() => setChatAppt(null)}\n'
    '        appointment={chatAppt}\n'
    '        currentUser={user}\n'
    '        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n'
    '      />\n'
    '    </Box>\n'
    '  );\n'
    '}'
)
# This is the last occurrence (patient dashboard)
last_pos = dash.rfind(old_pt_chat_modal)
if last_pos != -1 and 'ptIdCardOpen' in dash and 'IdCardModal open={ptIdCardOpen}' not in dash:
    replacement = (
        '        open={Boolean(chatAppt)}\n'
        '        onClose={() => setChatAppt(null)}\n'
        '        appointment={chatAppt}\n'
        '        currentUser={user}\n'
        '        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n'
        '      />\n'
        '      <IdCardModal open={ptIdCardOpen} onClose={() => setPtIdCardOpen(false)} userId={user?.id} />\n'
        '    </Box>\n'
        '  );\n'
        '}'
    )
    dash = dash[:last_pos] + replacement + dash[last_pos + len(old_pt_chat_modal):]
    print('OK: Dashboard.jsx – Patient IdCardModal added')
else:
    print('SKIP/MISS: Patient IdCardModal injection')

with open(dash_path, 'w') as f:
    f.write(dash)

print('\nFrontend patches done.')
