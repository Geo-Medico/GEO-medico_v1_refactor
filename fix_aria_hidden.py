#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fix aria-hidden + focus accessibility warning across all MUI Drawer usages.
The fix: blur the currently focused element before the drawer closes,
so MUI can safely set aria-hidden without a focused descendant inside.
"""

FIXES = [
    # (file, old, new)
    (
        '/opt/healthcare/frontend/src/components/AppointmentChat.jsx',
        '    <Drawer\n      anchor="right"\n      open={open}\n      onClose={onClose}\n      disableEnforceFocus',
        '    <Drawer\n      anchor="right"\n      open={open}\n      onClose={() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); onClose(); }}\n      disableEnforceFocus',
    ),
    (
        '/opt/healthcare/frontend/src/components/Navigation.jsx',
        '<Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>',
        '<Drawer anchor="left" open={drawerOpen} onClose={() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); setDrawerOpen(false); }}>',
    ),
    (
        '/opt/healthcare/frontend/src/pages/DepartmentAppointments.jsx',
        '<Drawer anchor="right" open={patientPanelOpen} onClose={() => setPatientPanelOpen(false)} disableEnforceFocus>',
        '<Drawer anchor="right" open={patientPanelOpen} onClose={() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); setPatientPanelOpen(false); }} disableEnforceFocus>',
    ),
    (
        '/opt/healthcare/frontend/src/pages/DepartmentAppointments.jsx',
        '<Drawer anchor="right" open={Boolean(visitAppt)} onClose={closeVisit} disableEnforceFocus>',
        '<Drawer anchor="right" open={Boolean(visitAppt)} onClose={() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); closeVisit(); }} disableEnforceFocus>',
    ),
    (
        '/opt/healthcare/frontend/src/pages/Appointments.jsx',
        '<Drawer anchor="right" open={Boolean(selectedAppointment)} onClose={closeVisit} disableEnforceFocus>',
        '<Drawer anchor="right" open={Boolean(selectedAppointment)} onClose={() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); closeVisit(); }} disableEnforceFocus>',
    ),
]

for fpath, old, new in FIXES:
    try:
        with open(fpath, 'r', encoding='utf-8') as f:
            src = f.read()
        if old in src:
            src = src.replace(old, new, 1)
            with open(fpath, 'w', encoding='utf-8') as f:
                f.write(src)
            print(f'OK: {fpath.split("/")[-1]}')
        else:
            print(f'MISS: {fpath.split("/")[-1]}')
    except Exception as e:
        print(f'ERROR {fpath.split("/")[-1]}: {e}')

print('\nDone.')
