#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fix Appointments.jsx auto-select to:
1. Switch statusFilter to 'all' when ?apptId= is present (so past/completed are visible)
2. Remove the selectedAppointment guard so navigating twice works
"""

FILE = '/opt/healthcare/frontend/src/pages/Appointments.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

OLD_EFFECT = (
    "    // Auto-select a specific appointment when ?apptId= is in the URL\n"
    "    useEffect(() => {\n"
    "      const targetId = searchParams.get('apptId');\n"
    "      if (!targetId || appointments.length === 0 || selectedAppointment) return;\n"
    "      const target = appointments.find((a) => String(a.id) === String(targetId));\n"
    "      if (target) setSelectedAppointment(target);\n"
    "    }, [appointments, searchParams]);"
)

NEW_EFFECT = (
    "    // Auto-select a specific appointment when ?apptId= is in the URL\n"
    "    useEffect(() => {\n"
    "      const targetId = searchParams.get('apptId');\n"
    "      if (!targetId || appointments.length === 0) return;\n"
    "      // Switch to 'all' so past/completed/served appointments are not filtered out\n"
    "      setStatusFilter('all');\n"
    "      const target = appointments.find((a) => String(a.id) === String(targetId));\n"
    "      if (target) setSelectedAppointment(target);\n"
    "    }, [appointments, searchParams]);"
)

if OLD_EFFECT in src:
    src = src.replace(OLD_EFFECT, NEW_EFFECT, 1)
    print('OK: auto-select effect updated (switches to all + removes guard)')
else:
    print('MISS: auto-select effect')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done.')
