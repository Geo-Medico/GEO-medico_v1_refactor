/*
 * AdminDashboard.jsx — GeoMedico Super Admin Dashboard
 *
 * Layout: persistent dark sidebar (220 px) + scrollable main content panel.
 * The sidebar is self-contained inside this component, independent from the
 * global Navigation bar.
 *
 * Sidebar sections:
 *   overview        → KPIs, trend charts, activity feed, approvals
 *   users           → All users + approve / reject
 *   hospitals       → Hospital list + edit + reset password
 *   doctors         → Doctor list + edit
 *   appointments    → Appointment trend + stats
 *   beds            → Bed summary, per-hospital table, trend chart
 *   lab-requests    → Lab stats
 *   demo-requests   → Demo requests table + status management
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Typography, Paper, Avatar, Chip, CircularProgress,
  Table, TableBody, TableCell, TableHead, TableRow,
  Stack, IconButton, Tooltip, Button, TextField,
  ToggleButtonGroup, ToggleButton, LinearProgress, MenuItem,
  InputAdornment, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import DashboardRoundedIcon          from '@mui/icons-material/DashboardRounded';
import PeopleRoundedIcon             from '@mui/icons-material/PeopleRounded';
import LocalHospitalRoundedIcon      from '@mui/icons-material/LocalHospitalRounded';
import MedicalServicesRoundedIcon    from '@mui/icons-material/MedicalServicesRounded';
import ScienceRoundedIcon            from '@mui/icons-material/ScienceRounded';
import BadgeRoundedIcon              from '@mui/icons-material/BadgeRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import CheckCircleRoundedIcon        from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon             from '@mui/icons-material/CancelRounded';
import HourglassTopRoundedIcon       from '@mui/icons-material/HourglassTopRounded';
import EventRoundedIcon              from '@mui/icons-material/EventRounded';
import DoneAllRoundedIcon            from '@mui/icons-material/DoneAllRounded';
import ContactMailRoundedIcon        from '@mui/icons-material/ContactMailRounded';
import RefreshRoundedIcon            from '@mui/icons-material/RefreshRounded';
import BedRoundedIcon                from '@mui/icons-material/BedRounded';
import BiotechRoundedIcon            from '@mui/icons-material/BiotechRounded';
import MeetingRoomRoundedIcon        from '@mui/icons-material/MeetingRoomRounded';
import AssignmentRoundedIcon         from '@mui/icons-material/AssignmentRounded';
import PersonAddRoundedIcon          from '@mui/icons-material/PersonAddRounded';
import EditIcon                      from '@mui/icons-material/Edit';
import LockResetIcon                 from '@mui/icons-material/LockReset';
import SearchIcon                    from '@mui/icons-material/Search';
import VisibilityIcon                from '@mui/icons-material/Visibility';
import VisibilityOffIcon             from '@mui/icons-material/VisibilityOff';
import SaveIcon                      from '@mui/icons-material/Save';
import CloseIcon                     from '@mui/icons-material/Close';
import MenuIcon                      from '@mui/icons-material/Menu';
import ChevronLeftIcon               from '@mui/icons-material/ChevronLeft';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FolderSharedRoundedIcon from '@mui/icons-material/FolderSharedRounded';
import AssignmentIndRoundedIcon from '@mui/icons-material/AssignmentIndRounded';

import PrintRoundedIcon         from '@mui/icons-material/PrintRounded';
import CreditCardRoundedIcon    from '@mui/icons-material/CreditCardRounded';
import api from '../utils/api';
import { format, subDays, subMonths } from 'date-fns';

// ── Colours ───────────────────────────────────────────────────────────────────
const C = {
  blue:   '#1565C0', green:  '#2E7D32', orange: '#E65100',
  red:    '#C62828', grey:   '#37474F', purple: '#6A1B9A',
  teal:   '#00695C', pink:   '#E91E8C', cyan:   '#0097A7',
};
const SIDEBAR_BG    = '#111827';
const SIDEBAR_HOVER = '#1F2937';
const SIDEBAR_ACTIVE = '#1565C0';
const SIDEBAR_W    = 220;

// ── Nav items ─────────────────────────────────────────────────────────────────
const NAV = [
  { id: 'overview',      label: 'Overview',       icon: <DashboardRoundedIcon />,          color: '#60A5FA' },
  { id: 'users',         label: 'Users',           icon: <PeopleRoundedIcon />,             color: '#34D399' },
  { id: 'hospitals',     label: 'Hospitals',       icon: <LocalHospitalRoundedIcon />,       color: '#67E8F9' },
  { id: 'doctors',       label: 'Doctors',         icon: <MedicalServicesRoundedIcon />,    color: '#6EE7B7' },
  { id: 'appointments',  label: 'Appointments',    icon: <EventRoundedIcon />,              color: '#FCA5A5' },
  { id: 'beds',          label: 'Beds',            icon: <BedRoundedIcon />,                color: '#93C5FD' },
  { id: 'lab-requests',  label: 'Lab Requests',    icon: <BiotechRoundedIcon />,            color: '#C4B5FD' },
  { id: 'labs',          label: 'Labs',             icon: <ScienceRoundedIcon />,             color: '#E879F9' },
  { id: 'demo-requests', label: 'Demo Requests',   icon: <ContactMailRoundedIcon />,        color: '#FDE68A' },
  { id: 'care-plans',    label: 'Care Plans',      icon: <FolderSharedRoundedIcon />,          color: '#86EFAC', href: '/care-plans/admin' },
  { id: 'walkin-patients', label: 'Walk-in Patients', icon: <AssignmentIndRoundedIcon />,      color: '#FCA5A5' },
];

// ── Role display config ───────────────────────────────────────────────────────
const ROLES = [
  { role: 'patient',  label: 'Patients',  icon: <PeopleRoundedIcon />,             color: C.blue,   bg: '#E3F2FD' },
  { role: 'doctor',   label: 'Doctors',   icon: <MedicalServicesRoundedIcon />,    color: C.green,  bg: '#E8F5E9' },
  { role: 'hospital', label: 'Hospitals', icon: <LocalHospitalRoundedIcon />,       color: C.cyan,   bg: '#E0F7FA' },
  { role: 'lab',      label: 'Labs',      icon: <ScienceRoundedIcon />,            color: C.purple, bg: '#F3E5F5' },
  { role: 'nurse',    label: 'Nurses',    icon: <BadgeRoundedIcon />,              color: C.teal,   bg: '#E0F2F1' },
  { role: 'admin',    label: 'Admins',    icon: <AdminPanelSettingsRoundedIcon />, color: C.grey,   bg: '#ECEFF1' },
];

const KPI_CONFIG = [
  { key: 'totalAppointments',  label: 'Total Appointments',  icon: <EventRoundedIcon />,         grad: 'linear-gradient(135deg,#E91E8C,#FF5722)' },
  { key: 'appointmentsServed', label: 'Appointments Served', icon: <DoneAllRoundedIcon />,        grad: 'linear-gradient(135deg,#7B1FA2,#3F51B5)' },
  { key: 'demoRequests',       label: 'Demo Requests',       icon: <ContactMailRoundedIcon />,    grad: 'linear-gradient(135deg,#00BCD4,#1565C0)' },
  { key: 'pendingApprovals',   label: 'Pending Approvals',   icon: <HourglassTopRoundedIcon />,   grad: 'linear-gradient(135deg,#FFA726,#FF5722)' },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  SMALL REUSABLE COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

const SectionTitle = ({ children }) => (
  <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#1A2332', mb: 2 }}>{children}</Typography>
);

const RoleCard = ({ icon, label, value, color, bg }) => (
  <Paper elevation={0} sx={{ p: 1.8, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 110, display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#fff' }}>
    <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
      {React.cloneElement(icon, { sx: { fontSize: 18 } })}
    </Box>
    <Box>
      <Typography sx={{ fontSize: 10, color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3 }}>{label}</Typography>
      <Typography sx={{ fontSize: 20, fontWeight: 800, color: '#1A2332', lineHeight: 1.1 }}>{value ?? 0}</Typography>
    </Box>
  </Paper>
);

const KpiCard = ({ label, value, icon, grad, sparkline }) => (
  <Box sx={{ flex: 1, minWidth: 150, borderRadius: 3, p: 2, color: '#fff', background: grad,
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    position: 'relative', overflow: 'hidden', minHeight: 100 }}>
    <Box sx={{ position: 'absolute', right: -8, bottom: -8, opacity: 0.15, transform: 'scale(3)', transformOrigin: 'bottom right' }}>
      {React.cloneElement(icon, { sx: { fontSize: 40 } })}
    </Box>
    <Typography sx={{ fontSize: 10, fontWeight: 700, opacity: 0.9, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
    <Typography sx={{ fontSize: 28, fontWeight: 900, lineHeight: 1 }}>{value ?? 0}</Typography>
    {sparkline && sparkline.length > 0 && (
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 20, mt: 0.5 }}>
        {sparkline.map((v, i) => {
          const max = Math.max(...sparkline, 1);
          const h = Math.max(3, Math.round((v / max) * 16));
          return <Box key={i} sx={{ flex: 1, height: h, bgcolor: 'rgba(255,255,255,0.5)', borderRadius: '2px 2px 0 0' }} />;
        })}
      </Box>
    )}
  </Box>
);

const AreaChart = ({ data, color = '#E91E8C', fill = 'rgba(233,30,140,0.10)' }) => {
  const { t } = useTranslation();
  const W = 560; const H = 150;
  const PAD = { t: 16, r: 16, b: 32, l: 36 };
  const pts = data || [];
  if (pts.length < 2) {
    return <Box sx={{ height: H, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{t('adminDash.chart.noData')}</Typography>
    </Box>;
  }
  const vals  = pts.map((p) => p.v);
  const maxV  = Math.max(...vals, 1);
  const xStep = (W - PAD.l - PAD.r) / (pts.length - 1);
  const yS    = (v) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / maxV);
  const coordsStr = pts.map((p, i) => `${PAD.l + i * xStep},${yS(p.v)}`).join(' L ');
  const area  = `M ${PAD.l},${H - PAD.b} L ${PAD.l},${yS(pts[0].v)} L ${coordsStr} L ${PAD.l + (pts.length - 1) * xStep},${H - PAD.b} Z`;
  const line  = `M ${PAD.l},${yS(pts[0].v)} L ${coordsStr}`;
  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 260, display: 'block' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = PAD.t + (H - PAD.t - PAD.b) * f;
          return <g key={f}>
            <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="#F0F4F8" strokeWidth="1" />
            <text x={PAD.l - 5} y={y + 4} fontSize="8" fill="#9E9E9E" textAnchor="end">{Math.round(maxV * (1 - f))}</text>
          </g>;
        })}
        <path d={area} fill={fill} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => {
          const cx = PAD.l + i * xStep;
          const cy = yS(p.v);
          const show = pts.length <= 14 || i % Math.ceil(pts.length / 12) === 0 || i === pts.length - 1;
          return <g key={i}>
            <circle cx={cx} cy={cy} r="3" fill="#fff" stroke={color} strokeWidth="2" />
            {show && <text x={cx} y={H - PAD.b + 13} fontSize="7.5" fill="#9E9E9E" textAnchor="middle">{p.l}</text>}
          </g>;
        })}
      </svg>
    </Box>
  );
};

const DonutChart = ({ slices }) => {
  const { t } = useTranslation();
  const R = 65; const CX = 85; const CY = 85; const thick = 22;
  const total = slices.reduce((s, sl) => s + sl.value, 0) || 1;
  let cursor = -Math.PI / 2;
  const arcs = slices.map((sl) => {
    const angle = (sl.value / total) * 2 * Math.PI;
    const x1 = CX + R * Math.cos(cursor);
    const y1 = CY + R * Math.sin(cursor);
    cursor += angle;
    const x2 = CX + R * Math.cos(cursor);
    const y2 = CY + R * Math.sin(cursor);
    const large = angle > Math.PI ? 1 : 0;
    return { d: `M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`, color: sl.color, label: sl.label, value: sl.value, pct: Math.round((sl.value / total) * 100) };
  });
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <svg width={170} height={170} viewBox="0 0 170 170" style={{ flexShrink: 0 }}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#F0F4F8" strokeWidth={thick} />
        {arcs.map((a, i) => (
          <path key={i} d={a.d} fill="none" stroke={a.color} strokeWidth={thick} strokeLinecap="butt" />
        ))}
        <text x={CX} y={CY - 5} textAnchor="middle" fontSize="20" fontWeight="800" fill="#1A2332">{total}</text>
        <text x={CX} y={CY + 11} textAnchor="middle" fontSize="9" fill="#9E9E9E">{t('adminDash.chart.totalUsers')}</text>
      </svg>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
        {arcs.filter((a) => a.value > 0).map((a, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: a.color, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 11, color: '#4B5563' }}>{a.label}</Typography>
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#1A2332', ml: 'auto', pl: 2 }}>{a.pct}%</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const OccupancyBars = ({ trend, totalBeds }) => {
  const { t } = useTranslation();
  const maxCount = Math.max(...trend.map((r) => r.admitted_count), 1);
  if (!trend.length) return <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'center', py: 2 }}>{t('adminDash.beds.noData')}</Typography>;
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: 90, overflowX: 'auto', pb: 0.5 }}>
      {trend.map((r, i) => {
        const pct  = totalBeds > 0 ? Math.round((r.admitted_count / totalBeds) * 100) : Math.round((r.admitted_count / maxCount) * 100);
        const barH = Math.max(4, Math.round((r.admitted_count / maxCount) * 72));
        const label = r.period_start ? format(new Date(r.period_start), 'dd/MM') : '';
        const fill  = pct >= 80 ? C.red : pct >= 50 ? C.orange : C.green;
        return (
          <Tooltip key={i} title={`${label}: ${r.admitted_count} admitted (${pct}%)`} arrow>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.3, cursor: 'default', minWidth: 22 }}>
              <Typography sx={{ fontSize: 7, color: fill, fontWeight: 700 }}>{pct}%</Typography>
              <Box sx={{ width: 14, height: barH, bgcolor: fill, borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
              <Typography sx={{ fontSize: 6.5, color: 'text.secondary', transform: 'rotate(-40deg)', transformOrigin: 'top left', mt: 0.5, whiteSpace: 'nowrap' }}>{label}</Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
};

const ApprovalChip = ({ status }) => {
  const { t } = useTranslation();
  const map = {
    approved: { label: t('adminDash.status.approved'), bg: '#E8F5E9', color: C.green },
    pending:  { label: t('adminDash.status.pending'),  bg: '#FFF3E0', color: C.orange },
    rejected: { label: t('adminDash.status.rejected'), bg: '#FFEBEE', color: C.red },
  };
  const s = map[(status || '').toLowerCase()] || { label: status || '—', bg: '#F5F5F5', color: C.grey };
  return <Box sx={{ display: 'inline-block', bgcolor: s.bg, color: s.color, borderRadius: '8px', px: 1.2, py: 0.3, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{s.label}</Box>;
};

// ── Edit dialog (used in Hospitals + Doctors) ─────────────────────────────────
function EditDialog({ open, onClose, title, fields, initialValues, onSave, saving }) {
  const { t } = useTranslation();
  const [vals, setVals] = useState(initialValues || {});
  useEffect(() => { setVals(initialValues || {}); }, [initialValues, open]);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{title}</Typography>
        <IconButton size="small" onClick={onClose}><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, pt: 0.5 }}>
          {fields.map((f) => (
            <TextField key={f.key} label={f.label} size="small" fullWidth={!f.half}
              sx={{ flex: f.half ? '1 1 45%' : '1 1 100%', minWidth: f.half ? 160 : undefined }}
              type={f.type || 'text'} value={vals[f.key] ?? ''}
              onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))} />
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button>
        <Button variant="contained" startIcon={saving ? <CircularProgress size={14} /> : <SaveIcon />}
          disabled={saving} onClick={() => onSave(vals)}>{t('common.save')}</Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Reset password dialog ─────────────────────────────────────────────────────
function ResetPwDialog({ open, onClose, target, onDone }) {
  const { t } = useTranslation();
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const handle = async () => {
    if (pw.length < 8) { setError(t('adminDash.resetPw.minChars')); return; }
    setSaving(true); setError('');
    try {
      await api.post(`/geo-admin/hospitals/${target?.userId}/reset-password`, { newPassword: pw });
      setPw(''); onDone(); onClose();
    } catch (e) { setError(e.response?.data?.error || t('common.error')); }
    finally { setSaving(false); }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>{t('adminDash.resetPw.title', { name: target?.name })}</DialogTitle>
      <DialogContent dividers>
        {error && <Typography color="error" sx={{ fontSize: 12, mb: 1 }}>{error}</Typography>}
        <TextField label={t('adminDash.resetPw.label')} fullWidth size="small" type={show ? 'text' : 'password'}
          value={pw} onChange={(e) => setPw(e.target.value)}
          InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShow((s) => !s)}>{show ? <VisibilityOffIcon /> : <VisibilityIcon />}</IconButton></InputAdornment> }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button>
        <Button variant="contained" color="warning" disabled={saving || pw.length < 8} onClick={handle}
          startIcon={saving ? <CircularProgress size={14} /> : <LockResetIcon />}>{t('common.reset')}</Button>
      </DialogActions>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const AdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const langLocale = { en: 'en-GB', hi: 'hi-IN', or: 'or-IN', ml: 'ml-IN', mr: 'mr-IN', te: 'te-IN', ta: 'ta-IN', kn: 'kn-IN', bn: 'bn-IN' };
  const locale = langLocale[i18n.language] || 'en-GB';
  const [active, setActive]     = useState('overview');
  const [collapsed, setCollapsed] = useState(false);   // sidebar collapsed state
  const [loading, setLoading]   = useState(true);

  // ── shared data ──────────────────────────────────────────────────────────
  const [roleCounts, setRoleCounts]           = useState({});
  const [approvalCounts, setApprovalCounts]   = useState({ pending: 0, approved: 0, rejected: 0 });
  const [platformStats, setPlatformStats]     = useState({ totalAppointments: 0, appointmentsServed: 0, demoRequestsCount: 0 });
  const [pendingUsers, setPendingUsers]       = useState([]);
  const [allUsers, setAllUsers]               = useState([]);
  const [pendingProviders, setPendingProviders] = useState([]);
  const [hospitals, setHospitals]             = useState([]);
  const [doctors, setDoctors]                 = useState([]);
  const [demoRequests, setDemoRequests]       = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [bedsSummary, setBedsSummary]         = useState(null);
  const [bedsTrend, setBedsTrend]             = useState([]);
  const [trendPeriod, setTrendPeriod]         = useState('daily');
  const [labStats, setLabStats]               = useState(null);
  const [labProviders, setLabProviders]       = useState([]);
  const [labSearch, setLabSearch]             = useState('');
  const [labCityFilter, setLabCityFilter]     = useState('all');
  const [labTypeFilter, setLabTypeFilter]     = useState('all');
  const [walkinPatients, setWalkinPatients]   = useState([]);
  const [walkinSearch, setWalkinSearch]       = useState('');
  const [walkinCard, setWalkinCard]           = useState(null);   // { email, tempPassword, patientName, ... }
  const [cardLoading, setCardLoading]         = useState(null);   // patientId being processed


  // ── chart state ──────────────────────────────────────────────────────────
  const [chartPeriod, setChartPeriod] = useState('weekly');
  const [chartData, setChartData]     = useState([]);
  const [chartLoading, setChartLoading] = useState(false);

  // ── section-specific UI state ─────────────────────────────────────────────
  const [actionLoading, setActionLoading] = useState(null);
  const [userSearch, setUserSearch]       = useState('');
  const [roleFilter, setRoleFilter]       = useState('all');
  const [editHospital, setEditHospital]   = useState(null);
  const [editDoctor, setEditDoctor]       = useState(null);
  const [resetTarget, setResetTarget]     = useState(null);
  const [savingEdit, setSavingEdit]       = useState(false);
  const [snack, setSnack]                 = useState('');
  const [trendLoading, setTrendLoading]   = useState(false);

  // ── hospital detail drill-down ────────────────────────────────────────────
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [hospitalDetail, setHospitalDetail]     = useState(null);
  const [detailLoading, setDetailLoading]       = useState(false);

  const notify = (msg) => { setSnack(msg); setTimeout(() => setSnack(''), 3000); };

  // ── chart builder ─────────────────────────────────────────────────────────
  const buildChart = useCallback((appts, period) => {
    if (!appts?.length) return [];
    if (period === 'monthly') {
      const b = {};
      for (let i = 11; i >= 0; i--) { const k = format(subMonths(new Date(), i), 'MMM yy'); b[k] = 0; }
      appts.forEach((a) => { const d = a.appointment_date || a.created_at; if (!d) return; const k = format(new Date(d), 'MMM yy'); if (b[k] !== undefined) b[k]++; });
      return Object.entries(b).map(([l, v]) => ({ l, v }));
    }
    if (period === 'weekly') {
      const b = {};
      for (let i = 11; i >= 0; i--) { const k = format(subDays(new Date(), i * 7), 'dd/MM'); b[k] = 0; }
      appts.forEach((a) => { const d = a.appointment_date || a.created_at; if (!d) return; const dt = new Date(d); const k = format(subDays(dt, dt.getDay()), 'dd/MM'); if (b[k] !== undefined) b[k]++; });
      return Object.entries(b).map(([l, v]) => ({ l, v }));
    }
    // daily – last 30 days
    const b = {};
    for (let i = 29; i >= 0; i--) { const k = format(subDays(new Date(), i), 'dd/MM'); b[k] = 0; }
    appts.forEach((a) => { const d = a.appointment_date || a.created_at; if (!d) return; const k = format(new Date(d), 'dd/MM'); if (b[k] !== undefined) b[k]++; });
    return Object.entries(b).map(([l, v]) => ({ l, v }));
  }, []);

  // ── load all ─────────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [usersR, pendingR, statsR, pendProvR, bedsR, labsR, apptR,
             hospitalsR, doctorsR, demosR, labProvsR, walkinR] = await Promise.allSettled([
        api.get('/users'),
        api.get('/users/pending'),
        api.get('/geo-admin/stats'),
        api.get('/providers/pending'),
        api.get('/beds/summary'),
        api.get('/lab-requests/stats'),
        api.get('/appointments'),
        api.get('/geo-admin/hospitals'),
        api.get('/geo-admin/doctors'),
        api.get('/demo-requests'),
        api.get('/providers', { params: { type: 'lab', showAll: 'true' } }),
        api.get('/geo-admin/walkin-patients'),
      ]);

      const rawUsers = usersR.status === 'fulfilled' ? (usersR.value.data?.users || []) : [];
      setAllUsers(rawUsers);
      const rMap = {}; const aMap = { pending: 0, approved: 0, rejected: 0 };
      rawUsers.forEach((u) => {
        const r = (u.role || 'other').toLowerCase(); rMap[r] = (rMap[r] || 0) + 1;
        const s = (u.approval_status || 'approved').toLowerCase(); if (aMap[s] !== undefined) aMap[s]++;
      });
      // Use provider count for labs (imported labs live in providers table, not users)
      const labProvsList = labProvsR.status === 'fulfilled' ? (labProvsR.value.data?.providers || []) : [];
      rMap['lab'] = labProvsList.length;
      setRoleCounts(rMap); setApprovalCounts(aMap);
      setPendingUsers(pendingR.status === 'fulfilled' ? (pendingR.value.data?.users || []) : []);
      setPendingProviders(pendProvR.status === 'fulfilled' ? (pendProvR.value.data?.providers || []) : []);

      if (statsR.status === 'fulfilled') {
        const s = statsR.value.data || {};
        setPlatformStats({ totalAppointments: s.totalAppointments || 0, appointmentsServed: s.appointmentsServed || 0, demoRequestsCount: s.demoRequestsCount || 0 });
      }
      if (bedsR.status === 'fulfilled') setBedsSummary(bedsR.value.data);
      if (labsR.status === 'fulfilled') setLabStats(labsR.value.data);

      const appts = apptR.status === 'fulfilled' ? (apptR.value.data?.appointments || []) : [];
      setAllAppointments(appts);
      setChartData(buildChart(appts, chartPeriod));

      setHospitals(hospitalsR.status === 'fulfilled' ? (hospitalsR.value.data?.hospitals || []) : []);
      setDoctors(doctorsR.status === 'fulfilled' ? (doctorsR.value.data?.doctors || []) : []);
      setDemoRequests(demosR.status === 'fulfilled' ? (demosR.value.data?.requests || []) : []);
      setLabProviders(labProvsList);
      setWalkinPatients(walkinR.status === 'fulfilled' ? (walkinR.value.data?.patients || []) : []);
    } catch (e) { console.error('[AdminDashboard] loadAll', e); }
    finally { setLoading(false); }
  }, [buildChart, chartPeriod]);

  const loadTrend = useCallback(async (period) => {
    setTrendLoading(true);
    try { const res = await api.get('/beds/trend', { params: { period } }); setBedsTrend(res.data?.trend || []); }
    catch (_) { setBedsTrend([]); } finally { setTrendLoading(false); }
  }, []);

  const loadHospitalDetail = useCallback(async (hospital) => {
    setSelectedHospital(hospital);
    setHospitalDetail(null);
    setDetailLoading(true);
    try {
      const res = await api.get(`/beds/hospital/${hospital.id}`);
      setHospitalDetail(res.data);
    } catch (_) { setHospitalDetail({ departments: [] }); }
    finally { setDetailLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { loadTrend(trendPeriod); }, [trendPeriod, loadTrend]);

  const handleChartPeriod = (_, v) => {
    if (!v) return;
    setChartPeriod(v); setChartLoading(true);
    setTimeout(() => { setChartData(buildChart(allAppointments, v)); setChartLoading(false); }, 0);
  };

  // ── user actions ──────────────────────────────────────────────────────────
  const handleUserAction = async (id, action) => {
    setActionLoading(id + action);
    try { await api.patch(`/users/${id}/${action}`); await loadAll(); notify(`User ${action}d`); }
    catch (e) { notify(e.response?.data?.error || 'Error'); } finally { setActionLoading(null); }
  };
  const handleProviderAction = async (id, action) => {
    setActionLoading('prov' + id + action);
    try { await api.patch(`/providers/${id}/${action}`); await loadAll(); notify(`Provider ${action}d`); }
    catch (e) { notify(e.response?.data?.error || 'Error'); } finally { setActionLoading(null); }
  };

  // ── hospital actions ──────────────────────────────────────────────────────
  const handleSaveHospital = async (vals) => {
    setSavingEdit(true);
    try { await api.put(`/geo-admin/hospitals/${editHospital.id}`, vals); setEditHospital(null); notify('Hospital updated'); loadAll(); }
    catch (e) { notify(e.response?.data?.error || 'Error'); } finally { setSavingEdit(false); }
  };
  const handleSaveDoctor = async (vals) => {
    setSavingEdit(true);
    try { await api.put(`/geo-admin/doctors/${editDoctor.id}`, vals); setEditDoctor(null); notify('Doctor updated'); loadAll(); }
    catch (e) { notify(e.response?.data?.error || 'Error'); } finally { setSavingEdit(false); }
  };
  const handleDemoStatus = async (id, status) => {
    try { await api.patch(`/demo-requests/${id}/status`, { status }); setDemoRequests((prev) => prev.map((r) => r.id === id ? { ...r, status } : r)); notify(`Status → ${status}`); }
    catch (e) { notify('Error updating status'); }
  };

  // ── derived ───────────────────────────────────────────────────────────────
  const totalPending    = pendingUsers.length + pendingProviders.length;
  const totalUsers      = Object.values(roleCounts).reduce((s, v) => s + v, 0);
  const bedTotals       = bedsSummary?.totals || { department_count: 0, total_beds: 0, occupied_beds: 0, available_beds: 0 };
  const occPct          = bedTotals.total_beds > 0 ? Math.round((bedTotals.occupied_beds / bedTotals.total_beds) * 100) : 0;
  const kpiVals         = { totalAppointments: platformStats.totalAppointments, appointmentsServed: platformStats.appointmentsServed, demoRequests: platformStats.demoRequestsCount, pendingApprovals: totalPending };
  const sparkline       = chartData.map((d) => d.v);
  const donutSlices     = ROLES.map((rc) => ({ label: t('adminDash.roles.' + rc.role), value: roleCounts[rc.role] || 0, color: rc.color }));
  const filteredUsers   = allUsers.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (!userSearch) return true;
    return [u.first_name, u.last_name, u.email, u.role].filter(Boolean).join(' ').toLowerCase().includes(userSearch.toLowerCase());
  });
  const recentActivity  = [
    ...pendingUsers.slice(0, 3).map((u) => ({ id: 'u' + u.id, title: t('adminDash.activity.newRegistration', { role: t('adminDash.roles.' + (u.role || 'user')) }), name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email, time: u.created_at, color: C.blue, bg: '#E3F2FD', icon: <PersonAddRoundedIcon /> })),
    ...pendingProviders.slice(0, 3).map((p) => ({ id: 'p' + p.id, title: t('adminDash.activity.providerRequest', { type: t('adminDash.roles.' + (p.type || 'user')) }), name: p.name || p.email || '—', time: p.created_at, color: C.green, bg: '#E8F5E9', icon: <AssignmentRoundedIcon /> })),
  ].sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0)).slice(0, 6);

  // ── loading spinner ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <Box sx={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', bgcolor: '#F0F4F8', mx: { xs: -1, sm: -2, md: -3 }, mt: { xs: -1, sm: -2, md: -3 } }}>
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress sx={{ color: C.pink }} />
          <Typography sx={{ mt: 1.5, fontSize: 13, color: 'text.secondary' }}>Loading dashboard…</Typography>
        </Box>
      </Box>
    );
  }

  // ── helper: table cell style ──────────────────────────────────────────────
  const TC = { fontSize: 12, py: 1.2 };
  const TH = { fontSize: 10, fontWeight: 700, color: '#9CA3AF', py: 1, textTransform: 'uppercase', letterSpacing: 0.4, bgcolor: '#FAFBFC', whiteSpace: 'nowrap' };

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <Box sx={{
      display: 'flex',
      height: { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' },
      mx: { xs: -1, sm: -2, md: -3 },
      mt: { xs: -1, sm: -2, md: -3 },
      mb: { xs: -1, sm: -2, md: -3 },
      overflow: 'hidden',
    }}>

      {/* ════════════════════════════════════════════════════════════════════
           SIDEBAR
      ════════════════════════════════════════════════════════════════════ */}
      <Box sx={{
        width: collapsed ? 56 : SIDEBAR_W,
        bgcolor: SIDEBAR_BG,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        transition: 'width 0.2s ease',
        overflow: 'hidden',
        zIndex: 10,
      }}>
        {/* Brand + collapse toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', px: collapsed ? 0 : 2, py: 2, borderBottom: '1px solid rgba(255,255,255,0.07)', minHeight: 56 }}>
          {!collapsed && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 }}>{t('adminDash.sidebar.adminPanel')}</Typography>
            </Box>
          )}
          <IconButton size="small" onClick={() => setCollapsed((c) => !c)} sx={{ color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#fff', bgcolor: SIDEBAR_HOVER } }}>
            {collapsed ? <MenuIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
          </IconButton>
        </Box>

        {/* Nav items */}
        <Box sx={{ flex: 1, overflowY: 'auto', py: 1, '&::-webkit-scrollbar': { width: 0 } }}>
          {NAV.map((item) => {
            const isActive = active === item.id;
            return (
              <React.Fragment key={item.id}>
              <Tooltip title={collapsed ? t('adminDash.nav.' + item.id) : ''} placement="right" arrow>
                <Box
                  onClick={() => { if (item.href) { navigate(item.href); } else { setActive(item.id); setSelectedHospital(null); setHospitalDetail(null); if (item.id !== 'users') setRoleFilter('all'); } }}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 1.5,
                    px: collapsed ? 1.5 : 2, py: 1.2,
                    mx: 1, borderRadius: 2, mb: 0.3,
                    cursor: 'pointer', transition: 'all 0.15s',
                    bgcolor: isActive ? SIDEBAR_ACTIVE : 'transparent',
                    borderLeft: isActive && !collapsed ? `3px solid ${item.color}` : '3px solid transparent',
                    '&:hover': { bgcolor: isActive ? SIDEBAR_ACTIVE : SIDEBAR_HOVER },
                  }}
                >
                  <Box sx={{ color: isActive ? '#fff' : item.color, display: 'flex', flexShrink: 0 }}>
                    {React.cloneElement(item.icon, { sx: { fontSize: 19 } })}
                  </Box>
                  {!collapsed && (
                    <Typography sx={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? '#fff' : 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap' }}>
                      {t('adminDash.nav.' + item.id)}
                    </Typography>
                  )}
                  {/* Badge for pending count on Overview */}
                  {!collapsed && item.id === 'overview' && totalPending > 0 && (
                    <Box sx={{ ml: 'auto', bgcolor: C.orange, borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography sx={{ fontSize: 9, fontWeight: 800, color: '#fff' }}>{totalPending > 99 ? '99+' : totalPending}</Typography>
                    </Box>
                  )}
                </Box>
              </Tooltip>
              {/* Sub-filters under Users when sidebar expanded */}
              {!collapsed && item.id === 'users' && active === 'users' && (
                <Box sx={{ ml: 3, mb: 0.5 }}>
                  {[
                    { role: 'all',      label: t('adminDash.userSub.all'),       count: allUsers.length },
                    { role: 'hospital', label: t('adminDash.userSub.hospitals'), count: roleCounts['hospital'] ?? 0 },
                    { role: 'doctor',   label: t('adminDash.userSub.doctors'),   count: roleCounts['doctor'] ?? 0 },
                    { role: 'patient',  label: t('adminDash.userSub.patients'),  count: roleCounts['patient'] ?? 0 },
                    { role: 'lab',      label: t('adminDash.userSub.labs'),      count: roleCounts['lab'] ?? 0 },
                  ].map(({ role, label, count }) => {
                    const isSub = roleFilter === role;
                    return (
                      <Box key={role} onClick={() => setRoleFilter(role)}
                        sx={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          px: 1.5, py: 0.6, borderRadius: 1.5, mb: 0.2, cursor: 'pointer',
                          bgcolor: isSub ? 'rgba(96,165,250,0.18)' : 'transparent',
                          '&:hover': { bgcolor: 'rgba(255,255,255,0.07)' },
                        }}
                      >
                        <Typography sx={{ fontSize: 11.5, color: isSub ? '#93C5FD' : 'rgba(255,255,255,0.55)', fontWeight: isSub ? 700 : 400 }}>
                          {label}
                        </Typography>
                        <Box sx={{ bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, px: 0.7, py: 0.1 }}>
                          <Typography sx={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>{count}</Typography>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )}
              </React.Fragment>
            );
          })}
        </Box>

        {/* User footer */}
        {!collapsed && (
          <Box sx={{ p: 1.5, borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ width: 30, height: 30, bgcolor: SIDEBAR_ACTIVE, fontSize: 12, fontWeight: 700 }}>
              {((user?.firstName || user?.email || 'A')[0]).toUpperCase()}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.firstName || user?.email?.split('@')[0] || 'Admin'}
              </Typography>
              <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.4)' }}>{t('adminDash.sidebar.superAdmin')}</Typography>
            </Box>
          </Box>
        )}
      </Box>

      {/* ════════════════════════════════════════════════════════════════════
           MAIN CONTENT AREA
      ════════════════════════════════════════════════════════════════════ */}
      <Box sx={{ flex: 1, overflowY: 'auto', bgcolor: '#F0F4F8', display: 'flex', flexDirection: 'column' }}>

        {/* Top bar */}
        <Box sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8ECF0', px: 3, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <Box>
            <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#1A2332' }}>
              {t('adminDash.nav.' + active)}
            </Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
              {new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Typography>
          </Box>
          <Tooltip title={t('adminDash.refreshAll')}>
            <IconButton onClick={loadAll} sx={{ bgcolor: '#F0F4F8', borderRadius: 2 }}>
              <RefreshRoundedIcon sx={{ fontSize: 18, color: '#6B7280' }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Snack */}
        {snack && (
          <Box sx={{ bgcolor: '#E8F5E9', borderBottom: '1px solid #C8E6C9', px: 3, py: 1 }}>
            <Typography sx={{ fontSize: 12, color: C.green, fontWeight: 600 }}>{snack}</Typography>
          </Box>
        )}

        {/* Section content */}
        <Box sx={{ p: 3, flex: 1 }}>

          {/* ══════════════════════════════════════════════════════════════
               SECTION: OVERVIEW
          ══════════════════════════════════════════════════════════════ */}
          {active === 'overview' && (
            <Box>
              {/* 6 role cards */}
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
                {ROLES.map(({ role, icon, color, bg }) => (
                  <RoleCard key={role} icon={icon} label={t('adminDash.roles.' + role)} value={roleCounts[role] ?? 0} color={color} bg={bg} />
                ))}
              </Box>

              {/* Trend chart + donut */}
              <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
                <Paper elevation={0} sx={{ flex: '1 1 56%', minWidth: 260, borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography sx={{ fontSize: 14, fontWeight: 800, color: '#1A2332' }}>{t('adminDash.overview.apptTrend')}</Typography>
                      <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                        <Box><Typography sx={{ fontSize: 22, fontWeight: 900, color: C.pink, lineHeight: 1 }}>{platformStats.totalAppointments}</Typography><Typography sx={{ fontSize: 9, color: 'text.secondary', fontWeight: 600 }}>{t('adminDash.overview.totalAllTime')}</Typography></Box>
                        <Box><Typography sx={{ fontSize: 22, fontWeight: 900, color: C.green, lineHeight: 1 }}>{platformStats.appointmentsServed}</Typography><Typography sx={{ fontSize: 9, color: 'text.secondary', fontWeight: 600 }}>{t('adminDash.overview.served')}</Typography></Box>
                      </Box>
                    </Box>
                    <ToggleButtonGroup value={chartPeriod} exclusive onChange={handleChartPeriod} size="small"
                      sx={{ '& .MuiToggleButton-root': { fontSize: 10, py: 0.4, px: 1.2, textTransform: 'none', fontWeight: 600 }, '& .Mui-selected': { bgcolor: `${C.pink} !important`, color: '#fff !important' } }}>
                      {['daily', 'weekly', 'monthly'].map((p) => <ToggleButton key={p} value={p}>{t('adminDash.chart.' + p)}</ToggleButton>)}
                    </ToggleButtonGroup>
                  </Box>
                  {chartLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={22} sx={{ color: C.pink }} /></Box> : <AreaChart data={chartData} color={C.pink} />}
                </Paper>

                <Paper elevation={0} sx={{ flex: '1 1 36%', minWidth: 230, borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 800, color: '#1A2332' }}>{t('adminDash.overview.userDist')}</Typography>
                    <Chip label={`${totalUsers} ${t('adminDash.overview.totalLabel')}`} size="small" sx={{ fontSize: 10, height: 20, bgcolor: '#E3F2FD', color: C.blue, fontWeight: 700 }} />
                  </Box>
                  <DonutChart slices={donutSlices} />
                  <Box sx={{ display: 'flex', gap: 1, mt: 1.5, pt: 1.5, borderTop: '1px solid #F0F4F8' }}>
                    {[{ label: t('adminDash.status.approved'), value: approvalCounts.approved, color: C.green, bg: '#E8F5E9' }, { label: t('adminDash.status.pending'), value: approvalCounts.pending, color: C.orange, bg: '#FFF3E0' }, { label: t('adminDash.status.rejected'), value: approvalCounts.rejected, color: C.red, bg: '#FFEBEE' }].map((s) => (
                      <Box key={s.label} sx={{ flex: 1, textAlign: 'center', bgcolor: s.bg, borderRadius: 2, py: 0.8 }}>
                        <Typography sx={{ fontSize: 16, fontWeight: 800, color: s.color }}>{s.value}</Typography>
                        <Typography sx={{ fontSize: 9, color: s.color, fontWeight: 700 }}>{s.label}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Paper>
              </Box>

              {/* 4 KPI banners */}
              <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
                {KPI_CONFIG.map(({ key, icon, grad }) => (
                  <KpiCard key={key} label={t('adminDash.kpi.' + key)} value={kpiVals[key]} icon={icon} grad={grad}
                    sparkline={key === 'totalAppointments' || key === 'appointmentsServed' ? sparkline : undefined} />
                ))}
              </Box>

              {/* Activity + Pending approvals */}
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Paper elevation={0} sx={{ flex: '1 1 33%', minWidth: 230, borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                  <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('adminDash.overview.recentActivities')}</Typography>
                    <Chip label={t('adminDash.overview.live')} size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#E8F5E9', color: C.green, fontWeight: 700 }} />
                  </Box>
                  {recentActivity.length === 0
                    ? <Box sx={{ p: 3, textAlign: 'center' }}><CheckCircleRoundedIcon sx={{ fontSize: 28, color: C.green, mb: 0.5 }} /><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{t('adminDash.overview.noPendingActivity')}</Typography></Box>
                    : recentActivity.map((act) => (
                      <Box key={act.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, px: 2, py: 1.2, borderBottom: '1px solid #F9FAFB', '&:last-child': { borderBottom: 0 } }}>
                        <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: act.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: act.color, flexShrink: 0 }}>
                          {React.cloneElement(act.icon, { sx: { fontSize: 16 } })}
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontSize: 11, fontWeight: 600, color: '#1A2332', lineHeight: 1.3 }}>{act.title}</Typography>
                          <Typography sx={{ fontSize: 10, color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{act.name}</Typography>
                          {act.time && <Typography sx={{ fontSize: 9, color: '#9CA3AF' }}>{new Date(act.time).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Typography>}
                        </Box>
                      </Box>
                    ))
                  }
                </Paper>

                <Paper elevation={0} sx={{ flex: '1 1 55%', minWidth: 260, borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                  <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('adminDash.overview.pendingApprovals')}</Typography>
                      {totalPending > 0 && <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Typography sx={{ fontSize: 9, fontWeight: 800, color: '#fff' }}>{totalPending}</Typography></Box>}
                    </Box>
                    <Button size="small" onClick={() => setActive('users')} sx={{ fontSize: 10, textTransform: 'none', color: C.blue }}>{t('adminDash.overview.seeAllUsers')}</Button>
                  </Box>
                  {totalPending === 0
                    ? <Box sx={{ p: 3, textAlign: 'center' }}><CheckCircleRoundedIcon sx={{ fontSize: 28, color: C.green, mb: 0.5 }} /><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{t('adminDash.overview.allUpToDate')}</Typography></Box>
                    : <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small" sx={{ minWidth: 480 }}>
                          <TableHead><TableRow>
                            {[t('adminDash.col.nameEntity'), t('adminDash.col.role'), t('adminDash.col.type'), t('adminDash.col.date'), t('adminDash.col.status'), t('adminDash.col.actions')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}
                          </TableRow></TableHead>
                          <TableBody>
                            {pendingUsers.slice(0, 5).map((u) => (
                              <TableRow key={`u-${u.id}`} hover sx={{ '&:last-child td': { border: 0 } }}>
                                <TableCell sx={TC}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Avatar sx={{ width: 24, height: 24, bgcolor: '#E3F2FD', color: C.blue, fontSize: 10 }}>{((u.first_name || u.email || '?')[0]).toUpperCase()}</Avatar><Typography sx={{ fontSize: 12, fontWeight: 600 }}>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email}</Typography></Box></TableCell>
                                <TableCell sx={TC}><Box sx={{ display: 'inline-block', bgcolor: '#F0F4F8', color: '#374151', borderRadius: 1, px: 1, py: 0.2, fontSize: 10, fontWeight: 600, textTransform: 'capitalize' }}>{u.role}</Box></TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{t('adminDash.approval.user')}</TableCell>
                                <TableCell sx={{ ...TC, whiteSpace: 'nowrap', color: '#6B7280' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}</TableCell>
                                <TableCell sx={TC}><ApprovalChip status="pending" /></TableCell>
                                <TableCell sx={TC}><Stack direction="row" spacing={0.5}>
                                  <IconButton size="small" disabled={actionLoading === u.id + 'approve'} onClick={() => handleUserAction(u.id, 'approve')} sx={{ color: C.green, p: 0.5 }}>{actionLoading === u.id + 'approve' ? <CircularProgress size={12} /> : <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />}</IconButton>
                                  <IconButton size="small" disabled={actionLoading === u.id + 'reject'} onClick={() => handleUserAction(u.id, 'reject')} sx={{ color: C.red, p: 0.5 }}>{actionLoading === u.id + 'reject' ? <CircularProgress size={12} /> : <CancelRoundedIcon sx={{ fontSize: 16 }} />}</IconButton>
                                </Stack></TableCell>
                              </TableRow>
                            ))}
                            {pendingProviders.slice(0, 5).map((p) => (
                              <TableRow key={`p-${p.id}`} hover sx={{ '&:last-child td': { border: 0 } }}>
                                <TableCell sx={TC}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Avatar sx={{ width: 24, height: 24, bgcolor: '#E8F5E9', color: C.green, fontSize: 10 }}>{((p.name || p.email || '?')[0]).toUpperCase()}</Avatar><Typography sx={{ fontSize: 12, fontWeight: 600 }}>{p.name || p.email || '—'}</Typography></Box></TableCell>
                                <TableCell sx={TC}><Box sx={{ display: 'inline-block', bgcolor: '#F0F4F8', color: '#374151', borderRadius: 1, px: 1, py: 0.2, fontSize: 10, fontWeight: 600, textTransform: 'capitalize' }}>{p.type || '—'}</Box></TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{t('adminDash.approval.provider')}</TableCell>
                                <TableCell sx={{ ...TC, whiteSpace: 'nowrap', color: '#6B7280' }}>{p.created_at ? new Date(p.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}</TableCell>
                                <TableCell sx={TC}><ApprovalChip status="pending" /></TableCell>
                                <TableCell sx={TC}><Stack direction="row" spacing={0.5}>
                                  <IconButton size="small" disabled={actionLoading === 'prov' + p.id + 'approve'} onClick={() => handleProviderAction(p.id, 'approve')} sx={{ color: C.green, p: 0.5 }}>{actionLoading === 'prov' + p.id + 'approve' ? <CircularProgress size={12} /> : <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />}</IconButton>
                                  <IconButton size="small" disabled={actionLoading === 'prov' + p.id + 'reject'} onClick={() => handleProviderAction(p.id, 'reject')} sx={{ color: C.red, p: 0.5 }}>{actionLoading === 'prov' + p.id + 'reject' ? <CircularProgress size={12} /> : <CancelRoundedIcon sx={{ fontSize: 16 }} />}</IconButton>
                                </Stack></TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </Box>
                  }
                </Paper>
              </Box>
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: USERS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'users' && (
            <Box>
              <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
                {ROLES.map(({ role, icon, color, bg }) => (
                  <Box key={role} onClick={() => { setRoleFilter(r => r === role ? 'all' : role); }} sx={{ cursor: 'pointer', outline: roleFilter === role ? `2px solid ${color}` : 'none', borderRadius: 2 }}>
                    <RoleCard icon={icon} label={t('adminDash.roles.' + role)} value={roleCounts[role] ?? 0} color={color} bg={bg} />
                  </Box>
                ))}
              </Box>
              <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('adminDash.users.title', { count: filteredUsers.length })}</Typography>
                  {roleFilter !== 'all' && (
                    <Chip label={roleFilter.charAt(0).toUpperCase() + roleFilter.slice(1)} size="small" onDelete={() => setRoleFilter('all')}
                      sx={{ fontSize: 11, height: 22, bgcolor: '#E3F2FD', color: C.blue, fontWeight: 600 }} />
                  )}
                  <Box sx={{ mr: 'auto' }} />
                  <TextField size="small" placeholder={t('adminDash.users.searchPlaceholder')} value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 16, color: '#9CA3AF' }} /></InputAdornment> }}
                    sx={{ width: 240, '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: 12 } }} />
                </Box>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" sx={{ minWidth: 640 }}>
                    <TableHead><TableRow>
                      {[t('adminDash.col.name'), t('adminDash.col.email'), t('adminDash.col.role'), t('adminDash.col.status'), t('adminDash.col.joined'), t('adminDash.col.actions')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}
                    </TableRow></TableHead>
                    <TableBody>
                      {filteredUsers.length === 0 && <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>{t('adminDash.users.noData')}</TableCell></TableRow>}
                      {filteredUsers.map((u) => {
                        const isPending = (u.approval_status || '').toLowerCase() === 'pending';
                        return (
                          <TableRow key={u.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                            <TableCell sx={TC}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Avatar sx={{ width: 26, height: 26, bgcolor: '#E3F2FD', color: C.blue, fontSize: 10, fontWeight: 700 }}>{((u.first_name || u.email || '?')[0]).toUpperCase()}</Avatar>
                              <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || '—'}</Typography>
                            </Box></TableCell>
                            <TableCell sx={{ ...TC, color: '#6B7280', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</TableCell>
                            <TableCell sx={TC}><Box sx={{ display: 'inline-block', bgcolor: '#F0F4F8', color: '#374151', borderRadius: 1, px: 1, py: 0.2, fontSize: 10, fontWeight: 600, textTransform: 'capitalize' }}>{u.role}</Box></TableCell>
                            <TableCell sx={TC}><ApprovalChip status={u.approval_status || 'approved'} /></TableCell>
                            <TableCell sx={{ ...TC, whiteSpace: 'nowrap', color: '#6B7280' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}</TableCell>
                            <TableCell sx={TC}>
                              {isPending && <Stack direction="row" spacing={0.5}>
                                <Tooltip title="Approve"><IconButton size="small" disabled={actionLoading === u.id + 'approve'} onClick={() => handleUserAction(u.id, 'approve')} sx={{ color: C.green, p: 0.5 }}>{actionLoading === u.id + 'approve' ? <CircularProgress size={12} /> : <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />}</IconButton></Tooltip>
                                <Tooltip title="Reject"><IconButton size="small" disabled={actionLoading === u.id + 'reject'} onClick={() => handleUserAction(u.id, 'reject')} sx={{ color: C.red, p: 0.5 }}>{actionLoading === u.id + 'reject' ? <CircularProgress size={12} /> : <CancelRoundedIcon sx={{ fontSize: 16 }} />}</IconButton></Tooltip>
                              </Stack>}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Box>
              </Paper>
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: HOSPITALS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'hospitals' && !selectedHospital && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('adminDash.hospitals.title', { count: hospitals.length })}</Typography>
                <Button size="small" variant="outlined" onClick={loadAll} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('adminDash.btn.refresh')}</Button>
              </Box>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 760 }}>
                  <TableHead><TableRow>{[t('adminDash.col.name'), t('adminDash.col.email'), t('adminDash.col.phone'), t('adminDash.col.address'), t('adminDash.col.license'), t('adminDash.col.status'), t('adminDash.col.actions')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}</TableRow></TableHead>
                  <TableBody>
                    {hospitals.length === 0 && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>{t('adminDash.hospitals.noData')}</TableCell></TableRow>}
                    {hospitals.map((h) => (
                      <TableRow key={h.id} hover sx={{ cursor: 'pointer', '&:last-child td': { border: 0 }, '&:hover': { bgcolor: '#F0F7FF' } }}
                        onClick={() => loadHospitalDetail(h)}>
                        <TableCell sx={{ ...TC, fontWeight: 700, color: C.blue }}>{h.name}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{h.email || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280', whiteSpace: 'nowrap' }}>{h.phone || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280', maxWidth: 200 }}>{[h.address, h.city, h.state].filter(Boolean).join(', ') || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{h.license_number || '—'}</TableCell>
                        <TableCell sx={TC}><Chip label={h.is_active ? t('adminDash.status.active') : t('adminDash.status.inactive')} size="small" sx={{ fontSize: 10, height: 20, bgcolor: h.is_active ? '#E8F5E9' : '#F5F5F5', color: h.is_active ? C.green : '#666' }} /></TableCell>
                        <TableCell sx={TC} onClick={(e) => e.stopPropagation()}><Stack direction="row" spacing={0.5}>
                          <Tooltip title="View Detail"><IconButton size="small" sx={{ p: 0.5, color: C.blue }} onClick={(e) => { e.stopPropagation(); loadHospitalDetail(h); }}><VisibilityIcon sx={{ fontSize: 16 }} /></IconButton></Tooltip>
                          <Tooltip title="Edit"><IconButton size="small" onClick={(e) => { e.stopPropagation(); setEditHospital(h); }} sx={{ p: 0.5 }}><EditIcon sx={{ fontSize: 16 }} /></IconButton></Tooltip>
                          <Tooltip title="Reset Password"><IconButton size="small" color="warning" onClick={(e) => { e.stopPropagation(); setResetTarget({ userId: h.user_id || h.id, name: h.name }); }} sx={{ p: 0.5 }}><LockResetIcon sx={{ fontSize: 16 }} /></IconButton></Tooltip>
                        </Stack></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          )}

          {/* ── Hospital Detail Panel ─────────────────────────────────────── */}
          {active === 'hospitals' && selectedHospital && (
            <Box>
              {/* Header */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
                <Button size="small" variant="outlined" startIcon={<ChevronLeftIcon />}
                  onClick={() => { setSelectedHospital(null); setHospitalDetail(null); }}
                  sx={{ fontSize: 12, textTransform: 'none', borderRadius: 2 }}>
                  {t('adminDash.hospitals.backBtn')}
                </Button>
                <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>{selectedHospital.name}</Typography>
                <Chip label={selectedHospital.is_active ? t('adminDash.status.active') : t('adminDash.status.inactive')} size="small"
                  sx={{ fontSize: 11, bgcolor: selectedHospital.is_active ? '#E8F5E9' : '#F5F5F5', color: selectedHospital.is_active ? C.green : '#666' }} />
              </Box>

              {detailLoading && (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                  <CircularProgress size={36} />
                  <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>{t('adminDash.hospitals.loadingDept')}</Typography>
                </Box>
              )}

              {!detailLoading && hospitalDetail && hospitalDetail.departments?.length === 0 && (
                <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 5, textAlign: 'center' }}>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{t('adminDash.hospitals.noDetail')}</Typography>
                </Paper>
              )}

              {!detailLoading && hospitalDetail && hospitalDetail.departments?.length > 0 && (
                <>
                  {/* Department Cards Grid */}
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 2, mb: 3 }}>
                    {hospitalDetail.departments.map((dept) => {
                      const bedSlices = [
                        { label: 'Occupied', value: Number(dept.occupied_beds) || 0,  color: C.red   },
                        { label: 'Available', value: Number(dept.available_beds) || 0, color: C.green },
                      ];
                      const apptSlices = [
                        { label: 'Completed', value: Number(dept.completed_appointments) || 0, color: C.green  },
                        { label: 'Pending',   value: Number(dept.pending_appointments)   || 0, color: C.orange },
                        { label: 'Other',     value: Math.max(0, (Number(dept.total_appointments) || 0) - (Number(dept.completed_appointments) || 0) - (Number(dept.pending_appointments) || 0)), color: '#B0BEC5' },
                      ].filter((s) => s.value > 0);
                      return (
                        <Paper key={dept.department_id} elevation={0}
                          sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                          {/* Card header */}
                          <Box sx={{ px: 2, py: 1.2, bgcolor: '#F8FAFC', borderBottom: '1px solid #E8ECF0' }}>
                            <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{dept.department_name}</Typography>
                          </Box>
                          <Box sx={{ p: 2 }}>
                            {/* Beds donut */}
                            <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.4, mb: 0.5 }}>{t('adminDash.dept.beds')}</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                              <DonutChart slices={bedSlices.every((s) => s.value === 0) ? [{ label: 'No data', value: 1, color: '#E0E0E0' }] : bedSlices} />
                            </Box>
                            <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#FFF3F3' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.red }}>{dept.occupied_beds ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.occupied')}</Typography>
                              </Box>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#F0FFF4' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.green }}>{dept.available_beds ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.available')}</Typography>
                              </Box>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#F0F7FF' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.blue }}>{dept.total_beds ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.total')}</Typography>
                              </Box>
                            </Stack>

                            {/* Appointments donut */}
                            <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.4, mb: 0.5 }}>{t('adminDash.dept.appts')}</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                              <DonutChart slices={apptSlices.length ? apptSlices : [{ label: 'No data', value: 1, color: '#E0E0E0' }]} />
                            </Box>
                            <Stack direction="row" spacing={1.5}>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#F0FFF4' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.green }}>{dept.completed_appointments ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.completed')}</Typography>
                              </Box>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#FFF8E1' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.orange }}>{dept.pending_appointments ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.pending')}</Typography>
                              </Box>
                              <Box sx={{ flex: 1, textAlign: 'center', p: 0.8, borderRadius: 2, bgcolor: '#F0F7FF' }}>
                                <Typography sx={{ fontSize: 18, fontWeight: 800, color: C.blue }}>{dept.total_appointments ?? 0}</Typography>
                                <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{t('adminDash.dept.total')}</Typography>
                              </Box>
                            </Stack>
                          </Box>
                        </Paper>
                      );
                    })}
                  </Box>

                  {/* Summary Table */}
                  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8' }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('adminDash.hospitals.deptSummary')}</Typography>
                    </Box>
                    <Box sx={{ overflowX: 'auto' }}>
                      <Table size="small" sx={{ minWidth: 680 }}>
                        <TableHead>
                          <TableRow>
                            {[t('adminDash.col.dept'), t('adminDash.col.totalBeds'), t('adminDash.col.occupied'), t('adminDash.col.available'), t('adminDash.col.occupancyPct'), t('adminDash.col.totalAppts'), t('adminDash.col.completed'), t('adminDash.col.pending')].map((h) =>
                              <TableCell key={h} sx={TH}>{h}</TableCell>)}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {hospitalDetail.departments.map((dept) => {
                            const occ = dept.total_beds > 0 ? Math.round((dept.occupied_beds / dept.total_beds) * 100) : 0;
                            return (
                              <TableRow key={dept.department_id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                <TableCell sx={{ ...TC, fontWeight: 600 }}>{dept.department_name}</TableCell>
                                <TableCell sx={TC}>{dept.total_beds ?? 0}</TableCell>
                                <TableCell sx={{ ...TC, color: C.red, fontWeight: 600 }}>{dept.occupied_beds ?? 0}</TableCell>
                                <TableCell sx={{ ...TC, color: C.green, fontWeight: 600 }}>{dept.available_beds ?? 0}</TableCell>
                                <TableCell sx={TC}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <LinearProgress variant="determinate" value={occ}
                                      sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: '#F0F4F8',
                                        '& .MuiLinearProgress-bar': { bgcolor: occ > 80 ? C.red : occ > 50 ? C.orange : C.green } }} />
                                    <Typography sx={{ fontSize: 11, fontWeight: 700, minWidth: 30 }}>{occ}%</Typography>
                                  </Box>
                                </TableCell>
                                <TableCell sx={TC}>{dept.total_appointments ?? 0}</TableCell>
                                <TableCell sx={{ ...TC, color: C.green, fontWeight: 600 }}>{dept.completed_appointments ?? 0}</TableCell>
                                <TableCell sx={{ ...TC, color: C.orange, fontWeight: 600 }}>{dept.pending_appointments ?? 0}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </Box>
                  </Paper>
                </>
              )}
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: DOCTORS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'doctors' && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('adminDash.doctors.title', { count: doctors.length })}</Typography>
                <Button size="small" variant="outlined" onClick={loadAll} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('adminDash.btn.refresh')}</Button>
              </Box>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 760 }}>
                  <TableHead><TableRow>{[t('adminDash.col.name'), t('adminDash.col.email'), t('adminDash.col.specialization'), t('adminDash.col.license'), t('adminDash.col.fee'), t('adminDash.col.address'), t('adminDash.col.status'), t('adminDash.col.actions')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}</TableRow></TableHead>
                  <TableBody>
                    {doctors.length === 0 && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>{t('adminDash.doctors.noData')}</TableCell></TableRow>}
                    {doctors.map((d) => (
                      <TableRow key={d.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                        <TableCell sx={{ ...TC, fontWeight: 700 }}>{d.name}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{d.email || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{d.specialization || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{d.license_number || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280', whiteSpace: 'nowrap' }}>{d.consultation_fee ? `₹${d.consultation_fee}` : '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280', maxWidth: 160 }}>{[d.address, d.city, d.state].filter(Boolean).join(', ') || '—'}</TableCell>
                        <TableCell sx={TC}><Chip label={d.is_active ? t('adminDash.status.active') : t('adminDash.status.inactive')} size="small" sx={{ fontSize: 10, height: 20, bgcolor: d.is_active ? '#E8F5E9' : '#F5F5F5', color: d.is_active ? C.green : '#666' }} /></TableCell>
                        <TableCell sx={TC}><Tooltip title="Edit"><IconButton size="small" onClick={() => setEditDoctor(d)} sx={{ p: 0.5 }}><EditIcon sx={{ fontSize: 16 }} /></IconButton></Tooltip></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: APPOINTMENTS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'appointments' && (
            <Box>
              <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
                {[{ label: t('adminDash.appt.totalAllTime'), value: platformStats.totalAppointments, color: C.pink, bg: '#FCE4EC' }, { label: t('adminDash.appt.servedCompleted'), value: platformStats.appointmentsServed, color: C.green, bg: '#E8F5E9' }, { label: t('adminDash.appt.inDataset'), value: allAppointments.length, color: C.blue, bg: '#E3F2FD' }].map((s) => (
                  <Box key={s.label} sx={{ flex: 1, minWidth: 140, bgcolor: s.bg, borderRadius: 3, p: 2 }}>
                    <Typography sx={{ fontSize: 10, color: s.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3, mb: 0.3 }}>{s.label}</Typography>
                    <Typography sx={{ fontSize: 28, fontWeight: 900, color: '#1A2332', lineHeight: 1 }}>{s.value}</Typography>
                  </Box>
                ))}
              </Box>
              <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 800, color: '#1A2332' }}>{t('adminDash.appt.trend')}</Typography>
                  <ToggleButtonGroup value={chartPeriod} exclusive onChange={handleChartPeriod} size="small"
                    sx={{ '& .MuiToggleButton-root': { fontSize: 10, py: 0.4, px: 1.2, textTransform: 'none', fontWeight: 600 }, '& .Mui-selected': { bgcolor: `${C.pink} !important`, color: '#fff !important' } }}>
                    {['daily', 'weekly', 'monthly'].map((p) => <ToggleButton key={p} value={p}>{t('adminDash.chart.' + p)}</ToggleButton>)}
                  </ToggleButtonGroup>
                </Box>
                {chartLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}><CircularProgress size={24} sx={{ color: C.pink }} /></Box> : <AreaChart data={chartData} color={C.pink} />}
              </Paper>
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: BEDS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'beds' && (
            <Box>
              {/* Totals */}
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
                {[
                  { icon: <MeetingRoomRoundedIcon />, label: t('adminDash.beds.departments'), value: bedTotals.department_count, color: C.cyan,  bg: '#E0F7FA' },
                  { icon: <BedRoundedIcon />,          label: t('adminDash.beds.totalBeds'),   value: bedTotals.total_beds,       color: C.grey,  bg: '#ECEFF1' },
                  { icon: <LocalHospitalRoundedIcon />, label: t('adminDash.beds.occupied'),    value: bedTotals.occupied_beds,    color: C.red,   bg: '#FFEBEE' },
                  { icon: <CheckCircleRoundedIcon />,   label: t('adminDash.beds.available'),   value: bedTotals.available_beds,   color: C.green, bg: '#E8F5E9' },
                ].map(({ icon, label, value, color, bg }) => (
                  <Box key={label} sx={{ flex: 1, minWidth: 130, display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: bg, borderRadius: 3, p: 2 }}>
                    {React.cloneElement(icon, { sx: { fontSize: 26, color } })}
                    <Box><Typography sx={{ fontSize: 10, color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3 }}>{label}</Typography><Typography sx={{ fontSize: 24, fontWeight: 900, color: '#1A2332', lineHeight: 1 }}>{value}</Typography></Box>
                  </Box>
                ))}
              </Box>

              {/* Occupancy bar */}
              {bedTotals.total_beds > 0 && (
                <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 2, bgcolor: '#fff', mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                    <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{t('adminDash.beds.occupancy')}</Typography>
                    <Typography sx={{ fontSize: 12, fontWeight: 800, color: occPct >= 80 ? C.red : occPct >= 50 ? C.orange : C.green }}>{occPct}%</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={occPct} sx={{ height: 10, borderRadius: 5, bgcolor: '#E8ECF0', '& .MuiLinearProgress-bar': { bgcolor: occPct >= 80 ? C.red : occPct >= 50 ? C.orange : C.green, borderRadius: 5 } }} />
                </Paper>
              )}

              {/* Per-hospital table */}
              {(bedsSummary?.hospitals?.length || 0) > 0 && (
                <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', mb: 2, overflow: 'hidden' }}>
                  <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('adminDash.beds.breakdown')}</Typography>
                  </Box>
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small" sx={{ minWidth: 500 }}>
                      <TableHead><TableRow>{[t('adminDash.col.hospital'), t('adminDash.col.depts'), t('adminDash.col.total'), t('adminDash.col.occupied'), t('adminDash.col.available'), t('adminDash.col.occupancy')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}</TableRow></TableHead>
                      <TableBody>
                        {bedsSummary.hospitals.map((h) => {
                          const hP = h.total_beds > 0 ? Math.round((h.occupied_beds / h.total_beds) * 100) : 0;
                          const hC = hP >= 80 ? C.red : hP >= 50 ? C.orange : C.green;
                          return (
                            <TableRow key={h.hospital_provider_id} hover sx={{ '&:last-child td': { border: 0 } }}>
                              <TableCell sx={{ ...TC, fontWeight: 700 }}>{h.hospital_name || `Hospital #${h.hospital_provider_id}`}</TableCell>
                              <TableCell sx={{ ...TC, textAlign: 'center' }}>{h.department_count}</TableCell>
                              <TableCell sx={{ ...TC, textAlign: 'center', fontWeight: 600 }}>{h.total_beds}</TableCell>
                              <TableCell sx={{ ...TC, textAlign: 'center', color: C.red, fontWeight: 700 }}>{h.occupied_beds}</TableCell>
                              <TableCell sx={{ ...TC, textAlign: 'center', color: C.green, fontWeight: 700 }}>{h.available_beds}</TableCell>
                              <TableCell sx={{ ...TC, minWidth: 120 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <LinearProgress variant="determinate" value={hP} sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: '#E8ECF0', '& .MuiLinearProgress-bar': { bgcolor: hC, borderRadius: 3 } }} />
                                  <Typography sx={{ fontSize: 10, fontWeight: 800, color: hC, minWidth: 28 }}>{hP}%</Typography>
                                </Box>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </Box>
                </Paper>
              )}

              {/* Trend chart */}
              <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('adminDash.beds.trend')}</Typography>
                  <ToggleButtonGroup value={trendPeriod} exclusive onChange={(_, v) => v && setTrendPeriod(v)} size="small"
                    sx={{ '& .MuiToggleButton-root': { fontSize: 10, py: 0.3, px: 1.1, textTransform: 'none', fontWeight: 600 } }}>
                    {['daily', 'weekly', 'monthly', 'yearly'].map((p) => <ToggleButton key={p} value={p}>{t('adminDash.chart.' + p)}</ToggleButton>)}
                  </ToggleButtonGroup>
                </Box>
                {trendLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={20} sx={{ color: C.cyan }} /></Box> : <OccupancyBars trend={bedsTrend} totalBeds={bedTotals.total_beds} />}
              </Paper>
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: LAB REQUESTS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'lab-requests' && (
            <Box>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {[{ label: t('adminDash.labReqs.total'),    value: labStats?.total ?? 0,    color: C.purple, bg: '#F3E5F5', sub: t('adminDash.labReqs.subTotal') },
                  { label: t('adminDash.labReqs.pending'),   value: labStats?.pending ?? 0,  color: C.orange, bg: '#FFF3E0', sub: t('adminDash.labReqs.subPending') },
                  { label: t('adminDash.labReqs.accepted'),  value: labStats?.accepted ?? 0, color: C.green,  bg: '#E8F5E9', sub: t('adminDash.labReqs.subAccepted') },
                ].map(({ label, value, color, bg, sub }) => (
                  <Box key={label} sx={{ flex: 1, minWidth: 150, display: 'flex', alignItems: 'center', gap: 2, bgcolor: bg, borderRadius: 3, p: 2.5 }}>
                    <BiotechRoundedIcon sx={{ fontSize: 32, color }} />
                    <Box>
                      <Typography sx={{ fontSize: 10, color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3 }}>{label}</Typography>
                      <Typography sx={{ fontSize: 30, fontWeight: 900, color: '#1A2332', lineHeight: 1 }}>{value}</Typography>
                      <Typography sx={{ fontSize: 10, color: 'text.secondary' }}>{sub}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: LABS (providers)
          ══════════════════════════════════════════════════════════════ */}
          {active === 'labs' && (
            <Box>
              {/* Stats row */}
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
                {[
                  { label: 'Total Labs',    value: labProviders.length,                                              color: '#A855F7', bg: '#F3E5F5' },
                  { label: 'Active',        value: labProviders.filter((l) => l.is_active).length,                   color: C.green,  bg: '#E8F5E9' },
                  { label: 'Verified',      value: labProviders.filter((l) => l.is_verified).length,                 color: C.blue,   bg: '#E3F2FD' },
                  { label: 'Lab Verified',  value: labProviders.filter((l) => l.is_lab_verified).length,             color: C.cyan,   bg: '#E0F2F1' },
                ].map(({ label, value, color, bg }) => (
                  <Box key={label} sx={{ flex: 1, minWidth: 150, display: 'flex', alignItems: 'center', gap: 2, bgcolor: bg, borderRadius: 3, p: 2.5 }}>
                    <ScienceRoundedIcon sx={{ fontSize: 32, color }} />
                    <Box>
                      <Typography sx={{ fontSize: 10, color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3 }}>{label}</Typography>
                      <Typography sx={{ fontSize: 30, fontWeight: 900, color: '#1A2332', lineHeight: 1 }}>{value}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>

              {/* Filters + Table */}
              {(() => {
                // Build unique city list and type list (types are comma-separated in specialization)
                const allCities = [...new Set(labProviders.map((l) => l.city).filter(Boolean))].sort();
                const allTypes  = [...new Set(
                  labProviders.flatMap((l) =>
                    (l.specialization || '').split(',').map((s) => s.trim()).filter(Boolean)
                  )
                )].sort();

                const filtered = labProviders.filter((l) => {
                  if (labCityFilter !== 'all' && l.city !== labCityFilter) return false;
                  if (labTypeFilter !== 'all') {
                    const types = (l.specialization || '').split(',').map((s) => s.trim());
                    if (!types.includes(labTypeFilter)) return false;
                  }
                  if (labSearch) {
                    const hay = [l.name, l.city, l.state, l.specialization].filter(Boolean).join(' ').toLowerCase();
                    if (!hay.includes(labSearch.toLowerCase())) return false;
                  }
                  return true;
                });

                return (
                  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>Lab Providers ({filtered.length}/{labProviders.length})</Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                        <TextField size="small" placeholder="Search name / type…" value={labSearch} onChange={(e) => setLabSearch(e.target.value)}
                          sx={{ width: 180, '& .MuiInputBase-input': { fontSize: 12 } }} />
                        <TextField select size="small" value={labCityFilter} onChange={(e) => setLabCityFilter(e.target.value)}
                          sx={{ width: 150, '& .MuiSelect-select': { fontSize: 12, py: 0.75 } }}>
                          <MenuItem value="all"><Typography sx={{ fontSize: 12 }}>All Cities</Typography></MenuItem>
                          {allCities.map((c) => <MenuItem key={c} value={c}><Typography sx={{ fontSize: 12 }}>{c}</Typography></MenuItem>)}
                        </TextField>
                        <TextField select size="small" value={labTypeFilter} onChange={(e) => setLabTypeFilter(e.target.value)}
                          sx={{ width: 180, '& .MuiSelect-select': { fontSize: 12, py: 0.75 } }}>
                          <MenuItem value="all"><Typography sx={{ fontSize: 12 }}>All Types</Typography></MenuItem>
                          {allTypes.map((t) => <MenuItem key={t} value={t}><Typography sx={{ fontSize: 12 }}>{t}</Typography></MenuItem>)}
                        </TextField>
                        {(labSearch || labCityFilter !== 'all' || labTypeFilter !== 'all') && (
                          <Button size="small" onClick={() => { setLabSearch(''); setLabCityFilter('all'); setLabTypeFilter('all'); }}
                            sx={{ fontSize: 11, textTransform: 'none', color: C.red }}>Clear</Button>
                        )}
                        <Button size="small" variant="outlined" onClick={loadAll} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>Refresh</Button>
                      </Box>
                    </Box>
                    <Box sx={{ overflowX: 'auto' }}>
                      <Table size="small" sx={{ minWidth: 720 }}>
                        <TableHead>
                          <TableRow>
                            {['Name', 'City', 'State', 'Lab Types', 'Phone', 'Email', 'Active', 'Verified'].map((h) => (
                              <TableCell key={h} sx={TH}>{h}</TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filtered.map((lab) => {
                            const types = (lab.specialization || '').split(',').map((s) => s.trim()).filter(Boolean);
                            return (
                              <TableRow key={lab.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                <TableCell sx={{ ...TC, fontWeight: 700 }}>{lab.name}</TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{lab.city || '—'}</TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{lab.state || '—'}</TableCell>
                                <TableCell sx={{ ...TC, maxWidth: 220 }}>
                                  {types.length > 0
                                    ? <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.4 }}>
                                        {types.map((tp) => (
                                          <Box key={tp} sx={{ bgcolor: labTypeFilter === tp ? '#EDE9FE' : '#F3F4F6', color: labTypeFilter === tp ? '#7C3AED' : '#374151', borderRadius: '6px', px: 0.8, py: 0.2, fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap' }}>{tp}</Box>
                                        ))}
                                      </Box>
                                    : <Typography sx={{ fontSize: 11, color: '#9CA3AF' }}>—</Typography>}
                                </TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{lab.phone || '—'}</TableCell>
                                <TableCell sx={{ ...TC, color: '#6B7280' }}>{lab.email || '—'}</TableCell>
                                <TableCell sx={TC}>
                                  <Box sx={{ display: 'inline-block', bgcolor: lab.is_active ? '#E8F5E9' : '#FFEBEE', color: lab.is_active ? C.green : C.red, borderRadius: '8px', px: 1.2, py: 0.3, fontSize: 11, fontWeight: 700 }}>{lab.is_active ? 'Yes' : 'No'}</Box>
                                </TableCell>
                                <TableCell sx={TC}>
                                  <Box sx={{ display: 'inline-block', bgcolor: lab.is_verified ? '#E8F5E9' : '#FFF3E0', color: lab.is_verified ? C.green : C.orange, borderRadius: '8px', px: 1.2, py: 0.3, fontSize: 11, fontWeight: 700 }}>{lab.is_verified ? 'Yes' : 'No'}</Box>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                          {filtered.length === 0 && (
                            <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>No labs match the current filters</TableCell></TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </Box>
                  </Paper>
                );
              })()}
            </Box>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: DEMO REQUESTS
          ══════════════════════════════════════════════════════════════ */}
          {active === 'demo-requests' && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('adminDash.demoReqs.title', { count: demoRequests.length })}</Typography>
                <Button size="small" variant="outlined" onClick={loadAll} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('adminDash.btn.refresh')}</Button>
              </Box>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 720 }}>
                  <TableHead><TableRow>{[t('adminDash.col.name'), t('adminDash.col.email'), t('adminDash.col.phone'), t('adminDash.demoReqs.col.org'), t('adminDash.col.role'), t('adminDash.demoReqs.col.msg'), t('adminDash.col.date'), t('adminDash.col.status')].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}</TableRow></TableHead>
                  <TableBody>
                    {demoRequests.length === 0 && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>{t('adminDash.demoReqs.noData')}</TableCell></TableRow>}
                    {demoRequests.map((r) => (
                      <TableRow key={r.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                        <TableCell sx={{ ...TC, fontWeight: 700, whiteSpace: 'nowrap' }}>{r.full_name}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{r.email}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280', whiteSpace: 'nowrap' }}>{r.phone || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{r.organization || '—'}</TableCell>
                        <TableCell sx={{ ...TC, color: '#6B7280' }}>{r.role || '—'}</TableCell>
                        <TableCell sx={{ ...TC, maxWidth: 180 }}>
                          <Typography sx={{ fontSize: 11, color: '#6B7280', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.message || '—'}</Typography>
                        </TableCell>
                        <TableCell sx={{ ...TC, whiteSpace: 'nowrap', color: '#6B7280' }}>{r.created_at ? new Date(r.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}</TableCell>
                        <TableCell sx={TC}>
                          <TextField select size="small" value={r.status || 'new'} onChange={(e) => handleDemoStatus(r.id, e.target.value)}
                            sx={{ minWidth: 140, '& .MuiSelect-select': { fontSize: 11, py: 0.6 } }}>
                            {[{ value: 'new', label: t('adminDash.demoReqs.statusNew'), color: '#1565C0' }, { value: 'contacted', label: t('adminDash.demoReqs.statusContacted'), color: C.orange }, { value: 'demo_scheduled', label: t('adminDash.demoReqs.statusScheduled'), color: C.purple }, { value: 'closed', label: t('adminDash.demoReqs.statusClosed'), color: C.green }].map((opt) => (
                              <MenuItem key={opt.value} value={opt.value}><Typography sx={{ fontSize: 11, color: opt.color, fontWeight: 600 }}>{opt.label}</Typography></MenuItem>
                            ))}
                          </TextField>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          )}

          {/* ══════════════════════════════════════════════════════════════
               SECTION: WALK-IN PATIENTS (ASHA-registered)
          ══════════════════════════════════════════════════════════════ */}
          {active === 'walkin-patients' && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <AssignmentIndRoundedIcon sx={{ color: '#E91E8C', fontSize: 20 }} />
                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>Walk-in Patients ({walkinPatients.filter((p) => !walkinSearch || [p.first_name, p.last_name, p.asha_patient_name, p.phone_number, p.asha_didi_name, p.village].filter(Boolean).join(' ').toLowerCase().includes(walkinSearch.toLowerCase())).length})</Typography>
                <Chip label="ASHA Registered" size="small" sx={{ fontSize: 10, height: 20, bgcolor: '#FCE4EC', color: '#C62828', fontWeight: 700 }} />
                <Box sx={{ mr: 'auto' }} />
                <TextField size="small" placeholder="Search name, phone, ASHA didi" value={walkinSearch} onChange={(e) => setWalkinSearch(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 16, color: '#9CA3AF' }} /></InputAdornment> }}
                  sx={{ width: 260, '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: 12 } }} />
                <Button size="small" variant="outlined" onClick={loadAll} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>Refresh</Button>
              </Box>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 780 }}>
                  <TableHead><TableRow>
                    {['Name', 'Gender / Age', 'Phone', 'Village / Address', 'Blood Group', 'ASHA Didi', 'GeoMedico Account', 'Registered', 'Card'].map((h) => <TableCell key={h} sx={TH}>{h}</TableCell>)}
                  </TableRow></TableHead>
                  <TableBody>
                    {walkinPatients.filter((p) => !walkinSearch || [p.first_name, p.last_name, p.asha_patient_name, p.phone_number, p.asha_didi_name, p.village].filter(Boolean).join(' ').toLowerCase().includes(walkinSearch.toLowerCase())).length === 0 && (
                      <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>No walk-in patients found.</TableCell></TableRow>
                    )}
                    {walkinPatients.filter((p) => !walkinSearch || [p.first_name, p.last_name, p.asha_patient_name, p.phone_number, p.asha_didi_name, p.village].filter(Boolean).join(' ').toLowerCase().includes(walkinSearch.toLowerCase())).map((p) => {
                      const pname = p.asha_patient_name || [p.first_name, p.last_name].filter(Boolean).join(' ') || '—';
                      return (
                        <TableRow key={p.patient_id} hover sx={{ '&:last-child td': { border: 0 } }}>
                          <TableCell sx={TC}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Avatar sx={{ width: 26, height: 26, bgcolor: '#FCE4EC', color: '#C62828', fontSize: 10, fontWeight: 700 }}>{(pname[0] || '?').toUpperCase()}</Avatar>
                              <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{pname}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ ...TC, color: '#6B7280' }}>{p.gender || '—'}{p.age ? ` / ${p.age} yrs` : ''}</TableCell>
                          <TableCell sx={{ ...TC, color: '#6B7280', whiteSpace: 'nowrap' }}>{p.phone_number || '—'}</TableCell>
                          <TableCell sx={{ ...TC, color: '#6B7280', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.village || p.address || '—'}</TableCell>
                          <TableCell sx={TC}>{p.blood_group ? <Chip label={p.blood_group} size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#FFEBEE', color: '#C62828', fontWeight: 700 }} /> : '—'}</TableCell>
                          <TableCell sx={{ ...TC, color: '#6B7280' }}>{p.asha_didi_name || '—'}</TableCell>
                          <TableCell sx={TC}>
                            {p.has_account
                              ? <Chip label={p.login_email} size="small" icon={<CheckCircleRoundedIcon sx={{ fontSize: '12px !important', color: '#15803D !important' }} />} sx={{ fontSize: 9, height: 18, maxWidth: 180, bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 600 }} />
                              : <Chip label="No account" size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#FEF9C3', color: '#854D0E', fontWeight: 600 }} />}
                          </TableCell>
                          <TableCell sx={{ ...TC, whiteSpace: 'nowrap', color: '#6B7280' }}>{p.created_at ? new Date(p.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}</TableCell>
                          <TableCell sx={TC}>
                            <Tooltip title={p.has_account ? 'View / Reset Card' : 'Create Account & Card'}>
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={cardLoading === p.patient_id}
                                  onClick={async () => {
                                    setCardLoading(p.patient_id);
                                    try {
                                      const r = await api.post(`/geo-admin/walkin-patients/${p.patient_id}/create-account`);
                                      setWalkinCard(r.data);
                                      // refresh row data
                                      setWalkinPatients(prev => prev.map(x =>
                                        x.patient_id === p.patient_id
                                          ? { ...x, has_account: true, login_email: r.data.email }
                                          : x
                                      ));
                                    } catch (e) { notify(e?.response?.data?.error || 'Failed'); }
                                    finally { setCardLoading(null); }
                                  }}
                                  sx={{ color: '#E91E8C' }}
                                >
                                  {cardLoading === p.patient_id
                                    ? <CircularProgress size={14} />
                                    : <CreditCardRoundedIcon sx={{ fontSize: 16 }} />}
                                </IconButton>
                              </span>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          )}

        </Box>
      </Box>

      {/* ── DIALOGS ──────────────────────────────────────────────────────────── */}

      {/* ── Patient Registration Card Dialog ──────────────────────────────── */}
      <Dialog open={!!walkinCard} onClose={() => setWalkinCard(null)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CreditCardRoundedIcon sx={{ color: '#E91E8C', fontSize: 20 }} />
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Patient Registration Card</Typography>
          </Box>
          <IconButton size="small" onClick={() => setWalkinCard(null)}><CloseIcon sx={{ fontSize: 18 }} /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {walkinCard && (() => {
            const regDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
            const printCard = () => {
              const win = window.open('', '_blank', 'width=480,height=680');
              win.document.write(`<!DOCTYPE html><html><head>
                <title>Registration Card – ${walkinCard.patientName}</title>
                <style>
                  *{box-sizing:border-box;margin:0;padding:0}
                  body{font-family:Arial,sans-serif;padding:24px;background:#fff;color:#1a202c}
                  .card{border:2px solid #16a34a;border-radius:12px;padding:20px;max-width:400px}
                  .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #bbf7d0;padding-bottom:12px;margin-bottom:14px}
                  .brand{font-size:18px;font-weight:800;color:#15803d}
                  .badge{background:#dcfce7;color:#15803d;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;border:1px solid #86efac}
                  .nm{font-size:20px;font-weight:800;color:#1a202c;margin-bottom:4px}
                  .meta{font-size:12px;color:#6b7280;margin-bottom:16px}
                  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
                  .cell{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:8px;text-align:center}
                  .cl{font-size:10px;color:#6b7280;margin-bottom:3px}
                  .cv{font-size:12px;font-weight:700;color:#1a202c}
                  .creds{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px;margin-bottom:10px}
                  .ct{font-size:10px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}
                  .row{display:flex;justify-content:space-between;margin-bottom:5px}
                  .rl{font-size:12px;color:#6b7280}
                  .rv{font-size:12px;font-weight:700;color:#1a202c;font-family:'Courier New',monospace}
                  .pw{font-size:16px;font-weight:900;color:#15803d;font-family:'Courier New',monospace;letter-spacing:2px}
                  .warn{background:#fef9c3;border:1px solid #fde047;border-radius:8px;padding:10px;font-size:11px;color:#713f12}
                  .foot{text-align:center;font-size:10px;color:#9ca3af;margin-top:14px;padding-top:12px;border-top:1px dashed #e5e7eb}
                </style>
              </head><body><div class="card">
                <div class="hdr"><div><p class="brand">GeoMedico</p><p style="font-size:10px;color:#6b7280">Patient Registration Card</p></div><span class="badge">ASHA Registered</span></div>
                <p class="nm">${walkinCard.patientName}</p>
                <p class="meta">Registered on ${regDate}${walkinCard.village ? ' · ' + walkinCard.village + ' Village' : ''}</p>
                <div class="grid">
                  <div class="cell"><p class="cl">Age</p><p class="cv">${walkinCard.age || '—'}</p></div>
                  <div class="cell"><p class="cl">Gender</p><p class="cv">${walkinCard.gender || '—'}</p></div>
                  <div class="cell"><p class="cl">Blood</p><p class="cv">${walkinCard.bloodGroup || '—'}</p></div>
                </div>
                <div class="creds">
                  <p class="ct">GeoMedico Login Credentials</p>
                  <div class="row"><span class="rl">Website</span><span class="rv">www.geomedico.com</span></div>
                  <div class="row"><span class="rl">Email (Username)</span><span class="rv">${walkinCard.email}</span></div>
                  <div class="row"><span class="rl">Temporary Password</span><span class="pw">${walkinCard.tempPassword}</span></div>
                </div>
                <div class="warn">⚠️ Please change your password after first login for security.</div>
                <p class="foot">Generated by GeoMedico Admin · ${regDate}</p>
              </div></body></html>`);
              win.document.close();
              win.focus();
              setTimeout(() => { win.print(); win.close(); }, 400);
            };
            return (
              <Box>
                {/* Card preview */}
                <Box sx={{ border: '2px solid #16A34A', borderRadius: 2, overflow: 'hidden', mb: 2 }}>
                  <Box sx={{ bgcolor: '#15803D', px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>GeoMedico</Typography>
                      <Typography sx={{ color: '#86EFAC', fontSize: 10 }}>Patient Registration Card</Typography>
                    </Box>
                    <Chip label="ASHA Registered" size="small" sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontSize: 10, fontWeight: 700 }} />
                  </Box>
                  <Box sx={{ bgcolor: '#fff', px: 2, py: 2 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: 16, color: '#1A2332' }}>{walkinCard.patientName}</Typography>
                    <Typography sx={{ fontSize: 11, color: '#9CA3AF', mb: 1.5 }}>
                      Registered {regDate}{walkinCard.village ? ` · ${walkinCard.village}` : ''}
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 1, mb: 2 }}>
                      {[['Age', walkinCard.age], ['Gender', walkinCard.gender], ['Blood', walkinCard.bloodGroup]].map(([l, v]) => (
                        <Box key={l} sx={{ bgcolor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 1.5, p: 1, textAlign: 'center' }}>
                          <Typography sx={{ fontSize: 10, color: '#6B7280' }}>{l}</Typography>
                          <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#1A2332' }}>{v || '—'}</Typography>
                        </Box>
                      ))}
                    </Box>
                    <Box sx={{ bgcolor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 1.5, p: 1.5, mb: 1.5 }}>
                      <Typography sx={{ fontSize: 10, fontWeight: 700, color: '#15803D', textTransform: 'uppercase', letterSpacing: 0.5, mb: 1 }}>
                        GeoMedico Login Credentials
                      </Typography>
                      {[['Website', 'www.geomedico.com'], ['Email (Username)', walkinCard.email]].map(([l, v]) => (
                        <Box key={l} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography sx={{ fontSize: 11, color: '#6B7280' }}>{l}</Typography>
                          <Typography sx={{ fontSize: 11, fontWeight: 700, fontFamily: 'monospace', color: '#1A2332' }}>{v}</Typography>
                        </Box>
                      ))}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                        <Typography sx={{ fontSize: 11, color: '#6B7280' }}>Temp Password</Typography>
                        <Typography sx={{ fontSize: 16, fontWeight: 900, fontFamily: 'monospace', color: '#15803D', letterSpacing: 2 }}>{walkinCard.tempPassword}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ bgcolor: '#FEF9C3', border: '1px solid #FDE047', borderRadius: 1.5, px: 1.5, py: 1 }}>
                      <Typography sx={{ fontSize: 11, color: '#713F12' }}>⚠️ Please change your password after first login.</Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, gap: 1 }}>
          <Button onClick={() => setWalkinCard(null)} size="small" sx={{ textTransform: 'none', fontSize: 12 }}>Close</Button>
          <Button
            onClick={() => {
              const win = window.open('', '_blank', 'width=480,height=720');
              const regDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
              win.document.write(`<!DOCTYPE html><html><head><title>Card – ${walkinCard?.patientName}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;padding:24px;background:#fff;color:#1a202c}.card{border:2px solid #16a34a;border-radius:12px;padding:20px;max-width:400px}.hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #bbf7d0;padding-bottom:12px;margin-bottom:14px}.brand{font-size:18px;font-weight:800;color:#15803d}.badge{background:#dcfce7;color:#15803d;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px}.nm{font-size:20px;font-weight:800;margin-bottom:4px}.meta{font-size:12px;color:#6b7280;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}.cell{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:8px;text-align:center}.cl{font-size:10px;color:#6b7280;margin-bottom:3px}.cv{font-size:12px;font-weight:700}.creds{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px;margin-bottom:10px}.ct{font-size:10px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}.row{display:flex;justify-content:space-between;margin-bottom:5px}.rl{font-size:12px;color:#6b7280}.rv{font-size:12px;font-weight:700;font-family:'Courier New',monospace}.pw{font-size:16px;font-weight:900;color:#15803d;font-family:'Courier New',monospace;letter-spacing:2px}.warn{background:#fef9c3;border:1px solid #fde047;border-radius:8px;padding:10px;font-size:11px;color:#713f12}.foot{text-align:center;font-size:10px;color:#9ca3af;margin-top:14px;padding-top:12px;border-top:1px dashed #e5e7eb}</style></head><body><div class="card"><div class="hdr"><div><p class="brand">GeoMedico</p><p style="font-size:10px;color:#6b7280">Patient Registration Card</p></div><span class="badge">ASHA Registered</span></div><p class="nm">${walkinCard?.patientName}</p><p class="meta">Registered on ${regDate}${walkinCard?.village ? ' · ' + walkinCard.village + ' Village' : ''}</p><div class="grid"><div class="cell"><p class="cl">Age</p><p class="cv">${walkinCard?.age || '—'}</p></div><div class="cell"><p class="cl">Gender</p><p class="cv">${walkinCard?.gender || '—'}</p></div><div class="cell"><p class="cl">Blood</p><p class="cv">${walkinCard?.bloodGroup || '—'}</p></div></div><div class="creds"><p class="ct">GeoMedico Login Credentials</p><div class="row"><span class="rl">Website</span><span class="rv">www.geomedico.com</span></div><div class="row"><span class="rl">Email (Username)</span><span class="rv">${walkinCard?.email}</span></div><div class="row"><span class="rl">Temporary Password</span><span class="pw">${walkinCard?.tempPassword}</span></div></div><div class="warn">⚠️ Please change your password after first login for security.</div><p class="foot">Generated by GeoMedico Admin · ${regDate}</p></div></body></html>`);
              win.document.close(); win.focus(); setTimeout(() => { win.print(); win.close(); }, 400);
            }}
            variant="contained" size="small"
            startIcon={<PrintRoundedIcon sx={{ fontSize: 15 }} />}
            sx={{ textTransform: 'none', fontSize: 12, bgcolor: '#15803D', '&:hover': { bgcolor: '#166534' } }}
          >
            Print Card
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Edit / Reset Dialogs ───────────────────────────────────────────── */}
      <EditDialog open={!!editHospital} onClose={() => setEditHospital(null)} title={t('adminDash.edit.hospital', { name: editHospital?.name })} saving={savingEdit}
        initialValues={editHospital ? { name: editHospital.name || '', address: editHospital.address || '', city: editHospital.city || '', state: editHospital.state || '', phone: editHospital.phone || '', licenseNumber: editHospital.license_number || '', registrationNumber: editHospital.registration_number || '', hfrId: editHospital.hfr_id || '' } : {}}
        fields={[{ key: 'name', label: 'Hospital Name' }, { key: 'licenseNumber', label: 'License Number', half: true }, { key: 'registrationNumber', label: 'Reg. Number', half: true }, { key: 'hfrId', label: 'HFR ID (ABDM)', half: true }, { key: 'address', label: 'Address' }, { key: 'city', label: 'City', half: true }, { key: 'state', label: 'State', half: true }, { key: 'phone', label: 'Phone', half: true }]}
        onSave={handleSaveHospital} />

      <EditDialog open={!!editDoctor} onClose={() => setEditDoctor(null)} title={t('adminDash.edit.doctor', { name: editDoctor?.name })} saving={savingEdit}
        initialValues={editDoctor ? { name: editDoctor.name || '', specialization: editDoctor.specialization || '', licenseNumber: editDoctor.license_number || '', hprId: editDoctor.hpr_id || '', consultationFee: editDoctor.consultation_fee || '', address: editDoctor.address || '', city: editDoctor.city || '', state: editDoctor.state || '', phone: editDoctor.phone || '' } : {}}
        fields={[{ key: 'name', label: 'Full Name' }, { key: 'specialization', label: 'Specialization', half: true }, { key: 'licenseNumber', label: 'License Number', half: true }, { key: 'hprId', label: 'HPR ID (ABDM)', half: true }, { key: 'consultationFee', label: 'Consultation Fee (₹)', half: true, type: 'number' }, { key: 'phone', label: 'Phone', half: true }, { key: 'address', label: 'Address' }, { key: 'city', label: 'City', half: true }, { key: 'state', label: 'State', half: true }]}
        onSave={handleSaveDoctor} />

      <ResetPwDialog open={!!resetTarget} onClose={() => setResetTarget(null)} target={resetTarget} onDone={() => { notify('Password reset successfully'); loadAll(); }} />

    </Box>
  );
};

export default AdminDashboard;
