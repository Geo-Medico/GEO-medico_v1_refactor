#!/usr/bin/env python3
# Remove reconcilePastAppointments function and its call site from Appointments.jsx.
# The autoNoShow scheduler already handles past appointments (no-show after 10 min).
# Only the doctor should explicitly mark an appointment served from the visit panel.

fpath = '/opt/healthcare/frontend/src/pages/Appointments.jsx'

with open(fpath, 'r', encoding='utf-8') as f:
    src = f.read()

# Remove the function definition
old_fn = (
    "\n    const reconcilePastAppointments = async (list) => {\n"
    "      const now = new Date();\n"
    "      const past = list.filter((appt) => appt.status === 'scheduled' && new Date(appt.appointment_date) < now);\n"
    "      if (!past.length) return;\n"
    "      for (const appt of past) {\n"
    "        const newStatus = 'served';\n"
    "        try {\n"
    "          await api.put(`/appointments/${appt.id}`, { status: newStatus, servedAt: new Date().toISOString() });\n"
    "          setAppointments((prev) => prev.map((a) => (a.id === appt.id ? { ...a, status: newStatus } : a)));\n"
    "        } catch (err) {\n"
    "          console.warn('Could not auto-update appointment status', appt.id, err?.response?.status);\n"
    "        }\n"
    "      }\n"
    "    };\n"
)

# Remove the call site
old_call = "        await reconcilePastAppointments(apptList);\n"

found_fn   = old_fn in src
found_call = old_call in src

if found_fn:
    src = src.replace(old_fn, '\n', 1)
    print('OK: removed reconcilePastAppointments function')
else:
    print('MISS: function not found')

if found_call:
    src = src.replace(old_call, '', 1)
    print('OK: removed reconcilePastAppointments call')
else:
    print('MISS: call site not found')

with open(fpath, 'w', encoding='utf-8') as f:
    f.write(src)

print('Done.')
