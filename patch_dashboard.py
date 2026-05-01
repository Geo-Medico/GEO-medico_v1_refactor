#!/usr/bin/env python3
"""
Patch Dashboard.jsx PatientDashboard to use i18n t() for all hardcoded UI strings.
"""

FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# Track changes
changes = 0

def replace_exact(content, old, new, label=''):
    global changes
    if old not in content:
        print(f'  MISS: {label or old[:60]}')
        return content
    result = content.replace(old, new, 1)
    changes += 1
    print(f'  OK:   {label or old[:60]}')
    return result

# 1. Add const { t } = useTranslation(); to PatientDashboard
content = replace_exact(content,
    'const PatientDashboard = ({ user }) => {\n  const navigate = useNavigate();\n  const [appointments',
    'const PatientDashboard = ({ user }) => {\n  const navigate = useNavigate();\n  const { t } = useTranslation();\n  const [appointments',
    'add t() to PatientDashboard'
)

# 2. Sidebar items array - replace all labels at once
content = replace_exact(content,
    "{ icon: <EventIcon fontSize=\"small\" />,          label: 'My Appointments', path: '/appointments'    },",
    "{ icon: <EventIcon fontSize=\"small\" />,          label: t('pt.dash.myAppointments'), path: '/appointments'    },",
    'My Appointments'
)
content = replace_exact(content,
    "{ icon: <FavoriteBorderIcon fontSize=\"small\" />, label: 'Favourites',    path: '/providers'       },",
    "{ icon: <FavoriteBorderIcon fontSize=\"small\" />, label: t('pt.dash.favourites'), path: '/providers'       },",
    'Favourites'
)
content = replace_exact(content,
    "{ icon: <DescriptionIcon fontSize=\"small\" />,    label: 'Medical Records',path: '/records'         },",
    "{ icon: <DescriptionIcon fontSize=\"small\" />,    label: t('pt.dash.medicalRecords'), path: '/records'         },",
    'Medical Records'
)
content = replace_exact(content,
    "{ icon: <ScienceIcon fontSize=\"small\" />,        label: 'Lab Tests',      path: '/lab-consent'     },",
    "{ icon: <ScienceIcon fontSize=\"small\" />,        label: t('pt.dash.labTests'), path: '/lab-consent'     },",
    'Lab Tests'
)
content = replace_exact(content,
    "{ icon: <PaymentIcon fontSize=\"small\" />,        label: 'Invoices',       path: '/billing'         },",
    "{ icon: <PaymentIcon fontSize=\"small\" />,        label: t('pt.dash.invoices'), path: '/billing'         },",
    'Invoices'
)
content = replace_exact(content,
    "{ icon: <MonitorHeartIcon fontSize=\"small\" />,   label: 'Vitals',         path: '/vitals'          },",
    "{ icon: <MonitorHeartIcon fontSize=\"small\" />,   label: t('pt.dash.vitals'), path: '/vitals'          },",
    'Vitals'
)
content = replace_exact(content,
    "{ icon: <LocalPharmacyIcon fontSize=\"small\" />,  label: 'Prescriptions',  path: '/prescriptions'   },",
    "{ icon: <LocalPharmacyIcon fontSize=\"small\" />,  label: t('pt.dash.prescriptions'), path: '/prescriptions'   },",
    'Prescriptions'
)
content = replace_exact(content,
    "{ icon: <CardMembershipIcon fontSize=\"small\" />, label: 'Care Plans',     path: `/patient/${user.id}/careplan` },",
    "{ icon: <CardMembershipIcon fontSize=\"small\" />, label: t('pt.dash.carePlans'), path: `/patient/${user.id}/careplan` },",
    'Care Plans'
)

# 3. Upload Document button
content = replace_exact(content,
    '>\n              Upload Document\n            </Button>',
    '>\n              {t(\'pt.dash.uploadDoc\')}\n            </Button>',
    'Upload Document'
)

# 4. Book a new Appointment
content = replace_exact(content,
    '>\n              Book a new Appointment\n            </Button>',
    '>\n              {t(\'pt.dash.bookAppt\')}\n            </Button>',
    'Book a new Appointment'
)

# 5. Health Records header
content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Health Records</Typography>',
    '<Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>{t(\'pt.dash.healthRecords\')}</Typography>',
    'Health Records'
)

# 6. Appointments section header + View All
content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700}>Appointments</Typography>\n              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: \'none\' }}>\n                View All\n              </Button>',
    "{t('pt.dash.appointments')}</Typography>\n              <Button size=\"small\" endIcon={<ArrowForwardIcon />} onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none' }}>\n                {t('common.viewAll')}\n              </Button>",
    'Appointments header + View All'
)

