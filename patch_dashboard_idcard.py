#!/usr/bin/env python3
"""
Patch Dashboard.jsx – remaining ID Card wiring:
  - Add IdCardModal import
  - Doctor: drIdCardOpen state + modal render
  - Patient: ptIdCardOpen state + ID Card button + modal render
"""
import sys

DASH = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'

with open(DASH) as f:
    src = f.read()

changed = False

# ── 1. IdCardModal import ──────────────────────────────────────────────────────
MODAL_IMPORT = "import IdCardModal from '../components/IdCardModal';"
if MODAL_IMPORT not in src:
    lines = src.split('\n')
    last_imp = 0
    for i, l in enumerate(lines):
        if l.strip().startswith('import '):
            last_imp = i
    lines.insert(last_imp + 1, MODAL_IMPORT)
    src = '\n'.join(lines)
    changed = True
    print('OK: IdCardModal import added')
else:
    print('SKIP: IdCardModal import already present')

# ── Helper: replace LAST occurrence ───────────────────────────────────────────
def replace_last(text, old, new):
    pos = text.rfind(old)
    if pos == -1:
        return None
    return text[:pos] + new + text[pos + len(old):]

# ── 2. Doctor dashboard – drIdCardOpen state ──────────────────────────────────
DR_STATE_OLD = '  const [proposeApptId, setProposeApptId] = useState(null);'
DR_STATE_NEW = (
    '  const [proposeApptId, setProposeApptId] = useState(null);\n'
    '  const [drIdCardOpen, setDrIdCardOpen] = useState(false);'
)
if DR_STATE_OLD in src and 'drIdCardOpen' not in src:
    src = src.replace(DR_STATE_OLD, DR_STATE_NEW, 1)
    changed = True
    print('OK: drIdCardOpen state added')
else:
    print('SKIP: drIdCardOpen already present or anchor missing')

# ── 3. Doctor dashboard – ID Card button ──────────────────────────────────────
# Find "Book Appointment" button in doctor dashboard (first occurrence)
# to add an ID Card button alongside it. The doctor dashboard doesn't have
# a book button, so let's add it near the stats row heading.
# Instead, add a small icon button in the doctor welcome heading area.
# The doctor section has: t('dr.dash.upcoming') somewhere.
# Safest anchor: the stats-cards row -- doctor has "todayAppts, pendingAppts" etc
# Let's add an "My ID Card" Button next to the existing "Propose Time Slot" button if present.
# Or we can add it in a simpler spot.
# The DoctorDashboard function returns a Box. Let's add it after the greeting Typography.

# Find doctor greeting section - look for "dr.dash.greeting" or the doctor name Typography
DR_GREET_OLD = "        <Typography variant=\"h5\" fontWeight={700} gutterBottom>"
if DR_GREET_OLD in src and 'setDrIdCardOpen(true)' not in src:
    # Wrap in a flex Box with an ID Card button
    DR_GREET_NEW = (
        "        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>\n"
        "          <Typography variant=\"h5\" fontWeight={700} gutterBottom>"
    )
    src = src.replace(DR_GREET_OLD, DR_GREET_NEW, 1)
    # Now find the closing of that Typography to add the button after
    # The greeting Typography text ends with </Typography> on some line
    # Look for the closing tag on the next few lines after the replacement
    GREET_CLOSE_OLD = (
        "          <Typography variant=\"h5\" fontWeight={700} gutterBottom>\n"
        "            {t('dr.dash.greeting')}{user?.name}\n"
        "          </Typography>"
    )
    GREET_CLOSE_NEW = (
        "          <Typography variant=\"h5\" fontWeight={700} gutterBottom>\n"
        "            {t('dr.dash.greeting')}{user?.name}\n"
        "          </Typography>\n"
        "          <Button size=\"small\" variant=\"outlined\"\n"
        "            onClick={() => setDrIdCardOpen(true)}\n"
        "            sx={{ textTransform: 'none', borderRadius: 2, borderColor: '#6c63ff', color: '#6c63ff', whiteSpace: 'nowrap' }}\n"
        "          >My ID Card</Button>\n"
        "        </Box>"
    )
    if GREET_CLOSE_OLD in src:
        src = src.replace(GREET_CLOSE_OLD, GREET_CLOSE_NEW, 1)
        changed = True
        print('OK: Doctor ID Card button added')
    else:
        print('MISS: doctor greeting closing not found – trying fallback')
        # Revert the wrapper change to avoid malformed JSX
        src = src.replace(DR_GREET_NEW, DR_GREET_OLD, 1)
