// wire-hd-i18n.js  — Wire useTranslation into HospitalDashboard.jsx
// Run: node wire-hd-i18n.js  (from c:\Myproject\geo_medmain)
const fs   = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'frontend', 'src', 'pages', 'HospitalDashboard.jsx');
let c = fs.readFileSync(filePath, 'utf8');
// Normalise line endings to LF for replacement matching; we'll restore CRLF at the end
const hasCRLF = c.includes('\r\n');
if (hasCRLF) c = c.replace(/\r\n/g, '\n');

let changes = 0;
function rep(from, to, desc) {
  if (!c.includes(from)) { console.warn('⚠  NOT FOUND:', desc || from.slice(0,60)); return; }
  c = c.replace(from, to);
  changes++;
  console.log('✓', desc || from.slice(0,60));
}

// ─── 1. Add import ─────────────────────────────────────────────────────────
rep(
  `import { useNavigate, useParams } from 'react-router-dom';`,
  `import { useNavigate, useParams } from 'react-router-dom';\nimport { useTranslation } from 'react-i18next';`,
  'Add useTranslation import'
);

// ─── 2. NAV — replace labels with i18n keys ────────────────────────────────
rep(
  `  { id: 'overview',     label: 'Overview',               icon: <DashboardRoundedIcon />,    color: '#60A5FA' },`,
  `  { id: 'overview',     label: 'hd.nav.overview',        icon: <DashboardRoundedIcon />,    color: '#60A5FA' },`,
  'NAV overview'
);
rep(
  `  { id: 'appointments', label: 'Appointments',            icon: <EventRoundedIcon />,        color: '#FCA5A5' },`,
  `  { id: 'appointments', label: 'hd.nav.appointments',    icon: <EventRoundedIcon />,        color: '#FCA5A5' },`,
  'NAV appointments'
);
rep(
  `  { id: 'beds',         label: 'Beds',                   icon: <BedRoundedIcon />,          color: '#93C5FD' },`,
  `  { id: 'beds',         label: 'hd.nav.beds',            icon: <BedRoundedIcon />,          color: '#93C5FD' },`,
  'NAV beds'
);
rep(
  `  { id: 'departments',  label: 'Departments',             icon: <MeetingRoomRoundedIcon />,  color: '#6EE7B7' },`,
  `  { id: 'departments',  label: 'hd.nav.departments',     icon: <MeetingRoomRoundedIcon />,  color: '#6EE7B7' },`,
  'NAV departments'
);
rep(
  `  { id: 'billing',      label: 'Billing & Subscriptions', icon: <CreditCardRoundedIcon />,   color: '#A78BFA' },`,
  `  { id: 'billing',      label: 'hd.nav.billing',         icon: <CreditCardRoundedIcon />,   color: '#A78BFA' },`,
  'NAV billing'
);
rep(
  `  { id: 'manage',       label: 'Manage Hospital',         icon: <SettingsRoundedIcon />,     color: '#FDE68A' },`,
  `  { id: 'manage',       label: 'hd.nav.manage',          icon: <SettingsRoundedIcon />,     color: '#FDE68A' },`,
  'NAV manage'
);

