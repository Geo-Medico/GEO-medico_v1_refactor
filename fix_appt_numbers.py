#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Patch Dashboard.jsx:
1. Upcoming appointments: make card clickable, add Appt #id label, stop propagation on chat/video buttons
2. Past Appointments: add Appt #id label
3. Notifications: add #id to caption line
"""

fpath = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'

with open(fpath, 'r', encoding='utf-8') as f:
    src = f.read()

changes = []

# ── 1. Upcoming: make outer Box clickable ─────────────────────────────────────
old1 = (
    '                    <Box\n'
    '                      key={appt.id}\n'
    '                      sx={{ display: \'flex\', alignItems: \'center\', gap: 1.5, p: 1.5, borderRadius: 2.5, border: \'1px solid\', borderColor: \'grey.200\' }}\n'
    '                    >'
)
new1 = (
    '                    <Box\n'
    '                      key={appt.id}\n'
    '                      onClick={() => navigate(`/appointments?apptId=${appt.id}`)}\n'
    '                      sx={{ display: \'flex\', alignItems: \'center\', gap: 1.5, p: 1.5, borderRadius: 2.5, border: \'1px solid\', borderColor: \'grey.200\', cursor: \'pointer\', \'&:hover\': { borderColor: \'primary.light\', bgcolor: \'#f5f7ff\' } }}\n'
    '                    >'
)
changes.append(('Upcoming Box clickable', old1, new1))

# ── 2. Upcoming: add Appt #id below the date line ────────────────────────────
old2 = (
    '                        <Typography variant="caption" color="primary" fontWeight={600}>\n'
    '                          {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy, HH:mm\') : \'Date TBD\'}\n'
    '                        </Typography>\n'
    '                      </Box>\n'
    '                      <Stack direction="row" spacing={0.75} flexShrink={0}>'
)
new2 = (
    '                        <Typography variant="caption" color="primary" fontWeight={600}>\n'
    '                          {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy, HH:mm\') : \'Date TBD\'}\n'
    '                        </Typography>\n'
    '                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: \'monospace\' }}>\n'
    '                          Appt #{appt.id}\n'
    '                        </Typography>\n'
    '                      </Box>\n'
    '                      <Stack direction="row" spacing={0.75} flexShrink={0}>'
)
changes.append(('Upcoming Appt #id label', old2, new2))

# ── 3. Upcoming: stop propagation on chat icon button ────────────────────────
old3 = '                          <IconButton size="small" onClick={() => setChatAppt(appt)}\n                            sx={{ bgcolor: unreadCounts[appt.id] ? \'#fdecea\' : \'#e3f2fd\', color: unreadCounts[appt.id] ? \'#e17055\' : \'primary.main\', borderRadius: 2 }}>'
new3 = '                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setChatAppt(appt); }}\n                            sx={{ bgcolor: unreadCounts[appt.id] ? \'#fdecea\' : \'#e3f2fd\', color: unreadCounts[appt.id] ? \'#e17055\' : \'primary.main\', borderRadius: 2 }}>'
changes.append(('Upcoming chat stopPropagation', old3, new3))

# ── 4. Upcoming: stop propagation on video icon button ───────────────────────
old4 = '                        <Tooltip title="Video Attend">\n                          <IconButton size="small" sx={{ bgcolor: \'#e8f5e9\', color: \'success.main\', borderRadius: 2 }}>\n                            <VideocamIcon fontSize="small" />\n                          </IconButton>'
new4 = '                        <Tooltip title="Video Attend">\n                          <IconButton size="small" onClick={(e) => e.stopPropagation()} sx={{ bgcolor: \'#e8f5e9\', color: \'success.main\', borderRadius: 2 }}>\n                            <VideocamIcon fontSize="small" />\n                          </IconButton>'
changes.append(('Upcoming video stopPropagation', old4, new4))

# ── 5. Past Appointments: add Appt #id above the status chip ─────────────────
old5 = (
    '                        <Box minWidth={0} flex={1}>\n'
    '                          <Typography variant="body2" fontWeight={700} noWrap>\n'
    '                            {appt.doctor_name || appt.doctorName || \'Doctor\'}\n'
    '                          </Typography>\n'
    '                          <Typography variant="caption" color="text.secondary" display="block">\n'
    '                            {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy\') : \'\'}\n'
    '                          </Typography>'
)
new5 = (
    '                        <Box minWidth={0} flex={1}>\n'
    '                          <Box sx={{ display: \'flex\', alignItems: \'center\', gap: 0.75 }}>\n'
    '                            <Typography variant="body2" fontWeight={700} noWrap>\n'
    '                              {appt.doctor_name || appt.doctorName || \'Doctor\'}\n'
    '                            </Typography>\n'
    '                            <Typography variant="caption" color="text.disabled" sx={{ fontFamily: \'monospace\', flexShrink: 0 }}>\n'
    '                              #{appt.id}\n'
    '                            </Typography>\n'
    '                          </Box>\n'
    '                          <Typography variant="caption" color="text.secondary" display="block">\n'
    '                            {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy\') : \'\'}\n'
    '                          </Typography>'
)
changes.append(('Past Appts #id label', old5, new5))

# ── 6. Notifications: add #id to caption ─────────────────────────────────────
old6 = (
    '                        <Typography variant="caption" color="text.secondary">\n'
    '                          {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy\') : \'\'} \xb7 {appt.status || \'Scheduled\'}\n'
    '                        </Typography>'
)
new6 = (
    '                        <Typography variant="caption" color="text.secondary">\n'
    '                          {apptDate ? format(parseISO(apptDate), \'dd MMM yyyy\') : \'\'} \xb7 #{appt.id} \xb7 {appt.status || \'Scheduled\'}\n'
    '                        </Typography>'
)
changes.append(('Notifications #id in caption', old6, new6))

# Apply all changes
for label, old, new in changes:
    if old in src:
        src = src.replace(old, new, 1)
        print(f'OK : {label}')
    else:
        print(f'MISS: {label}')

with open(fpath, 'w', encoding='utf-8') as f:
    f.write(src)

print('\nDone.')
