#!/usr/bin/env python3
# Fix Dashboard.jsx: replace numeric appt.id labels with appointment_id (APMT... format)
# falling back to #id only when appointment_id is missing (old records)

fpath = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'

with open(fpath, 'r', encoding='utf-8') as f:
    src = f.read()

changes = [
    # 1. Upcoming section – "Appt #{appt.id}"
    (
        "                        <Typography variant=\"caption\" color=\"text.disabled\" sx={{ fontFamily: 'monospace' }}>\n"
        "                          Appt #{appt.id}\n"
        "                        </Typography>",

        "                        <Typography variant=\"caption\" color=\"text.disabled\" sx={{ fontFamily: 'monospace' }}>\n"
        "                          {appt.appointment_id || `#${appt.id}`}\n"
        "                        </Typography>",
    ),
    # 2. Notifications section – "#{appt.id}" in caption
    (
        "                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''} \xb7 #{appt.id} \xb7 {appt.status || 'Scheduled'}",

        "                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''} \xb7 {appt.appointment_id || `#${appt.id}`} \xb7 {appt.status || 'Scheduled'}",
    ),
    # 3. Past Appointments section – "#{appt.id}" inline
    (
        "                            <Typography variant=\"caption\" color=\"text.disabled\" sx={{ fontFamily: 'monospace', flexShrink: 0 }}>\n"
        "                              #{appt.id}\n"
        "                            </Typography>",

        "                            <Typography variant=\"caption\" color=\"text.disabled\" sx={{ fontFamily: 'monospace', flexShrink: 0 }}>\n"
        "                              {appt.appointment_id || `#${appt.id}`}\n"
        "                            </Typography>",
    ),
]

for old, new in changes:
    if old in src:
        src = src.replace(old, new, 1)
        print('OK:', repr(old[:60]))
    else:
        print('MISS:', repr(old[:60]))

with open(fpath, 'w', encoding='utf-8') as f:
    f.write(src)

print('\nDone.')