# Try more targeted replacements if the above misses
content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700}>Appointments</Typography>',
    "<Typography variant=\"h6\" fontWeight={700}>{t('pt.dash.appointments')}</Typography>",
    'Appointments section header'
)

# 7. Care Plan Subscriptions
content = replace_exact(content,
    '>                  Care Plan Subscriptions\n                </Typography>',
    ">{t('pt.dash.carePlanSubs')}\n                </Typography>",
    'Care Plan Subscriptions'
)

# 8. No upcoming appointments
content = replace_exact(content,
    '>No upcoming appointments</Typography>',
    ">{t('pt.dash.noUpcomingAppts')}</Typography>",
    'No upcoming appointments'
)

# 9. Notifications header + See All
content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700}>Notifications</Typography>\n              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: \'none\' }}>\n                See All\n              </Button>',
    "{t('pt.dash.notifications')}</Typography>\n              <Button size=\"small\" endIcon={<ArrowForwardIcon />} onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none' }}>\n                {t('common.seeAll')}\n              </Button>",
    'Notifications header + See All'
)

content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700}>Notifications</Typography>',
    "<Typography variant=\"h6\" fontWeight={700}>{t('pt.dash.notifications')}</Typography>",
    'Notifications header'
)

# 10. No notifications
content = replace_exact(content,
    '>No notifications</Typography>',
    ">{t('pt.dash.noNotifications')}</Typography>",
    'No notifications'
)

# 11. Analytics header
content = replace_exact(content,
    '<Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Analytics</Typography>',
    "<Typography variant=\"h6\" fontWeight={700} sx={{ mb: 1 }}>{t('pt.dash.analytics')}</Typography>",
    'Analytics header'
)

# 12. Heart Rate and Blood Pressure tabs
content = replace_exact(content,
    '<Tab label="Heart Rate" sx={{ textTransform: \'none\', minHeight: 32, py: 0.5, fontSize: \'0.78rem\', px: 1 }} />\n              <Tab label="Blood Pressure" sx={{ textTransform: \'none\', minHeight: 32, py: 0.5, fontSize: \'0.78rem\', px: 1 }} />',
    "<Tab label={t('pt.dash.heartRate')} sx={{ textTransform: 'none', minHeight: 32, py: 0.5, fontSize: '0.78rem', px: 1 }} />\n              <Tab label={t('pt.dash.bloodPressure')} sx={{ textTransform: 'none', minHeight: 32, py: 0.5, fontSize: '0.78rem', px: 1 }} />",
    'Heart Rate / Blood Pressure tabs'
)

# 13. Past Appointments header + See All
content = replace_exact(content,
    '<Typography variant="subtitle1" fontWeight={700}>Past Appointments</Typography>',
    "<Typography variant=\"subtitle1\" fontWeight={700}>{t('pt.dash.pastAppts')}</Typography>",
    'Past Appointments header'
)

# 14. No past appointments
content = replace_exact(content,
    '>No past appointments</Typography>',
    ">{t('pt.dash.noPastAppts')}</Typography>",
    'No past appointments'
)

# 15. View Details button in past appts
content = replace_exact(content,
    '>\n                        View Details\n                      </Button>',
    ">\n                        {t('common.viewDetails')}\n                      </Button>",
    'View Details'
)

# 16. Dependants header + Add New
content = replace_exact(content,
    '<Typography variant="subtitle1" fontWeight={700}>Dependants</Typography>',
    "<Typography variant=\"subtitle1\" fontWeight={700}>{t('pt.dash.dependants')}</Typography>",
    'Dependants header'
)
content = replace_exact(content,
    '>\n                Add New\n              </Button>',
    ">\n                {t('common.addNew')}\n              </Button>",
    'Add New'
)

# 17. Family Members + description
content = replace_exact(content,
    '<Typography variant="body2" fontWeight={600}>Family Members</Typography>\n                <Typography variant="caption" color="text.secondary">Add dependants to manage their care</Typography>',
    "<Typography variant=\"body2\" fontWeight={600}>{t('pt.dash.familyMembers')}</Typography>\n                <Typography variant=\"caption\" color=\"text.secondary\">{t('pt.dash.addDependantsDesc')}</Typography>",
    'Family Members + desc'
)

# 18. Reports header
content = replace_exact(content,
    '<Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>Reports</Typography>',
    "<Typography variant=\"subtitle1\" fontWeight={700} sx={{ mb: 1 }}>{t('pt.dash.reports')}</Typography>",
    'Reports header'
)

# 19. Report tabs: ['Appointments', 'Records', 'Invoices']
content = replace_exact(content,
    "{['Appointments', 'Records', 'Invoices'].map((label) => (",
    "{[t('pt.dash.appointments'), t('pt.dash.medicalRecords'), t('pt.dash.invoices')].map((label) => (",
    'Report tabs'
)

