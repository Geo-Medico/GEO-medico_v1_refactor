#!/usr/bin/env python3
# Fix: appointment table (patient view) shows "Provider" fallback instead of doctor_name
# Use appointment.doctor_name directly before falling back to provider lookup

FPATH = '/opt/healthcare/frontend/src/pages/Appointments.jsx'

OLD = (
    '                            <TableCell>\n'
    '                              <Stack spacing={0.25}>\n'
    '                                <Typography variant="body2">{getProviderDisplayName(appointment)}</Typography>'
)
NEW = (
    '                            <TableCell>\n'
    '                              <Stack spacing={0.25}>\n'
    '                                <Typography variant="body2">{appointment.doctor_name || appointment.doctorName || getProviderDisplayName(appointment)}</Typography>'
)

with open(FPATH, 'r', encoding='utf-8') as f:
    src = f.read()

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    with open(FPATH, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK: doctor_name fix applied')
else:
    print('MISS')