else:
    print('SKIP: Doctor ID Card button already there or anchor missing')

# ── 4. Doctor dashboard – render IdCardModal ──────────────────────────────────
# Add just before // ── PatientDashboard
DR_MODAL_OLD = '// ── PatientDashboard'
DR_MODAL_NEW = (
    '      <IdCardModal open={drIdCardOpen} onClose={() => setDrIdCardOpen(false)} userId={user?.id} />\n'
    '// ── PatientDashboard'
)
if 'IdCardModal open={drIdCardOpen}' not in src:
    # Find the doctor dashboard's last return closing </Box> before PatientDashboard
    # A safer approach: insert modal before the PatientDashboard comment
    if DR_MODAL_OLD in src:
        src = src.replace(DR_MODAL_OLD, DR_MODAL_NEW, 1)
        changed = True
        print('OK: Doctor IdCardModal render added')
    else:
        print('MISS: PatientDashboard comment anchor not found')
else:
    print('SKIP: Doctor IdCardModal render already present')

# ── 5. Patient dashboard – ptIdCardOpen state ─────────────────────────────────
PT_CHAT_ANCHOR = '  const [chatAppt, setChatAppt] = useState(null);'
PT_STATE_NEW_SUFFIX = '\n  const [ptIdCardOpen, setPtIdCardOpen] = useState(false);'
if 'ptIdCardOpen' not in src:
    # Find the SECOND occurrence of chatAppt state (patient section)
    pos1 = src.find(PT_CHAT_ANCHOR)
    if pos1 != -1:
        pos2 = src.find(PT_CHAT_ANCHOR, pos1 + 1)
        if pos2 != -1:
            insert_at = pos2 + len(PT_CHAT_ANCHOR)
            src = src[:insert_at] + PT_STATE_NEW_SUFFIX + src[insert_at:]
            changed = True
            print('OK: ptIdCardOpen state added')
        else:
            print('MISS: second chatAppt occurrence not found – trying first')
            # If there's only one, use it
            insert_at = pos1 + len(PT_CHAT_ANCHOR)
            src = src[:insert_at] + PT_STATE_NEW_SUFFIX + src[insert_at:]
            changed = True
            print('OK: ptIdCardOpen state added (first occurrence)')
    else:
        print('MISS: chatAppt state not found')
else:
    print('SKIP: ptIdCardOpen already present')

# ── 6. Patient dashboard – ID Card button ─────────────────────────────────────
# The patient Book Appointment button uses t('pt.dash.bookAppt')
PT_BOOK_OLD = "              {t('pt.dash.bookAppt')}\n            </Button>"
PT_BOOK_NEW = (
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
if PT_BOOK_OLD in src and 'setPtIdCardOpen(true)' not in src:
    src = src.replace(PT_BOOK_OLD, PT_BOOK_NEW, 1)
    changed = True
    print('OK: Patient ID Card button added')
else:
    print('SKIP: Patient ID Card button already there or anchor not found')

# ── 7. Patient dashboard – render IdCardModal (last occurrence) ───────────────
PT_MODAL_ANCHOR = (
    "        open={Boolean(chatAppt)}\n"
    "        onClose={() => setChatAppt(null)}\n"
    "        appointment={chatAppt}\n"
    "        currentUser={user}\n"
    "        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n"
    "      />\n"
    "    </Box>\n"
    "  );\n"
    "}"
)
PT_MODAL_NEW = (
    "        open={Boolean(chatAppt)}\n"
    "        onClose={() => setChatAppt(null)}\n"
    "        appointment={chatAppt}\n"
    "        currentUser={user}\n"
    "        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}\n"
    "      />\n"
    "      <IdCardModal open={ptIdCardOpen} onClose={() => setPtIdCardOpen(false)} userId={user?.id} />\n"
    "    </Box>\n"
    "  );\n"
    "}"
)
if 'IdCardModal open={ptIdCardOpen}' not in src:
    result = replace_last(src, PT_MODAL_ANCHOR, PT_MODAL_NEW)
    if result:
        src = result
        changed = True
        print('OK: Patient IdCardModal render added')
    else:
        print('MISS: Patient IdCardModal anchor not found')
else:
    print('SKIP: Patient IdCardModal render already present')

if changed:
    with open(DASH, 'w') as f:
        f.write(src)
    print('\nDashboard.jsx updated.')
else:
    print('\nNo changes needed.')
