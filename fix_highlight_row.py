#!/usr/bin/env python3
# Patch Appointments.jsx:
# 1. Add highlightedApptId state + rowRefs map
# 2. apptId effect: set highlight + scroll into view for patients
# 3. TableRow: add ref + highlight background

fpath = '/opt/healthcare/frontend/src/pages/Appointments.jsx'

with open(fpath, 'r', encoding='utf-8') as f:
    src = f.read()

changes = []

# ── 1. Add state + ref after selectedAppointment state ───────────────────────
old1 = (
    '    const [selectedAppointment, setSelectedAppointment] = useState(null);\n'
    '    const [vitals, setVitals] = useState({ bp: \'\', hr: \'\', spo2: \'\', temp: \'\', weight: \'\', height: \'\' });'
)
new1 = (
    '    const [selectedAppointment, setSelectedAppointment] = useState(null);\n'
    '    const [highlightedApptId, setHighlightedApptId] = useState(null);\n'
    '    const highlightRowRefs = useRef({});\n'
    '    const [vitals, setVitals] = useState({ bp: \'\', hr: \'\', spo2: \'\', temp: \'\', weight: \'\', height: \'\' });'
)
changes.append(('add highlightedApptId state + rowRefs', old1, new1))

# ── 2. Update apptId effect to set highlight + scroll ────────────────────────
old2 = (
    '    // Auto-select a specific appointment when ?apptId= is in the URL\n'
    '    useEffect(() => {\n'
    '      const targetId = searchParams.get(\'apptId\');\n'
    '      if (!targetId || appointments.length === 0) return;\n'
    '      // Switch to \'all\' so past/completed/served appointments are not filtered out\n'
    '      setStatusFilter(\'all\');\n'
    '      // Only open the visit drawer for doctors; patients just need the filter cleared\n'
    '      if (isDoctor) {\n'
    '        const target = appointments.find((a) => String(a.id) === String(targetId));\n'
    '        if (target) setSelectedAppointment(target);\n'
    '      }\n'
    '    }, [appointments, searchParams]);'
)
new2 = (
    '    // Auto-select a specific appointment when ?apptId= is in the URL\n'
    '    useEffect(() => {\n'
    '      const targetId = searchParams.get(\'apptId\');\n'
    '      if (!targetId || appointments.length === 0) return;\n'
    '      // Switch to \'all\' so past/completed/served appointments are not filtered out\n'
    '      setStatusFilter(\'all\');\n'
    '      // Only open the visit drawer for doctors; patients just need the filter cleared\n'
    '      if (isDoctor) {\n'
    '        const target = appointments.find((a) => String(a.id) === String(targetId));\n'
    '        if (target) setSelectedAppointment(target);\n'
    '      } else {\n'
    '        // For patients: highlight the row and scroll it into view\n'
    '        setHighlightedApptId(targetId);\n'
    '        setTimeout(() => {\n'
    '          const el = highlightRowRefs.current[targetId];\n'
    '          if (el) el.scrollIntoView({ behavior: \'smooth\', block: \'center\' });\n'
    '        }, 150);\n'
    '        // Clear highlight after 3 seconds\n'
    '        setTimeout(() => setHighlightedApptId(null), 3500);\n'
    '      }\n'
    '    }, [appointments, searchParams]);'
)
changes.append(('update apptId effect with highlight+scroll', old2, new2))

# ── 3. TableRow: add ref + conditional highlight style ───────────────────────
old3 = (
    '                      {filteredAppointments.map((appointment) => (\n'
    '                        <TableRow key={appointment.id}>\n'
    '                          <TableCell>\n'
    '                            <Typography variant="body2" fontWeight={700} sx={{ color: \'#1565c0\', fontFamily: \'monospace\', fontSize: \'0.78rem\', letterSpacing: 0 }}>'
)
new3 = (
    '                      {filteredAppointments.map((appointment) => {\n'
    '                        const isHighlighted = String(highlightedApptId) === String(appointment.id);\n'
    '                        return (\n'
    '                        <TableRow\n'
    '                          key={appointment.id}\n'
    '                          ref={(el) => { highlightRowRefs.current[appointment.id] = el; }}\n'
    '                          sx={isHighlighted ? {\n'
    '                            bgcolor: \'#fff8e1\',\n'
    '                            outline: \'2px solid #f59e0b\',\n'
    '                            outlineOffset: \'-2px\',\n'
    '                            transition: \'background 0.4s\',\n'
    '                          } : { transition: \'background 0.4s\' }}\n'
    '                        >\n'
    '                          <TableCell>\n'
    '                            <Typography variant="body2" fontWeight={700} sx={{ color: \'#1565c0\', fontFamily: \'monospace\', fontSize: \'0.78rem\', letterSpacing: 0 }}>'
)
changes.append(('TableRow add ref + highlight style', old3, new3))

# ── 4. Close the map arrow function (was `=>` returning JSX, now needs `})`  ─
# Find the end of the filteredAppointments.map — it ends with </TableRow> ))
# We changed `(appointment) => (` to `(appointment) => {  return (` so we need
# to add a closing `); }` before the closing `)}` of the map.
# The closing is: `                        </TableRow>\n                      ))}`
old4 = (
    '                        </TableRow>\n'
    '                      ))}\n'
    '                    </TableBody>'
)
new4 = (
    '                        </TableRow>\n'
    '                        );\n'
    '                      })}\n'
    '                    </TableBody>'
)
changes.append(('close map arrow function body', old4, new4))

# ── Apply ────────────────────────────────────────────────────────────────────
for label, old, new in changes:
    if old in src:
        src = src.replace(old, new, 1)
        print(f'OK  : {label}')
    else:
        print(f'MISS: {label}')

with open(fpath, 'w', encoding='utf-8') as f:
    f.write(src)

print('\nDone.')
