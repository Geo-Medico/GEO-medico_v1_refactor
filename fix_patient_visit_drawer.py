#!/usr/bin/env python3
# Fix: auto-select effect should only open the visit drawer for doctors.
# Patients should just have status filter set so the appointment is visible.

fpath = '/opt/healthcare/frontend/src/pages/Appointments.jsx'

old = """    // Auto-select a specific appointment when ?apptId= is in the URL
    useEffect(() => {
      const targetId = searchParams.get('apptId');
      if (!targetId || appointments.length === 0) return;
      // Switch to 'all' so past/completed/served appointments are not filtered out
      setStatusFilter('all');
      const target = appointments.find((a) => String(a.id) === String(targetId));
      if (target) setSelectedAppointment(target);
    }, [appointments, searchParams]);"""

new = """    // Auto-select a specific appointment when ?apptId= is in the URL
    useEffect(() => {
      const targetId = searchParams.get('apptId');
      if (!targetId || appointments.length === 0) return;
      // Switch to 'all' so past/completed/served appointments are not filtered out
      setStatusFilter('all');
      // Only open the visit drawer for doctors; patients just need the filter cleared
      if (isDoctor) {
        const target = appointments.find((a) => String(a.id) === String(targetId));
        if (target) setSelectedAppointment(target);
      }
    }, [appointments, searchParams]);"""

with open(fpath, 'r', encoding='utf-8') as f:
    src = f.read()

if old in src:
    src = src.replace(old, new, 1)
    with open(fpath, 'w', encoding='utf-8') as f:
        f.write(src)
    print('OK')
else:
    print('MISS - text not found')
