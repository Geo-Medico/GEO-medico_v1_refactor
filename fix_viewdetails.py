#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
1. Appointments.jsx: add useEffect to auto-select appointment when ?apptId= is in URL
2. Dashboard.jsx: fix "View Details" to navigate to /appointments?apptId=<id>
               fix "See All" past appts link to use /appointments (not doctor path)
"""

import os

# ─── 1. Appointments.jsx ─────────────────────────────────────────────────────
APPT_FILE = '/opt/healthcare/frontend/src/pages/Appointments.jsx'
with open(APPT_FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# Insert the auto-select useEffect after the voice note hydration effect
OLD_EFFECT = "    useEffect(() => {\n      hydrateVoiceNoteFromAppointment(selectedAppointment);\n    }, [selectedAppointment]);"

NEW_EFFECT = (
    "    useEffect(() => {\n"
    "      hydrateVoiceNoteFromAppointment(selectedAppointment);\n"
    "    }, [selectedAppointment]);\n"
    "\n"
    "    // Auto-select a specific appointment when ?apptId= is in the URL\n"
    "    useEffect(() => {\n"
    "      const targetId = searchParams.get('apptId');\n"
    "      if (!targetId || appointments.length === 0 || selectedAppointment) return;\n"
    "      const target = appointments.find((a) => String(a.id) === String(targetId));\n"
    "      if (target) setSelectedAppointment(target);\n"
    "    }, [appointments, searchParams]);"
)

if OLD_EFFECT in src:
    src = src.replace(OLD_EFFECT, NEW_EFFECT, 1)
    print('OK: Appointments.jsx auto-select effect added')
else:
    print('MISS: hydrateVoiceNote effect anchor')

with open(APPT_FILE, 'w', encoding='utf-8') as f:
    f.write(src)

# ─── 2. Dashboard.jsx ────────────────────────────────────────────────────────
DASH_FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(DASH_FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# Fix "View Details" button in past appointments — navigate to specific appointment
OLD_BTN = (
    "                      <Button\n"
    "                        size=\"small\" variant=\"outlined\" fullWidth\n"
    "                        onClick={() => navigate(`/doctor/${user?.id}/appointments`)}\n"
    "                        sx={{ textTransform: 'none', borderRadius: 2, fontSize: '0.72rem' }}\n"
    "                      >\n"
    "                        {t('common.viewDetails')}\n"
    "                      </Button>"
)
NEW_BTN = (
    "                      <Button\n"
    "                        size=\"small\" variant=\"outlined\" fullWidth\n"
    "                        onClick={() => navigate(`/appointments?apptId=${appt.id}`)}\n"
    "                        sx={{ textTransform: 'none', borderRadius: 2, fontSize: '0.72rem' }}\n"
    "                      >\n"
    "                        {t('common.viewDetails')}\n"
    "                      </Button>"
)

if OLD_BTN in src:
    src = src.replace(OLD_BTN, NEW_BTN, 1)
    print('OK: View Details navigate fixed')
else:
    print('MISS: View Details button')

# Fix "See All" button in Past Appointments header — was pointing to /doctor/:id/appointments
OLD_SEEALL = (
    "              <Button size=\"small\" endIcon={<ArrowForwardIcon />} "
    "onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none' }}>\n"
    "                {t('common.seeAll')}\n"
    "              </Button>\n"
    "            </Box>\n"
    "            {pastAppts.length === 0"
)
NEW_SEEALL = (
    "              <Button size=\"small\" endIcon={<ArrowForwardIcon />} "
    "onClick={() => navigate('/appointments')} sx={{ textTransform: 'none' }}>\n"
    "                {t('common.seeAll')}\n"
    "              </Button>\n"
    "            </Box>\n"
    "            {pastAppts.length === 0"
)

if OLD_SEEALL in src:
    src = src.replace(OLD_SEEALL, NEW_SEEALL, 1)
    print('OK: See All navigate fixed')
else:
    print('MISS: See All button — trying broader match')
    # try broader
    import re
    pattern = r"(endIcon=\{<ArrowForwardIcon />\} onClick=\{\(\) => navigate\(`/doctor/\$\{user\?\.id\}/appointments`\)\} sx=\{ textTransform: 'none' \}>\n\s*\{t\('common\.seeAll'\)\}\n\s*</Button>\n\s*</Box>\n\s*\{pastAppts\.length === 0)"
    m = re.search(pattern, src)
    if m:
        print('  broad match found at', m.start())
    else:
        print('  broad match also failed')

with open(DASH_FILE, 'w', encoding='utf-8') as f:
    f.write(src)

print('\nDone.')