// ─── 3. STATUS_MAP — replace labels with i18n keys ─────────────────────────
rep(
  `  completed: { label: 'Completed', color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  `  completed: { label: 'hd.status.completed', color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  'STATUS_MAP completed'
);
rep(
  `  served:    { label: 'Served',    color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  `  served:    { label: 'hd.status.served',    color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  'STATUS_MAP served'
);
rep(
  `  pending:   { label: 'Pending',   color: C.orange, bg: '#FFF3E0', icon: <HourglassTopRoundedIcon sx={{ fontSize: 12 }} /> },`,
  `  pending:   { label: 'hd.status.pending',   color: C.orange, bg: '#FFF3E0', icon: <HourglassTopRoundedIcon sx={{ fontSize: 12 }} /> },`,
  'STATUS_MAP pending'
);
rep(
  `  scheduled: { label: 'Scheduled', color: C.blue,   bg: '#E3F2FD', icon: <ScheduleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  `  scheduled: { label: 'hd.status.scheduled', color: C.blue,   bg: '#E3F2FD', icon: <ScheduleRoundedIcon sx={{ fontSize: 12 }} /> },`,
  'STATUS_MAP scheduled'
);
rep(
  `  cancelled: { label: 'Cancelled', color: C.red,    bg: '#FFEBEE', icon: <CancelRoundedIcon sx={{ fontSize: 12 }} /> },`,
  `  cancelled: { label: 'hd.status.cancelled', color: C.red,    bg: '#FFEBEE', icon: <CancelRoundedIcon sx={{ fontSize: 12 }} /> },`,
  'STATUS_MAP cancelled'
);

// ─── 4. DonutChart — add useTranslation + translate 'Total' ───────────────
rep(
  `const DonutChart = ({ slices, size = 170 }) => {
  const R     = size * 0.38;`,
  `const DonutChart = ({ slices, size = 170 }) => {
  const { t } = useTranslation();
  const R     = size * 0.38;`,
  'DonutChart useTranslation'
);
rep(
  `        <text x={CX} y={CY + size * 0.1} textAnchor="middle" fontSize={size * 0.07} fill="#9E9E9E">Total</text>`,
  `        <text x={CX} y={CY + size * 0.1} textAnchor="middle" fontSize={size * 0.07} fill="#9E9E9E">{t('hd.donut.total')}</text>`,
  'DonutChart Total label'
);

// ─── 5. StatusChip — add useTranslation + translate label ─────────────────
rep(
  `const StatusChip = ({ status }) => {
  const k = (status || '').toLowerCase();
  const cfg = STATUS_MAP[k] || { label: status || '—', color: C.grey, bg: '#F5F5F5', icon: null };
  return (
    <Chip
      label={cfg.label}`,
  `const StatusChip = ({ status }) => {
  const { t } = useTranslation();
  const k = (status || '').toLowerCase();
  const cfg = STATUS_MAP[k] || { label: status || '—', color: C.grey, bg: '#F5F5F5', icon: null };
  const chipLabel = STATUS_MAP[k] ? t(cfg.label) : (status || '—');
  return (
    <Chip
      label={chipLabel}`,
  'StatusChip useTranslation'
);

// ─── 6. DeptLoginDialog — add useTranslation ──────────────────────────────
rep(
  `const DeptLoginDialog = ({ dept, hospitalName, open, onClose, doctors = [], doctorsLoading = false }) => {
  const navigate = useNavigate();`,
  `const DeptLoginDialog = ({ dept, hospitalName, open, onClose, doctors = [], doctorsLoading = false }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();`,
  'DeptLoginDialog useTranslation'
);
rep(
  `          <Chip label="Department Portal" size="small"`,
  `          <Chip label={t('hd.deptLogin.chip')} size="small"`,
  'DeptLoginDialog chip label'
);
rep(
  `        <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 0.4 }}>Sign in to Department</Typography>`,
  `        <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 0.4 }}>{t('hd.deptLogin.title')}</Typography>`,
  'DeptLoginDialog sign in title'
);
rep(
  `          Use your department credentials to access the portal.`,
  `          {t('hd.deptLogin.sub')}`,
  'DeptLoginDialog sub text'
);
rep(
  `              label="Email address" type="email" size="small" fullWidth required`,
  `              label={t('hd.deptLogin.email')} type="email" size="small" fullWidth required`,
  'DeptLoginDialog email label'
);
rep(
  `              label="Password" size="small" fullWidth required`,
  `              label={t('hd.deptLogin.password')} size="small" fullWidth required`,
  'DeptLoginDialog password label'
);
rep(
  `              {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Sign In'}`,
  `              {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : t('hd.deptLogin.btn')}`,
  'DeptLoginDialog sign in button'
);
rep(
  `            No account? Register for department access →`,
  `            {t('hd.deptLogin.noAccount')}`,
  'DeptLoginDialog no account'
);
rep(
  `            Doctors in this Department`,
  `            {t('hd.deptLogin.doctors')}`,
  'DeptLoginDialog doctors in dept'
);

// ─── 7. HospitalDashboard main component — add useTranslation ─────────────
rep(
  `const HospitalDashboard = () => {
  const { user }  = useAuth();`,
  `const HospitalDashboard = () => {
  const { t } = useTranslation();
  const { user }  = useAuth();`,
  'HospitalDashboard useTranslation'
);

// ─── 8. Sidebar ────────────────────────────────────────────────────────────
rep(
  `              {providerInfo?.name || 'Hospital'}`,
  `              {providerInfo?.name || t('hd.sidebar.hospital')}`,
  'Sidebar hospital fallback'
);
rep(
  `              <Tooltip key={item.id} title={collapsed ? item.label : ''} placement="right" arrow>`,
  `              <Tooltip key={item.id} title={collapsed ? t(item.label) : ''} placement="right" arrow>`,
  'Sidebar nav tooltip'
);
rep(
  `                      {item.label}`,
  `                      {t(item.label)}`,
  'Sidebar nav label text'
);
rep(
  `            <Typography sx={{ fontSize: 10, color: '#6B7280', fontWeight: 600 }}>HOSPITAL PORTAL</Typography>`,
  `            <Typography sx={{ fontSize: 10, color: '#6B7280', fontWeight: 600 }}>{t('hd.sidebar.portal')}</Typography>`,
  'Sidebar portal label'
);

// ─── 9. Overview ──────────────────────────────────────────────────────────
rep(
  `                      Live overview of your facility`,
  `                      {t('hd.overview.sub')}`,
  'Overview subtitle'
);
rep(
  `                  <Tooltip title="Refresh all">`,
  `                  <Tooltip title={t('hd.overview.refreshAll')}>`,
  'Overview refresh tooltip'
);
// KPI row — overview
rep(
  `                  <KpiCard label="Total Beds"     value={bedTotals.total}    icon={<BedRoundedIcon />}         color={C.blue}   bg="#E3F2FD" />
                  <KpiCard label="Occupied Beds"  value={bedTotals.occupied} icon={<PeopleRoundedIcon />}       color={C.red}    bg="#FFEBEE" />
                  <KpiCard label="Available Beds" value={bedTotals.available}icon={<BedRoundedIcon />}         color={C.green}  bg="#E8F5E9" />
                  <KpiCard label="Departments"    value={departments.length} icon={<MeetingRoomRoundedIcon />} color={C.teal}   bg="#E0F2F1" />
                  <KpiCard label="Appointments"   value={apptCounts.total}   icon={<EventRoundedIcon />}       color={C.orange} bg="#FFF3E0" />`,
  `                  <KpiCard label={t('hd.kpi.totalBeds')}    value={bedTotals.total}    icon={<BedRoundedIcon />}         color={C.blue}   bg="#E3F2FD" />
                  <KpiCard label={t('hd.kpi.occupiedBeds')} value={bedTotals.occupied} icon={<PeopleRoundedIcon />}       color={C.red}    bg="#FFEBEE" />
                  <KpiCard label={t('hd.kpi.availBeds')}    value={bedTotals.available}icon={<BedRoundedIcon />}         color={C.green}  bg="#E8F5E9" />
                  <KpiCard label={t('hd.kpi.departments')}  value={departments.length} icon={<MeetingRoomRoundedIcon />} color={C.teal}   bg="#E0F2F1" />
                  <KpiCard label={t('hd.kpi.appointments')} value={apptCounts.total}   icon={<EventRoundedIcon />}       color={C.orange} bg="#FFF3E0" />`,
  'Overview KPI cards'
);
// Bed Occupancy title
rep(
  `                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>Bed Occupancy</Typography>`,
  `                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>{t('hd.overview.bedOccupancy')}</Typography>`,
  'Bed Occupancy title'
);
rep(
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>No bed data configured yet.</Typography>`,
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noBedData')}</Typography>`,
  'No bed data text'
);
// Occupied/Available donut labels
rep(
  `                        { label: 'Occupied',  value: bedTotals.occupied,  color: C.red   },
                        { label: 'Available', value: bedTotals.available, color: C.green },`,
  `                        { label: t('hd.donut.occupied'),  value: bedTotals.occupied,  color: C.red   },
                        { label: t('hd.donut.available'), value: bedTotals.available, color: C.green },`,
  'Bed donut labels'
);
// Appointment Breakdown title
rep(
  `                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>Appointment Breakdown</Typography>`,
  `                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>{t('hd.overview.apptBreakdown')}</Typography>`,
  'Appointment Breakdown title'
);
rep(
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>No appointments recorded yet.</Typography>`,
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noAppts')}</Typography>`,
  'No appointments text'
);
// Appt breakdown donut labels
rep(
  `                        { label: 'Completed', value: apptCounts.completed, color: C.green  },
                        { label: 'Pending',   value: apptCounts.pending,   color: C.orange },
                        { label: 'Scheduled', value: apptCounts.scheduled, color: C.blue   },
                        { label: 'Cancelled', value: apptCounts.cancelled, color: C.red    },`,
  `                        { label: t('hd.donut.completed'), value: apptCounts.completed, color: C.green  },
                        { label: t('hd.donut.pending'),   value: apptCounts.pending,   color: C.orange },
                        { label: t('hd.donut.scheduled'), value: apptCounts.scheduled, color: C.blue   },
                        { label: t('hd.donut.cancelled'), value: apptCounts.cancelled, color: C.red    },`,
  'Appt donut labels'
);
// Departments quick list header + View All
rep(
  `                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>Departments ({departments.length})</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('departments')}>View All →</Button>`,
  `                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.kpi.departments')} ({departments.length})</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('departments')}>{t('hd.overview.viewAll')}</Button>`,
  'Overview depts header + view all'
);
rep(
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>No departments configured.</Typography>`,
  `                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noDepts')}</Typography>`,
  'Overview no depts'
);
// Recent Appointments header + View All
rep(
  `                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>Recent Appointments</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('appointments')}>View All →</Button>`,
  `                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.overview.recentAppts')}</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('appointments')}>{t('hd.overview.viewAll')}</Button>`,
  'Recent appts header + view all'
);
// Overview table headers: ['Patient','Doctor','Department','Date','Status']
rep(
  `                            {['Patient', 'Doctor', 'Department', 'Date', 'Status'].map((h) => (`,
  `                            {[t('hd.table.patient'), t('hd.table.doctor'), t('hd.table.department'), t('hd.table.date'), t('hd.table.status')].map((h) => (`,
  'Overview table headers'
);

// ─── 10. Appointments section ─────────────────────────────────────────────
rep(
  `                  <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>Appointments ({appointments.length})</Typography>`,
  `                  <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.nav.appointments')} ({appointments.length})</Typography>`,
  'Appointments section header'
);
rep(
  `                      { label: \`\${apptCounts.completed} Completed\`, color: C.green,  bg: '#E8F5E9' },
                      { label: \`\${apptCounts.pending} Pending\`,     color: C.orange, bg: '#FFF3E0' },
                      { label: \`\${apptCounts.scheduled} Scheduled\`, color: C.blue,   bg: '#E3F2FD' },`,
  `                      { label: \`\${apptCounts.completed} \${t('hd.status.completed')}\`, color: C.green,  bg: '#E8F5E9' },
                      { label: \`\${apptCounts.pending} \${t('hd.status.pending')}\`,     color: C.orange, bg: '#FFF3E0' },
                      { label: \`\${apptCounts.scheduled} \${t('hd.status.scheduled')}\`, color: C.blue,   bg: '#E3F2FD' },`,
  'Appts status summary chips'
);
rep(
  `                    <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>Refresh</Button>`,
  `                    <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('hd.appts.refresh')}</Button>`,
  'Appts refresh button'
);
// Appointments full table headers
rep(
  `                        {['Patient', 'Doctor', 'Department', 'Date', 'Type', 'Status'].map((h) => (`,
  `                        {[t('hd.table.patient'), t('hd.table.doctor'), t('hd.table.department'), t('hd.table.date'), t('hd.table.type'), t('hd.table.status')].map((h) => (`,
  'Appointments table headers'
);
rep(
  `                            No appointments found`,
  `                            {t('hd.appts.noAppts')}`,
  'No appointments found'
);

// ─── 11. Beds section ─────────────────────────────────────────────────────
rep(
  `                    <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>Bed Management</Typography>`,
  `                    <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>{t('hd.beds.title')}</Typography>`,
  'Bed Management title'
);
rep(
  `                        <Typography sx={{ fontSize: 11, color: '#22C55E', fontWeight: 700 }}>LIVE</Typography>`,
  `                        <Typography sx={{ fontSize: 11, color: '#22C55E', fontWeight: 700 }}>{t('hd.beds.live')}</Typography>`,
  'LIVE chip'
);
// Sub-tabs
rep(
  `                    {[{ id: 'queue', label: 'Live Queue' }, { id: 'depts', label: 'Department View' }].map((v) => (`,
  `                    {[{ id: 'queue', label: t('hd.beds.tabQueue') }, { id: 'depts', label: t('hd.beds.tabDepts') }].map((v) => (`,
  'Beds sub-tabs'
);
// Total Admitted chip
rep(
  `                      <Chip label={\`\${bedQueue?.totalAdmitted || 0} Total Admitted\`} size="small"`,
  `                      <Chip label={\`\${bedQueue?.totalAdmitted || 0} \${t('hd.beds.totalAdmitted')}\`} size="small"`,
  'Total Admitted chip'
);
// Updated timestamp
rep(
  `                          <Typography sx={{ fontSize: 10, color: '#9CA3AF' }}>
                            Updated {format(new Date(bedQueue.fetchedAt), 'HH:mm:ss')}`,
  `                          <Typography sx={{ fontSize: 10, color: '#9CA3AF' }}>
                            {t('hd.beds.updated')} {format(new Date(bedQueue.fetchedAt), 'HH:mm:ss')}`,
  'Beds updated timestamp'
);
// Loading live queue
rep(
  `                        <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>Loading live queue…</Typography>`,
  `                        <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.loadingQueue')}</Typography>`,
  'Loading live queue text'
);
// No patients admitted
rep(
  `                        <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>No patients currently admitted</Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: 12, mt: 0.5 }}>All beds are available across all departments</Typography>`,
  `                        <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>{t('hd.beds.noPatients')}</Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: 12, mt: 0.5 }}>{t('hd.beds.allAvail')}</Typography>`,
  'No patients admitted'
);
// Admitted chip in dept header
rep(
  `                                <Chip label={\`\${dept.admitted.length} admitted\`} size="small"`,
  `                                <Chip label={\`\${dept.admitted.length} \${t('hd.beds.admitted')}\`} size="small"`,
  'admitted chip in dept header'
);
// CRITICAL chip
rep(
  `                                  <Chip label="⚠ CRITICAL" size="small"`,
  `                                  <Chip label={t('hd.beds.criticalChip')} size="small"`,
  'CRITICAL chip'
);
// Queue table headers
rep(
  `                                      {['Bed / Type', 'Patient', 'Criticality', 'Admitted', 'Duration', 'Doctor', 'Appt Status', 'Action'].map((h) => (`,
  `                                      {[t('hd.beds.colBedType'), t('hd.table.patient'), t('hd.beds.colCriticality'), t('hd.beds.colAdmitted'), t('hd.beds.colDuration'), t('hd.table.doctor'), t('hd.beds.colApptStatus'), t('hd.beds.colAction')].map((h) => (`,
  'Queue table headers'
);
// Discharge button in queue
rep(
  `                                              Discharge`,
  `                                              {t('hd.beds.discharge')}`,
  'Discharge button'
);
// Recently Discharged header
rep(
  `                              <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>Recently Discharged (Last 24h)</Typography>`,
  `                              <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('hd.beds.recentDischarged')}</Typography>`,
  'Recently Discharged header'
);
// Discharge table headers
rep(
  `                                      {['Bed', 'Patient', 'Department', 'Admitted', 'Discharged', 'LOS', 'Diagnosis', 'Discharged By'].map((h) => (`,
  `                                      {[t('hd.beds.colBed'), t('hd.table.patient'), t('hd.table.department'), t('hd.beds.colAdmitted'), t('hd.beds.colDischarged'), t('hd.beds.colLOS'), t('hd.beds.colDiagnosis'), t('hd.beds.colDischargedBy')].map((h) => (`,
  'Discharge table headers'
);
// Date filter title
rep(
  `                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1A2332' }}>Filter by Date Range</Typography>`,
  `                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1A2332' }}>{t('hd.beds.filterTitle')}</Typography>`,
  'Filter by Date Range'
);
// From / To labels
rep(
  `                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 30 }}>From</Typography>`,
  `                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 30 }}>{t('hd.beds.filterFrom')}</Typography>`,
  'Filter From label'
);
rep(
  `                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 12 }}>To</Typography>`,
  `                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 12 }}>{t('hd.beds.filterTo')}</Typography>`,
  'Filter To label'
);
// Apply button
rep(
  `                      sx={{ fontSize: 12, textTransform: 'none', borderRadius: 2, px: 2 }}
                    >
                      Apply`,
  `                      sx={{ fontSize: 12, textTransform: 'none', borderRadius: 2, px: 2 }}
                    >
                      {t('hd.beds.filterApply')}`,
  'Filter Apply button'
);
// Beds KPI row (dept view)
rep(
  `                  <KpiCard label="Total Beds"     value={bedTotals.total}    icon={<BedRoundedIcon />}       color={C.blue}  bg="#E3F2FD" />
                  <KpiCard label="Occupied Beds"  value={bedTotals.occupied} icon={<PeopleRoundedIcon />}    color={C.red}   bg="#FFEBEE" />
                  <KpiCard label="Available Beds" value={bedTotals.available}icon={<BedRoundedIcon />}       color={C.green} bg="#E8F5E9" />`,
  `                  <KpiCard label={t('hd.kpi.totalBeds')}    value={bedTotals.total}    icon={<BedRoundedIcon />}       color={C.blue}  bg="#E3F2FD" />
                  <KpiCard label={t('hd.kpi.occupiedBeds')} value={bedTotals.occupied} icon={<PeopleRoundedIcon />}    color={C.red}   bg="#FFEBEE" />
                  <KpiCard label={t('hd.kpi.availBeds')}    value={bedTotals.available}icon={<BedRoundedIcon />}       color={C.green} bg="#E8F5E9" />`,
  'Beds KPI row'
);
// Snapshot History header
rep(
  `                      <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>Daily Snapshot History</Typography>`,
  `                      <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('hd.beds.snapshotTitle')}</Typography>`,
  'Snapshot History title'
);
rep(
  `                          No history yet — snapshots are captured daily`,
  `                          {t('hd.beds.snapshotNone')}`,
  'Snapshot none text'
);
// bed type breakdown inline labels: 'total', 'occ', 'avail'  (snapshot breakdown)
rep(
  `                                                <Typography sx={{ fontSize: 9, color: '#CBD5E1' }}>·</Typography>
                                                <Typography sx={{ fontSize: 10, color: C.red, fontWeight: 700 }}>{stats.occupied}</Typography>
                                                <Typography sx={{ fontSize: 9, color: '#9CA3AF' }}>/{stats.total}</Typography>`,
  `                                                <Typography sx={{ fontSize: 9, color: '#CBD5E1' }}>·</Typography>
                                                <Typography sx={{ fontSize: 10, color: C.red, fontWeight: 700 }}>{stats.occupied}</Typography>
                                                <Typography sx={{ fontSize: 9, color: '#9CA3AF' }}>/{stats.total}</Typography>`,
  'Snapshot bed stats (unchanged, skipping)'
);
// 'No beds configured' italic text
rep(
  `                                <Typography sx={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic', mb: 0.75 }}>No beds configured</Typography>`,
  `                                <Typography sx={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic', mb: 0.75 }}>{t('hd.beds.noBeds')}</Typography>`,
  'No beds configured'
);
// total / occ / avail inline labels in dept rows
rep(
  `                                  <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>total</Typography>`,
  `                                  <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>{t('hd.beds.bedTotal')}</Typography>`,
  'bed total label'
);
rep(
  `                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>occ</Typography>`,
  `                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>{t('hd.beds.bedOcc')}</Typography>`,
  'bed occ label'
);
rep(
  `                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', ml: 0.25 }}>avail</Typography>`,
  `                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', ml: 0.25 }}>{t('hd.beds.bedAvail')}</Typography>`,
  'bed avail label'
);
// Dept view summary stats: 'total', 'occupied', 'available'
rep(
  `                                  <Typography sx={{ fontSize: 11, color: C.blue,  fontWeight: 700 }}>{dept.total_beds} total</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.red,   fontWeight: 700 }}>{dept.occupied_beds} occupied</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.green, fontWeight: 700 }}>{dept.available_beds} available</Typography>`,
  `                                  <Typography sx={{ fontSize: 11, color: C.blue,  fontWeight: 700 }}>{dept.total_beds} {t('hd.beds.bedTotal')}</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.red,   fontWeight: 700 }}>{dept.occupied_beds} {t('hd.beds.bedOcc')}</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.green, fontWeight: 700 }}>{dept.available_beds} {t('hd.beds.bedAvail')}</Typography>`,
  'Dept view bed summary stats'
);
// Loading bed data
rep(
  `                    <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>Loading bed data…</Typography>`,
  `                    <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.loadingBeds')}</Typography>`,
  'Loading bed data'
);
// No departments in beds view
rep(
  `                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>No departments configured yet. Add departments first.</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => setActive('manage')}>Configure Departments →</Button>`,
  `                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.noDepts')}</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => setActive('manage')}>{t('hd.beds.configureDepts')}</Button>`,
  'Beds no depts'
);

// ─── 12. Discharge dialog ─────────────────────────────────────────────────
rep(
  `                    <Typography sx={{ fontWeight: 700, fontSize: 16 }}>Discharge Patient</Typography>`,
  `                    <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{t('hd.discharge.title')}</Typography>`,
  'Discharge dialog title'
);
rep(
  `                      select label="Discharging Doctor *"`,
  `                      select label={t('hd.discharge.doctor')}`,
  'Discharge doctor select label'
);
rep(
  `                        <option value="">— Select doctor —</option>`,
  `                        <option value="">{t('hd.discharge.selectDoctor')}</option>`,
  'Discharge select doctor option'
);
rep(
  `                      <TextField id="discharge-diagnosis" name="discharge-diagnosis" label="Discharge Diagnosis"`,
  `                      <TextField id="discharge-diagnosis" name="discharge-diagnosis" label={t('hd.discharge.diagnosis')}`,
  'Discharge diagnosis field'
);
rep(
  `                      <TextField id="discharge-notes" name="discharge-notes" label="Clinical Notes"`,
  `                      <TextField id="discharge-notes" name="discharge-notes" label={t('hd.discharge.notes')}`,
  'Discharge notes field'
);
rep(
  `                      <TextField id="discharge-followup" name="discharge-followup" type="date" label="Follow-up Date"`,
  `                      <TextField id="discharge-followup" name="discharge-followup" type="date" label={t('hd.discharge.followUp')}`,
  'Discharge follow-up field'
);
rep(
  `                      onClick={() => setDischargeQueueDialog((d) => ({ ...d, open: false }))}
                      disabled={dischargeQueueDialog.saving}
                      sx={{ textTransform: 'none', color: '#6B7280' }}>
                      Cancel`,
  `                      onClick={() => setDischargeQueueDialog((d) => ({ ...d, open: false }))}
                      disabled={dischargeQueueDialog.saving}
                      sx={{ textTransform: 'none', color: '#6B7280' }}>
                      {t('hd.discharge.cancel')}`,
  'Discharge cancel button'
);
rep(
  `                      {dischargeQueueDialog.saving ? 'Discharging…' : 'Confirm Discharge'}`,
  `                      {dischargeQueueDialog.saving ? t('hd.discharge.discharging') : t('hd.discharge.confirm')}`,
  'Discharge confirm/saving button'
);

// ─── 13. Departments section ──────────────────────────────────────────────
rep(
  `                <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>Departments ({departments.length})</Typography>
                  <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>Refresh</Button>`,
  `                <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>{t('hd.nav.departments')} ({departments.length})</Typography>
                  <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('hd.depts.refresh')}</Button>`,
  'Departments section header + refresh'
);
rep(
  `                    <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>No departments configured yet.</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => navigate('/hospital/admin')}>Add Departments in Admin →</Button>`,
  `                    <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{t('hd.depts.noDepts')}</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => navigate('/hospital/admin')}>{t('hd.depts.addInAdmin')}</Button>`,
  'Departments no depts empty state'
);
rep(
  `                                  <Typography sx={{ fontSize: 11, color: '#9CA3AF' }}>No staff assigned</Typography>`,
  `                                  <Typography sx={{ fontSize: 11, color: '#9CA3AF' }}>{t('hd.depts.noStaff')}</Typography>`,
  'No staff assigned'
);

// ─── 14. Billing section ──────────────────────────────────────────────────
rep(
  `                  <Typography variant="h5" fontWeight={700}>Billing &amp; Subscriptions</Typography>`,
  `                  <Typography variant="h5" fontWeight={700}>{t('hd.billing.title')}</Typography>`,
  'Billing title'
);
rep(
  `                    onClick={() => loadBilling(providerId)} disabled={billingLoading}>
                    Refresh`,
  `                    onClick={() => loadBilling(providerId)} disabled={billingLoading}>
                    {t('hd.billing.refresh')}`,
  'Billing refresh button'
);
// Summary cards
rep(
  `                      { label: 'Total Revenue',      value: billingReport.total_revenue,      color: '#22C55E' },
                      { label: 'Collected',          value: billingReport.collected_revenue,   color: '#60A5FA' },
                      { label: 'Pending',            value: billingReport.pending_revenue,     color: '#F59E0B' },
                      { label: 'Net Profit',         value: billingReport.net_profit,          color: billingReport.net_profit >= 0 ? '#22C55E' : '#EF4444' },
                      { label: 'Active Depts',       value: billingReport.active_departments,  color: '#A78BFA', isCnt: true },`,
  `                      { label: t('hd.billing.revenue'),      value: billingReport.total_revenue,      color: '#22C55E' },
                      { label: t('hd.billing.collected'),    value: billingReport.collected_revenue,   color: '#60A5FA' },
                      { label: t('hd.billing.pending'),      value: billingReport.pending_revenue,     color: '#F59E0B' },
                      { label: t('hd.billing.netProfit'),    value: billingReport.net_profit,          color: billingReport.net_profit >= 0 ? '#22C55E' : '#EF4444' },
                      { label: t('hd.billing.activeDepts'),  value: billingReport.active_departments,  color: '#A78BFA', isCnt: true },`,
  'Billing summary cards'
);
// Billing table headers
rep(
  `                          {['Department','Revenue (MTD)','Collected','Pending','Plan','Status','Action'].map((h) => (`,
  `                          {[t('hd.table.department'), t('hd.billing.colRevenueMTD'), t('hd.billing.collected'), t('hd.billing.pending'), t('hd.billing.colPlan'), t('hd.table.status'), t('hd.billing.colAction')].map((h) => (`,
  'Billing table headers'
);
// No departments billing
rep(
  `                    <Typography color="#9CA3AF">No departments linked yet. Link departments in Manage Hospital first.</Typography>`,
  `                    <Typography color="#9CA3AF">{t('hd.billing.noDepts')}</Typography>`,
  'Billing no depts'
);
// Change Plan / Subscribe buttons
rep(
  `                                {d.subscription_status === 'ACTIVE' ? 'Change Plan' : 'Subscribe'}`,
  `                                {d.subscription_status === 'ACTIVE' ? t('hd.billing.changePlan') : t('hd.billing.subscribe')}`,
  'Billing change plan / subscribe'
);
// Subscribe dialog title
rep(
  `                  <DialogTitle sx={{ color: '#F9FAFB' }}>Subscribe — {subscribeDialog.departmentName}</DialogTitle>`,
  `                  <DialogTitle sx={{ color: '#F9FAFB' }}>{t('hd.billing.subscribeTitle')} — {subscribeDialog.departmentName}</DialogTitle>`,
  'Subscribe dialog title'
);
// Plan Tier label
rep(
  `                            <TextField select label="Plan Tier" size="small" fullWidth`,
  `                            <TextField select label={t('hd.billing.planTier')} size="small" fullWidth`,
  'Plan Tier label'
);
// Billing Cycle label
rep(
  `                          <TextField select label="Billing Cycle" size="small" fullWidth`,
  `                          <TextField select label={t('hd.billing.billingCycle')} size="small" fullWidth`,
  'Billing Cycle label'
);
// Billing cycle options
rep(
  `                            <option value="MONTHLY">Monthly</option>
                            <option value="QUARTERLY">Quarterly (3 months)</option>
                            <option value="YEARLY">Yearly (save ~17%)</option>`,
  `                            <option value="MONTHLY">{t('hd.billing.monthly')}</option>
                            <option value="QUARTERLY">{t('hd.billing.quarterly')}</option>
                            <option value="YEARLY">{t('hd.billing.yearly')}</option>`,
  'Billing cycle options'
);
// Base fee / GST / Total / Modules
rep(
  `                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>Base fee:</Typography>`,
  `                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>{t('hd.billing.baseFee')}</Typography>`,
  'Base fee label'
);
rep(
  `                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>GST (18%):</Typography>`,
  `                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>{t('hd.billing.gst')}</Typography>`,
  'GST label'
);
rep(
  `                                  <Typography variant="body2" sx={{ color: '#F9FAFB', fontWeight: 700 }}>Total:</Typography>`,
  `                                  <Typography variant="body2" sx={{ color: '#F9FAFB', fontWeight: 700 }}>{t('hd.billing.total')}</Typography>`,
  'Total label'
);
rep(
  `                                  Modules: {(sel.modules_included || []).join(', ')}`,
  `                                  {t('hd.billing.modules')} {(sel.modules_included || []).join(', ')}`,
  'Modules label'
);
// Subscribe dialog cancel
rep(
  `                    <Button sx={{ color: '#9CA3AF' }} onClick={() => setSubscribeDialog((p) => ({ ...p, open: false }))}>Cancel</Button>`,
  `                    <Button sx={{ color: '#9CA3AF' }} onClick={() => setSubscribeDialog((p) => ({ ...p, open: false }))}>{t('hd.billing.cancel')}</Button>`,
  'Subscribe dialog cancel'
);
// Confirm Subscription
rep(
  `                      {subscribeDialog.loading ? 'Processing…' : 'Confirm Subscription'}`,
  `                      {subscribeDialog.loading ? t('hd.billing.processing') : t('hd.billing.confirm')}`,
  'Subscribe dialog confirm'
);

// ─── Write output ──────────────────────────────────────────────────────────
if (hasCRLF) c = c.replace(/\n/g, '\r\n');
fs.writeFileSync(filePath, c, 'utf8');
console.log(`\nDone. ${changes} replacements applied.`);
