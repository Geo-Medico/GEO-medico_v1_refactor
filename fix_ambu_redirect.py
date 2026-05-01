#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Login.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

OLD = "  // persona-specific pages\n  if (persona === 'doctor') return <DoctorPartner />;\n  if (persona === 'patient') return <PatientPartner />;\n  if (persona === 'lab') return <LabPartner />;"
NEW = "  // persona-specific pages\n  if (persona === 'ambulance') { window.location.replace('https://geomedico.com/ambulance/login'); return null; }\n  if (persona === 'doctor') return <DoctorPartner />;\n  if (persona === 'patient') return <PatientPartner />;\n  if (persona === 'lab') return <LabPartner />;"

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    print('OK')
else:
    print('MISS')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
