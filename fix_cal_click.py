#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Make patient dashboard calendar dates clickable:
1. Add selectedCalDay state
2. Make each weekday cell clickable (highlight selected)
3. Filter displayed appointments by selected day
4. Show "View All" link to jump to full appointments page
"""

FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# ── 1. Add selectedCalDay state right after appointments state ────────────
OLD_STATE = "  const [appointments, setAppointments] = useState([]);\n  const [enrollments, setEnrollments] = useState([]);"
NEW_STATE = (
    "  const [appointments, setAppointments] = useState([]);\n"
    "  const [selectedCalDay, setSelectedCalDay] = useState(null); // null = show all upcoming\n"
    "  const [enrollments, setEnrollments] = useState([]);"
)
# Only patch inside PatientDashboard (second occurrence)
idx = src.find('const PatientDashboard')
if idx == -1:
    print('MISS: PatientDashboard not found')
else:
    patch_region = src[idx:]
    if OLD_STATE in patch_region:
        patch_region = patch_region.replace(OLD_STATE, NEW_STATE, 1)
        src = src[:idx] + patch_region
        print('OK: selectedCalDay state added')
    else:
        print('MISS: appointments state')

# ── 2. Make calendar days clickable + highlight selected day ──────────────
OLD_CAL = """            {weekDays.map((day, i) => {
                const isT = isToday(day);
                const hasAppt = hasApptOnDay(day);
                return (
                  <Box
                    key={i}
                    sx={{
                      flex: '1 0 40px',
                      minWidth: 40,
                      textAlign: 'center',
                      p: 1,
                      borderRadius: 2.5,
                      bgcolor: isT ? 'primary.main' : 'grey.100',
                      color: isT ? 'white' : 'text.secondary',
                    }}
                  >
                    <Typography variant="caption" display="block" fontWeight={600}>{format(day, 'EEE')}</Typography>
                    <Typography variant="body2" fontWeight={700}>{format(day, 'd')}</Typography>
                    {hasAppt && (
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: isT ? 'white' : 'primary.main', mx: 'auto', mt: 0.5 }} />
                    )}
                  </Box>
                );
              })}"""

NEW_CAL = """            {weekDays.map((day, i) => {
                const isT = isToday(day);
                const hasAppt = hasApptOnDay(day);
                const isSel = selectedCalDay && format(day, 'yyyy-MM-dd') === format(selectedCalDay, 'yyyy-MM-dd');
                return (
                  <Box
                    key={i}
                    onClick={() => setSelectedCalDay(isSel ? null : day)}
                    sx={{
                      flex: '1 0 40px',
                      minWidth: 40,
                      textAlign: 'center',
                      p: 1,
                      borderRadius: 2.5,
                      cursor: 'pointer',
                      bgcolor: isSel ? 'primary.dark' : isT ? 'primary.main' : 'grey.100',
                      color: isSel || isT ? 'white' : 'text.secondary',
                      border: isSel ? '2px solid' : '2px solid transparent',
                      borderColor: isSel ? 'primary.light' : 'transparent',
                      transition: 'all 0.18s',
                      '&:hover': { bgcolor: isSel ? 'primary.dark' : isT ? 'primary.main' : 'grey.200', transform: 'scale(1.05)' },
                    }}
                  >
                    <Typography variant="caption" display="block" fontWeight={600}>{format(day, 'EEE')}</Typography>
                    <Typography variant="body2" fontWeight={700}>{format(day, 'd')}</Typography>
                    {hasAppt && (
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: isSel || isT ? 'white' : 'primary.main', mx: 'auto', mt: 0.5 }} />
                    )}
                  </Box>
                );
              })}"""

if OLD_CAL in src:
    src = src.replace(OLD_CAL, NEW_CAL, 1)
    print('OK: calendar days clickable')
else:
    print('MISS: calendar map block')

# ── 3. Filter appointments by selectedCalDay + add header + "View All" ────
OLD_UPCOMING_HEADER = """            {/* Upcoming cards */}
            {upcomingAppts.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>{t('pt.dash.noUpcomingAppts')}</Typography>
            ) : (
              <Stack spacing={1.5}>
                {upcomingAppts.map((appt) => {"""

NEW_UPCOMING_HEADER = """            {/* Appointments header with label + View All */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {selectedCalDay ? format(selectedCalDay, 'EEE, dd MMM') : 'Upcoming'}
              </Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/appointments')}
                sx={{ textTransform: 'none', fontSize: '0.72rem' }}>
                View All
              </Button>
            </Box>

            {/* Upcoming cards filtered by selected day */}
            {(() => {
              const displayAppts = selectedCalDay
                ? appointments.filter((a) => {
                    const d = a.appointment_date || a.scheduled_date || a.date;
                    if (!d) return false;
                    try { return format(parseISO(d), 'yyyy-MM-dd') === format(selectedCalDay, 'yyyy-MM-dd'); } catch { return false; }
                  })
                : upcomingAppts;
              return displayAppts.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  {selectedCalDay ? `No appointments on ${format(selectedCalDay, 'dd MMM yyyy')}` : t('pt.dash.noUpcomingAppts')}
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {displayAppts.map((appt) => {"""

NEW_UPCOMING_CLOSE = """                  })}
                </Stack>
              );
            })()}"""

OLD_UPCOMING_CLOSE = """                })}
              </Stack>
            )}"""

if OLD_UPCOMING_HEADER in src:
    src = src.replace(OLD_UPCOMING_HEADER, NEW_UPCOMING_HEADER, 1)
    print('OK: appointments header replaced')
else:
    print('MISS: upcoming header')

# Need to also close the IIFE — find the closing of the upcomingAppts.map block
# and replace the old closing with the new one
# Be careful: only the first occurrence after the UPCOMING_HEADER replacement
if OLD_UPCOMING_CLOSE in src:
    src = src.replace(OLD_UPCOMING_CLOSE, NEW_UPCOMING_CLOSE, 1)
    print('OK: appointments close replaced')
else:
    print('MISS: upcoming close')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('\nDone.')
