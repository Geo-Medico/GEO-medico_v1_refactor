#!/usr/bin/env python3
# Fix 1: add display="block" to APMT id Typography in Upcoming section (Dashboard.jsx)
# Fix 2: change "Provider:" label to "Doctor:" in appointment detail drawer (Appointments.jsx)

import sys

fixes = [
    (
        '/opt/healthcare/frontend/src/pages/Dashboard.jsx',
        '                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: \'monospace\' }}>\n'
        '                          {appt.appointment_id || `#${appt.id}`}\n'
        '                        </Typography>',

        '                        <Typography variant="caption" color="text.disabled" display="block" sx={{ fontFamily: \'monospace\', mt: 0.25 }}>\n'
        '                          {appt.appointment_id || `#${appt.id}`}\n'
        '                        </Typography>',
    ),
    (
        '/opt/healthcare/frontend/src/pages/Appointments.jsx',
        '                                <strong>Provider:</strong> {getProviderDisplayName(appointment)}',
        '                                <strong>Doctor:</strong> {appointment.doctor_name || appointment.doctorName || getProviderDisplayName(appointment)}',
    ),
]

for fpath, old, new in fixes:
    with open(fpath, 'r', encoding='utf-8') as f:
        src = f.read()
    if old in src:
        src = src.replace(old, new, 1)
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(src)
        print(f'OK  : {fpath.split("/")[-1]}')
    else:
        print(f'MISS: {fpath.split("/")[-1]}')
        print('  searched for:', repr(old[:80]))

print('\nDone.')
