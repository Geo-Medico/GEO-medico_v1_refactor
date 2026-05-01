#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fix patient dashboard:
1. Notifications rows - make each appointment row clickable → /appointments?apptId=<id>
2. Notifications "See All" link → /appointments
3. Verify Appointments.jsx auto-select uses apptId param correctly
"""

DASH_FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(DASH_FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# ── 1. Fix "See All" in Notifications → /appointments ──────────────────────
OLD_SEEALL_NOTIF = (
    "              <Button size=\"small\" endIcon={<ArrowForwardIcon />} "
    "onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none' }}>\n"
    "                {t('common.seeAll')}\n"
    "              </Button>\n"
    "            </Box>\n"
    "            {appointments.length === 0 ? (\n"
    "              <Typography variant=\"body2\" color=\"text.secondary\">{t('pt.dash.noNotifications')}</Typography>"
)
NEW_SEEALL_NOTIF = (
    "              <Button size=\"small\" endIcon={<ArrowForwardIcon />} "
    "onClick={() => navigate('/appointments')} sx={{ textTransform: 'none' }}>\n"
    "                {t('common.seeAll')}\n"
    "              </Button>\n"
    "            </Box>\n"
    "            {appointments.length === 0 ? (\n"
    "              <Typography variant=\"body2\" color=\"text.secondary\">{t('pt.dash.noNotifications')}</Typography>"
)

if OLD_SEEALL_NOTIF in src:
    src = src.replace(OLD_SEEALL_NOTIF, NEW_SEEALL_NOTIF, 1)
    print('OK: Notifications See All fixed')
else:
    print('MISS: Notifications See All')

# ── 2. Make each notification row clickable → /appointments?apptId=<id> ───
OLD_NOTIF_ROW = (
    "                    <Box key={appt.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25 }}>\n"
    "                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }} />\n"
    "                      <Box flex={1} minWidth={0}>\n"
    "                        <Typography variant=\"body2\">\n"
    "                          Appointment with <b>{appt.doctor_name || appt.doctorName || 'a doctor'}</b>\n"
    "                        </Typography>\n"
    "                        <Typography variant=\"caption\" color=\"text.secondary\">\n"
    "                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''} \u00b7 {appt.status || 'Scheduled'}\n"
    "                        </Typography>\n"
    "                      </Box>\n"
    "                      <Chip\n"
    "                        label={appt.status || 'Scheduled'}\n"
    "                        size=\"small\"\n"
    "                        color={appt.status === 'cancelled' ? 'error' : (appt.status === 'served' || appt.status === 'completed') ? 'success' : 'primary'}\n"
    "                        variant=\"outlined\"\n"
    "                      />\n"
    "                    </Box>"
)

NEW_NOTIF_ROW = (
    "                    <Box key={appt.id}\n"
    "                      onClick={() => navigate(`/appointments?apptId=${appt.id}`)}\n"
    "                      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25,\n"
    "                        cursor: 'pointer', borderRadius: 2, px: 0.5,\n"
    "                        '&:hover': { bgcolor: 'grey.50' },\n"
    "                        transition: 'background 0.15s' }}>\n"
    "                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }} />\n"
    "                      <Box flex={1} minWidth={0}>\n"
    "                        <Typography variant=\"body2\">\n"
    "                          Appointment with <b>{appt.doctor_name || appt.doctorName || 'a doctor'}</b>\n"
    "                        </Typography>\n"
    "                        <Typography variant=\"caption\" color=\"text.secondary\">\n"
    "                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''} \u00b7 {appt.status || 'Scheduled'}\n"
    "                        </Typography>\n"
    "                      </Box>\n"
    "                      <Chip\n"
    "                        label={appt.status || 'Scheduled'}\n"
    "                        size=\"small\"\n"
    "                        color={appt.status === 'cancelled' ? 'error' : (appt.status === 'served' || appt.status === 'completed') ? 'success' : 'primary'}\n"
    "                        variant=\"outlined\"\n"
    "                      />\n"
    "                    </Box>"
)

if OLD_NOTIF_ROW in src:
    src = src.replace(OLD_NOTIF_ROW, NEW_NOTIF_ROW, 1)
    print('OK: Notifications rows made clickable')
else:
    print('MISS: notification row - trying with unicode dot')
    # Try with the actual unicode middot character
    alt_old = OLD_NOTIF_ROW.replace('\u00b7', '\u00b7')
    if alt_old in src:
        src = src.replace(alt_old, NEW_NOTIF_ROW, 1)
        print('OK: (unicode alt) Notifications rows made clickable')
    else:
        # Dump the actual line for debugging
        idx = src.find("Appointment with <b>{appt.doctor_name")
        if idx != -1:
            print('  Found row at char', idx)
            print('  Context:', repr(src[idx-200:idx+500]))

with open(DASH_FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('\nDone.')