# 20. No appointments in reports
content = replace_exact(content,
    '>No appointments</Typography>',
    ">{t('pt.dash.noAppts')}</Typography>",
    'No appointments'
)

# 21. Doctor / Status column headers
content = replace_exact(content,
    '}}>#</TableCell>\n                      <TableCell sx={{ fontWeight: 700, fontSize: \'0.68rem\', py: 0.5, px: 0.5 }}>Doctor</TableCell>\n                      <TableCell sx={{ fontWeight: 700, fontSize: \'0.68rem\', py: 0.5, px: 0.5 }}>Status</TableCell>',
    "}}>#</TableCell>\n                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('common.doctor')}</TableCell>\n                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('common.status')}</TableCell>",
    'Doctor/Status column headers'
)

# 22. vitalsMetrics labels
content = replace_exact(content,
    "{ label: 'Heart Rate',      value: hr     ? `${hr} Bpm`      : '— Bpm',   icon: <MonitorHeartIcon />, color: '#e91e63', bg: '#fce4ec' },",
    "{ label: t('pt.dash.heartRate'),      value: hr     ? `${hr} Bpm`      : '— Bpm',   icon: <MonitorHeartIcon />, color: '#e91e63', bg: '#fce4ec' },",
    'vitals Heart Rate'
)
content = replace_exact(content,
    "{ label: 'Body Temp',       value: temp   ? `${temp}°C`      : '—°C',     icon: <ThermostatIcon />,   color: '#ff5722', bg: '#fbe9e7' },",
    "{ label: t('pt.dash.bodyTemp'),       value: temp   ? `${temp}°C`      : '—°C',     icon: <ThermostatIcon />,   color: '#ff5722', bg: '#fbe9e7' },",
    'vitals Body Temp'
)
content = replace_exact(content,
    "{ label: 'Glucose',         value: '70-90 mg/dL',                          icon: <WaterDropIcon />,    color: '#2196f3', bg: '#e3f2fd' },",
    "{ label: t('pt.dash.glucose'),         value: '70-90 mg/dL',                          icon: <WaterDropIcon />,    color: '#2196f3', bg: '#e3f2fd' },",
    'vitals Glucose'
)
content = replace_exact(content,
    "{ label: 'SpO2',            value: spo2   ? `${spo2}%`       : '—%',      icon: <AirIcon />,          color: '#00bcd4', bg: '#e0f7fa' },",
    "{ label: t('pt.dash.spo2'),            value: spo2   ? `${spo2}%`       : '—%',      icon: <AirIcon />,          color: '#00bcd4', bg: '#e0f7fa' },",
    'vitals SpO2'
)
content = replace_exact(content,
    "{ label: 'Blood Pressure',  value: bpValue || '—',                         icon: <MonitorHeartIcon />, color: '#9c27b0', bg: '#f3e5f5' },",
    "{ label: t('pt.dash.bloodPressure'),  value: bpValue || '—',                         icon: <MonitorHeartIcon />, color: '#9c27b0', bg: '#f3e5f5' },",
    'vitals Blood Pressure'
)
content = replace_exact(content,
    "{ label: 'BMI',             value: bmi    ? `${bmi} kg/m²`   : '—',       icon: <ScaleIcon />,        color: '#4caf50', bg: '#e8f5e9' },",
    "{ label: t('pt.dash.bmi'),             value: bmi    ? `${bmi} kg/m²`   : '—',       icon: <ScaleIcon />,        color: '#4caf50', bg: '#e8f5e9' },",
    'vitals BMI'
)

# 23. See All buttons (individual)
content = replace_exact(content,
    '>\n                See All\n              </Button>\n            </Box>\n            {pastAppts',
    ">\n                {t('common.seeAll')}\n              </Button>\n            </Box>\n            {pastAppts",
    'See All (Past Appts)'
)
content = replace_exact(content,
    '>\n                See All\n              </Button>\n            </Box>\n            {appointments',
    ">\n                {t('common.seeAll')}\n              </Button>\n            </Box>\n            {appointments",
    'See All (Notifications)'
)

# Overall report
content = replace_exact(content,
    "'Overall Report'",
    "t('pt.dash.overallReport')",
    'Overall Report'
)

# Favourite Doctors
content = replace_exact(content,
    ">Favourite Doctors</Typography>",
    ">{t('pt.dash.favDoctors')}</Typography>",
    'Favourite Doctors'
)

print(f'\nTotal replacements made: {changes}')
with open(FILE, 'w', encoding='utf-8') as f:
    f.write(content)
print('Dashboard.jsx updated.')
