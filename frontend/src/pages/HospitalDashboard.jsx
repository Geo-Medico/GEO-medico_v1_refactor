/**
 * HospitalDashboard.jsx — GeoMedico Hospital Dashboard
 *
 * Sidebar-driven analytics dashboard for hospital users showing:
 *   overview    → KPIs, bed occupancy donut, appointment breakdown, department list
 *   appointments → full appointments table
 *   beds        → per-department donut charts + summary table
 *   departments → department cards with bed stats, click through to dept page
 *   manage      → navigates to /hospital/admin (existing admin panel)
 */
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const toHospitalSlug = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
import HospitalAdmin from './HospitalAdmin';
import {
  Box, Typography, Paper, CircularProgress, Chip, Stack,
  Table, TableBody, TableCell, TableHead, TableRow,
  IconButton, Tooltip, Button, LinearProgress, Avatar,
  Dialog, DialogContent, DialogTitle, DialogActions, TextField, InputAdornment, Alert,
  MenuItem, Divider,
} from '@mui/material';
import DashboardRoundedIcon       from '@mui/icons-material/DashboardRounded';
import EventRoundedIcon           from '@mui/icons-material/EventRounded';
import BedRoundedIcon             from '@mui/icons-material/BedRounded';
import MeetingRoomRoundedIcon     from '@mui/icons-material/MeetingRoomRounded';
import MedicalServicesRoundedIcon from '@mui/icons-material/MedicalServicesRounded';
import SettingsRoundedIcon        from '@mui/icons-material/SettingsRounded';
import LocalHospitalRoundedIcon   from '@mui/icons-material/LocalHospitalRounded';
import PeopleRoundedIcon          from '@mui/icons-material/PeopleRounded';
import ChevronLeftIcon            from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon           from '@mui/icons-material/ChevronRight';
import MenuIcon                   from '@mui/icons-material/Menu';
import RefreshRoundedIcon         from '@mui/icons-material/RefreshRounded';
import CheckCircleRoundedIcon     from '@mui/icons-material/CheckCircleRounded';
import HourglassTopRoundedIcon    from '@mui/icons-material/HourglassTopRounded';
import CancelRoundedIcon          from '@mui/icons-material/CancelRounded';
import ScheduleRoundedIcon        from '@mui/icons-material/ScheduleRounded';
import VisibilityRoundedIcon      from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRoundedIcon   from '@mui/icons-material/VisibilityOffRounded';
import CloseRoundedIcon           from '@mui/icons-material/CloseRounded';
import MoreVertRoundedIcon        from '@mui/icons-material/MoreVertRounded';
import StarRoundedIcon            from '@mui/icons-material/StarRounded';
import FavoriteRoundedIcon        from '@mui/icons-material/FavoriteRounded';
import BiotechRoundedIcon         from '@mui/icons-material/BiotechRounded';
import PsychologyRoundedIcon      from '@mui/icons-material/PsychologyRounded';
import ChildCareRoundedIcon       from '@mui/icons-material/ChildCareRounded';
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded';
import BloodtypeRoundedIcon       from '@mui/icons-material/BloodtypeRounded';
import VaccinesRoundedIcon        from '@mui/icons-material/VaccinesRounded';
import CalendarTodayRoundedIcon   from '@mui/icons-material/CalendarTodayRounded';
import ExpandMoreRoundedIcon       from '@mui/icons-material/ExpandMoreRounded';
import HistoryRoundedIcon          from '@mui/icons-material/HistoryRounded';
import CreditCardRoundedIcon       from '@mui/icons-material/CreditCardRounded';
import api from '../utils/api';
import deptApi from '../utils/deptApi';
import { useAuth } from '../context/AuthContext';
import { format, parseISO } from 'date-fns';

// ── Department keyword → icon + gradient mapping ──────────────────────────
const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const DEPT_THEMES = [
  { keywords: ['cardio','heart','cardiac'],
    icon: FavoriteRoundedIcon, grad: 'linear-gradient(135deg,#C62828,#E53935)', color: '#C62828',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Heart_diagram-en.svg' },
  { keywords: ['neuro','brain','psychiatr','psych','mental'],
    icon: PsychologyRoundedIcon, grad: 'linear-gradient(135deg,#6A1B9A,#AB47BC)', color: '#6A1B9A',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Human_brain_NIH.jpg' },
  { keywords: ['lab','path','micro','bio'],
    icon: BiotechRoundedIcon, grad: 'linear-gradient(135deg,#00695C,#26A69A)', color: '#00695C',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Staphylococcus_aureus_01.jpg' },
  { keywords: ['paed','child','neonat','infant','pediatr'],
    icon: ChildCareRoundedIcon, grad: 'linear-gradient(135deg,#F57F17,#FFA726)', color: '#E65100',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Fetus_3_months.jpg' },
  { keywords: ['ortho','bone','spine','joint'],
    icon: AccessibilityNewRoundedIcon, grad: 'linear-gradient(135deg,#1565C0,#42A5F5)', color: '#1565C0',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Human_skeleton_front_en.svg' },
  { keywords: ['onco','cancer','tumor'],
    icon: BloodtypeRoundedIcon, grad: 'linear-gradient(135deg,#B71C1C,#E53935)', color: '#B71C1C',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tumor_Mesothelioma2_legend.jpg' },
  { keywords: ['surg','operat','theatre'],
    icon: VaccinesRoundedIcon, grad: 'linear-gradient(135deg,#1B5E20,#43A047)', color: '#1B5E20',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0428_GeneralSurgery.png' },
  { keywords: ['nephro','kidney','renal'],
    icon: MedicalServicesRoundedIcon, grad: 'linear-gradient(135deg,#0277BD,#29B6F6)', color: '#0277BD',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0592_KidneyAnatomy_01.png' },
  { keywords: ['gastro','digest','liver','stomach'],
    icon: MedicalServicesRoundedIcon, grad: 'linear-gradient(135deg,#558B2F,#8BC34A)', color: '#558B2F',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Digestive_system_diagram_en.svg' },
  { keywords: ['ophthal','eye','vision','ocular'],
    icon: VisibilityRoundedIcon, grad: 'linear-gradient(135deg,#00838F,#26C6DA)', color: '#00838F',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0388_EyeAnatomy_01.png' },
  { keywords: ['derm','skin'],
    icon: AccessibilityNewRoundedIcon, grad: 'linear-gradient(135deg,#AD1457,#F06292)', color: '#AD1457',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Skin_anatomy.png' },
  { keywords: ['pulmo','lung','respir','chest'],
    icon: MedicalServicesRoundedIcon, grad: 'linear-gradient(135deg,#0277BD,#4FC3F7)', color: '#0277BD',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0700_PulmonarySystem.png' },
  { keywords: ['emerg','trauma','icu','critical','accident'],
    icon: LocalHospitalRoundedIcon, grad: 'linear-gradient(135deg,#BF360C,#FF7043)', color: '#BF360C',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0457_HeartAttack.png' },
  { keywords: ['endo','diabetes','thyroid','hormone'],
    icon: BiotechRoundedIcon, grad: 'linear-gradient(135deg,#4527A0,#7E57C2)', color: '#4527A0',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Illu_endocrine_system.jpg' },
  { keywords: ['gynae','gynaec','gynec','obstet','maternity','women','ob/gyn','gyn'],
    icon: ChildCareRoundedIcon, grad: 'linear-gradient(135deg,#C2185B,#F48FB1)', color: '#C2185B',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Scheme_female_reproductive_system-en.svg' },
  { keywords: ['ent','ear nose','throat','laryngo','otolaryngol','otorhin'],
    icon: MedicalServicesRoundedIcon, grad: 'linear-gradient(135deg,#00695C,#4CAF50)', color: '#00695C',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0330_EarAnatomy_MiddleEar.png' },
  { keywords: ['urol','bladder','prostate'],
    icon: MedicalServicesRoundedIcon, grad: 'linear-gradient(135deg,#01579B,#0288D1)', color: '#01579B',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/KidneyStructures_PioM.svg' },
  { keywords: ['rheumat','arthrit','autoimmune'],
    icon: AccessibilityNewRoundedIcon, grad: 'linear-gradient(135deg,#6D4C41,#A1887F)', color: '#6D4C41',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Blausen_0036_ArthritisComparison.png' },
  { keywords: ['radiol','imaging','xray','scan','mri'],
    icon: BiotechRoundedIcon, grad: 'linear-gradient(135deg,#37474F,#78909C)', color: '#37474F',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/MRI_head_side.jpg' },
];

const getDeptTheme = (name) => {
  const lower = (name || '').toLowerCase();
  const match = DEPT_THEMES.find((t) => t.keywords.some((k) => lower.includes(k)));
  return match || { icon: MeetingRoomRoundedIcon, grad: 'linear-gradient(135deg,#37474F,#546E7A)', color: '#37474F' };
};

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  blue: '#1565C0', green: '#2E7D32', orange: '#E65100',
  red: '#C62828', grey: '#37474F', teal: '#00695C',
};

const BED_TYPE_COLOR_MAP = {
  GENERAL:    '#1565C0',
  ICU:        '#C62828',
  HDU:        '#E65100',
  ISOLATION:  '#6A1B9A',
  PAEDIATRIC: '#00695C',
};
const SIDEBAR_BG     = '#111827';
const SIDEBAR_HOVER  = '#1F2937';
const SIDEBAR_ACTIVE = '#1565C0';
const SIDEBAR_W      = 230;

// ── Sidebar navigation ────────────────────────────────────────────────────────
const NAV = [
  { id: 'overview',     label: 'hd.nav.overview',        icon: <DashboardRoundedIcon />,    color: '#60A5FA' },
  { id: 'appointments', label: 'hd.nav.appointments',    icon: <EventRoundedIcon />,        color: '#FCA5A5' },
  { id: 'beds',         label: 'hd.nav.beds',            icon: <BedRoundedIcon />,          color: '#93C5FD' },
  { id: 'departments',  label: 'hd.nav.departments',     icon: <MeetingRoomRoundedIcon />,  color: '#6EE7B7' },
  { id: 'billing',      label: 'hd.nav.billing',         icon: <CreditCardRoundedIcon />,   color: '#A78BFA' },
  { id: 'manage',       label: 'hd.nav.manage',          icon: <SettingsRoundedIcon />,     color: '#FDE68A' },
];

// ── Table cell styles ─────────────────────────────────────────────────────────
const TH = {
  fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase',
  letterSpacing: 0.5, py: 1, px: 1.5, bgcolor: '#F8FAFC',
  borderBottom: '1px solid #E8ECF0', whiteSpace: 'nowrap',
};
const TC = { fontSize: 12, py: 1, px: 1.5 };

// ─────────────────────────────────────────────────────────────────────────────
// SMALL REUSABLE COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

const DonutChart = ({ slices, size = 170 }) => {
  const { t } = useTranslation();
  const R     = size * 0.38;
  const CX    = size / 2;
  const CY    = size / 2;
  const thick = size * 0.13;
  const total = slices.reduce((s, sl) => s + (sl.value || 0), 0) || 1;
  let cursor  = -Math.PI / 2;
  const arcs  = slices.map((sl) => {
    const angle = ((sl.value || 0) / total) * 2 * Math.PI;
    const x1 = CX + R * Math.cos(cursor);
    const y1 = CY + R * Math.sin(cursor);
    cursor += angle;
    const x2    = CX + R * Math.cos(cursor);
    const y2    = CY + R * Math.sin(cursor);
    const large = angle > Math.PI ? 1 : 0;
    return {
      d: `M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`,
      color: sl.color, label: sl.label, value: sl.value || 0,
      pct: Math.round(((sl.value || 0) / total) * 100),
    };
  });
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#F0F4F8" strokeWidth={thick} />
        {arcs.map((a, i) => (
          <path key={i} d={a.d} fill="none" stroke={a.color} strokeWidth={thick} strokeLinecap="butt" />
        ))}
        <text x={CX} y={CY - 4} textAnchor="middle" fontSize={size * 0.13} fontWeight="800" fill="#1A2332">
          {slices.reduce((s, sl) => s + (sl.value || 0), 0)}
        </text>
        <text x={CX} y={CY + size * 0.1} textAnchor="middle" fontSize={size * 0.07} fill="#9E9E9E">{t('hd.donut.total')}</text>
      </svg>
      <Stack spacing={0.7}>
        {arcs.map((a, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: a.color, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 11, color: '#374151' }}>
              {a.label} <strong>{a.value}</strong> ({a.pct}%)
            </Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

const KpiCard = ({ label, value, icon, color, bg }) => (
  <Paper elevation={0} sx={{ p: 2, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 130, bgcolor: '#fff' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
        {React.cloneElement(icon, { sx: { fontSize: 22 } })}
      </Box>
      <Box>
        <Typography sx={{ fontSize: 10, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</Typography>
        <Typography sx={{ fontSize: 26, fontWeight: 900, color: '#1A2332', lineHeight: 1.1 }}>{value ?? 0}</Typography>
      </Box>
    </Box>
  </Paper>
);

const STATUS_MAP = {
  completed: { label: 'hd.status.completed', color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },
  served:    { label: 'hd.status.served',    color: C.green,  bg: '#E8F5E9', icon: <CheckCircleRoundedIcon sx={{ fontSize: 12 }} /> },
  pending:   { label: 'hd.status.pending',   color: C.orange, bg: '#FFF3E0', icon: <HourglassTopRoundedIcon sx={{ fontSize: 12 }} /> },
  scheduled: { label: 'hd.status.scheduled', color: C.blue,   bg: '#E3F2FD', icon: <ScheduleRoundedIcon sx={{ fontSize: 12 }} /> },
  cancelled: { label: 'hd.status.cancelled', color: C.red,    bg: '#FFEBEE', icon: <CancelRoundedIcon sx={{ fontSize: 12 }} /> },
};
const StatusChip = ({ status }) => {
  const { t } = useTranslation();
  const k = (status || '').toLowerCase();
  const cfg = STATUS_MAP[k] || { label: status || '—', color: C.grey, bg: '#F5F5F5', icon: null };
  const chipLabel = STATUS_MAP[k] ? t(cfg.label) : (status || '—');
  return (
    <Chip
      label={chipLabel}
      size="small"
      icon={cfg.icon ? React.cloneElement(cfg.icon, { style: { color: cfg.color } }) : undefined}
      sx={{ fontSize: 10, height: 20, bgcolor: cfg.bg, color: cfg.color, fontWeight: 600 }}
    />
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT SSO LOGIN DIALOG
// ═══════════════════════════════════════════════════════════════════════════════
const DeptLoginDialog = ({ dept, hospitalName, open, onClose, doctors = [], doctorsLoading = false }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme    = dept ? getDeptTheme(dept.name) : { grad: 'linear-gradient(135deg,#37474F,#546E7A)', color: '#37474F', icon: MeetingRoomRoundedIcon };
  const IconCmp  = theme.icon;

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  // Reset form whenever a new dept is selected
  useEffect(() => { setEmail(''); setPassword(''); setError(''); setShowPw(false); }, [dept]);

  if (!dept) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const slug = toSlug(dept.name);
      const res  = await deptApi.post('/department-auth/login', {
        departmentId: dept.id,
        departmentSlug: slug,
        email,
        password,
      });
      const { token, user: loginUser } = res.data;
      const serverDeptId = loginUser?.departmentId || dept.id;
      localStorage.setItem('deptToken',         res.data.token);
      localStorage.setItem('deptDepartmentId',  String(serverDeptId));
      localStorage.setItem('deptDepartmentSlug', slug);
      localStorage.setItem('deptDepartmentName', dept.name || 'Department');
      if (hospitalName) localStorage.setItem('deptHospitalName', hospitalName);
      onClose();
      const hospSlug = hospitalName ? toHospitalSlug(hospitalName) : (localStorage.getItem('hospitalSlug') || 'dashboard');
      navigate(`/hospital/${hospSlug}/dashboard/department/${slug}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}>
      {/* Branded header */}
      <Box sx={{ background: theme.grad, p: 3.5, textAlign: 'center', position: 'relative' }}>
        <IconButton onClick={onClose}
          sx={{ position: 'absolute', top: 8, right: 8, color: 'rgba(255,255,255,0.7)', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.15)' } }}>
          <CloseRoundedIcon sx={{ fontSize: 18 }} />
        </IconButton>
        {/* Department logo avatar */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
          <Avatar sx={{ width: 72, height: 72, bgcolor: 'rgba(255,255,255,0.2)', border: '3px solid rgba(255,255,255,0.5)' }}>
            <IconCmp sx={{ fontSize: 38, color: '#fff' }} />
          </Avatar>
        </Box>
        <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>
          {dept.name}
        </Typography>
        {hospitalName && (
          <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, mt: 0.4 }}>
            {hospitalName}
          </Typography>
        )}
        <Chip label={t('hd.deptLogin.chip')} size="small"
          sx={{ mt: 1, fontSize: 10, bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }} />
      </Box>

      {/* Login form — always visible immediately below header */}
      <DialogContent sx={{ p: 3, pb: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 0.4 }}>{t('hd.deptLogin.title')}</Typography>
        <Typography sx={{ fontSize: 12, color: '#6B7280', mb: 2 }}>
          {t('hd.deptLogin.sub')}
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2, fontSize: 12 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleLogin}>
          <Stack spacing={1.8}>
            <TextField
              id="hospital-login-email" name="email"
              label={t('hd.deptLogin.email')} type="email" size="small" fullWidth required
              value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
            <TextField
              id="hospital-login-password" name="password"
              label={t('hd.deptLogin.password')} size="small" fullWidth required
              type={showPw ? 'text' : 'password'}
              value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPw((s) => !s)} edge="end">
                      {showPw ? <VisibilityOffRoundedIcon sx={{ fontSize: 18 }} /> : <VisibilityRoundedIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
            <Button type="submit" variant="contained" fullWidth disabled={loading || !email || !password}
              sx={{ borderRadius: 2, py: 1, fontWeight: 700, background: theme.grad,
                '&:hover': { background: theme.grad, filter: 'brightness(0.9)' } }}>
              {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : t('hd.deptLogin.btn')}
            </Button>
          </Stack>
        </Box>

        <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid #F0F4F8', display: 'flex', justifyContent: 'center' }}>
          <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: '#6B7280' }}
            onClick={() => { onClose(); navigate('/department/access'); }}>
            {t('hd.deptLogin.noAccount')}
          </Button>
        </Box>
      </DialogContent>

      {/* Doctors in this department — below login form, scrollable */}
      {(doctorsLoading || doctors.length > 0) && (
        <Box sx={{ px: 3, pb: 2.5 }}>
          <Divider sx={{ mb: 1.5 }} />
          <Typography sx={{ fontWeight: 700, fontSize: 11, color: '#9CA3AF', mb: 1, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {t('hd.deptLogin.doctors')}
          </Typography>
          {doctorsLoading ? (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {[1,2,3].map((i) => (
                <Box key={i} sx={{ width: 100, height: 24, bgcolor: '#F3F4F6', borderRadius: 1 }} />
              ))}
            </Box>
          ) : (
            <Box sx={{ maxHeight: 80, overflowY: 'auto', display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
              {doctors.map((doc) => (
                <Chip
                  key={doc.id}
                  avatar={<Avatar sx={{ bgcolor: `${theme.color}22`, color: theme.color, fontSize: 11, fontWeight: 700 }}>{doc.name?.charAt(0)?.toUpperCase() || 'D'}</Avatar>}
                  label={doc.name + (doc.specialization ? ` · ${doc.specialization}` : '')}
                  size="small"
                  sx={{ fontSize: 11, bgcolor: `${theme.color}10`, color: '#1A2332', border: `1px solid ${theme.color}30`, maxWidth: 240 }}
                />
              ))}
            </Box>
          )}
        </Box>
      )}
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const HospitalDashboard = () => {
  const { t } = useTranslation();
  const { user }  = useAuth();
  const navigate       = useNavigate();
  const { hospitalSlug: urlSlug } = useParams();
  const [active, setActive]       = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading]     = useState(true);

  // Provider identity
  const [providerId, setProviderId]     = useState(null);
  const [providerInfo, setProviderInfo] = useState(null);

  // Data
  const [departments, setDepartments]   = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bedDetail, setBedDetail]       = useState(null);
  const [bedLoading, setBedLoading]     = useState(false);
  const [bedFromDate, setBedFromDate]     = useState('');
  const [bedToDate, setBedToDate]         = useState('');
  const [bedSnapshots, setBedSnapshots]   = useState([]);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [expandedDays, setExpandedDays]   = useState(new Set());
  // ── Live Queue state ─────────────────────────────────────────────────────
  const [bedView, setBedView]           = useState('queue');
  const [bedQueue, setBedQueue]         = useState(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [dischargeQueueDialog, setDischargeQueueDialog] = useState({
    open: false, admissionId: null, admissionNumber: '', patientName: '',
    bedNumber: '', departmentName: '', doctorId: '', diagnosis: '',
    notes: '', followUpDate: '', saving: false, error: '',
  });
  const [allDeptProviders, setAllDeptProviders] = useState({});

  // Department SSO dialog
  const [loginDept, setLoginDept] = useState(null);

  // Department browse: selected category + doctors list
  const [selectedDeptId, setSelectedDeptId]     = useState(null);
  const [deptDoctors, setDeptDoctors]           = useState([]);
  const [deptDoctorsLoading, setDeptDoctorsLoading] = useState(false);
  const catScrollRef = useRef(null);

  const handleSelectDept = useCallback(async (dept) => {
    setSelectedDeptId(dept.id);
    setLoginDept(dept);           // open SSO dialog immediately on category click
    setDeptDoctors([]);
    setDeptDoctorsLoading(true);
    try {
      const res = await api.get('/providers', { params: { departmentId: dept.id, type: 'doctor' } });
      setDeptDoctors(res.data?.providers || []);
    } catch (_) {}
    finally { setDeptDoctorsLoading(false); }
  }, []);

  // ── Guard: if user has an active dept session, block access until sign-out ──
  useEffect(() => {
    const deptToken = localStorage.getItem('deptToken');
    const deptSlug  = localStorage.getItem('deptDepartmentSlug');
    const hospSlug  = localStorage.getItem('hospitalSlug') || urlSlug;
    if (deptToken && deptSlug && hospSlug) {
      navigate(`/hospital/${hospSlug}/dashboard/department/${deptSlug}`, { replace: true });
    } else if (deptToken && deptSlug) {
      navigate(`/hospital/dashboard/department/${deptSlug}`, { replace: true });
    }
  }, [navigate, urlSlug]);

  // ── find own provider record ──────────────────────────────────────────────
  const initProvider = useCallback(async () => {
    try {
      const res  = await api.get('/providers');
      const list = res.data?.providers || [];
      const match = list.find(
        (p) => p.type === 'hospital' && p.email?.toLowerCase() === user?.email?.toLowerCase()
      );
      if (match) {
        setProviderId(match.id);
        setProviderInfo(match);
        // Save slug to localStorage so Navigation and dept routes can use it
        const slug = toHospitalSlug(match.name);
        localStorage.setItem('hospitalSlug', slug);
        // If on the old generic URL redirect to slug-based URL
        if (window.location.pathname === '/hospital/dashboard') {
          navigate(`/hospital/${slug}/dashboard`, { replace: true });
        }
        return match.id;
      }
    } catch (_) {}
    return null;
  }, [user?.email, navigate]);

  // ── load departments + appointments ──────────────────────────────────────
  const loadData = useCallback(async (pid) => {
    if (!pid) return;
    const [deptsRes, apptsRes] = await Promise.allSettled([
      api.get(`/providers/${pid}/departments`),
      api.get('/appointments', { params: { hospitalId: pid } }),
    ]);
    const depts = deptsRes.value?.data?.departments || [];
    setDepartments(depts);
    // Pre-fetch providers for every department in parallel
    if (depts.length) {
      Promise.allSettled(
        depts.map((d) =>
          api.get('/providers', { params: { departmentId: d.id, type: 'doctor' } })
             .then((r) => ({ id: d.id, providers: r.data?.providers || [] }))
             .catch(() => ({ id: d.id, providers: [] }))
        )
      ).then((results) => {
        const map = {};
        results.forEach((r) => { if (r.status === 'fulfilled') map[r.value.id] = r.value.providers; });
        setAllDeptProviders(map);
      });
    }
    const raw = apptsRes.value?.data;
    setAppointments(Array.isArray(raw) ? raw : (raw?.appointments || []));
  }, []);

  // ── Billing state ─────────────────────────────────────────────────────────
  const [billingData, setBillingData]       = useState([]);
  const [billingReport, setBillingReport]   = useState(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [subscribeDialog, setSubscribeDialog] = useState({
    open: false, departmentId: null, departmentName: '',
    plans: [], selectedTier: 'BASIC', billingCycle: 'MONTHLY',
    loading: false, status: { type: '', message: '' },
  });

  const loadBilling = useCallback(async (pid) => {
    if (!pid) return;
    setBillingLoading(true);
    try {
      const [sumRes, repRes] = await Promise.allSettled([
        api.get(`/hospital-billing/summary/${pid}`),
        api.get(`/hospital-billing/financial-report/${pid}`),
      ]);
      if (sumRes.status === 'fulfilled') setBillingData(sumRes.value.data || []);
      if (repRes.status === 'fulfilled') setBillingReport(repRes.value.data || null);
    } catch (_) {}
    finally { setBillingLoading(false); }
  }, []);

  const openSubscribeDialog = useCallback(async (dept) => {
    setSubscribeDialog({
      open: true, departmentId: dept.id, departmentName: dept.name,
      plans: [], selectedTier: 'BASIC', billingCycle: 'MONTHLY',
      loading: true, status: { type: '', message: '' },
    });
    try {
      const res = await api.get(`/hospital-billing/plans/${dept.id}`);
      setSubscribeDialog((p) => ({ ...p, plans: res.data || [], loading: false }));
    } catch { setSubscribeDialog((p) => ({ ...p, loading: false })); }
  }, []);

  const handleSubscribe = useCallback(async () => {
    const { departmentId, selectedTier, billingCycle } = subscribeDialog;
    setSubscribeDialog((p) => ({ ...p, loading: true, status: { type: '', message: '' } }));
    try {
      await api.post('/hospital-billing/subscribe', {
        departmentId, planTier: selectedTier, billingCycle, hospitalProviderId: providerId,
      });
      setSubscribeDialog((p) => ({ ...p, open: false }));
      loadBilling(providerId);
    } catch (err) {
      setSubscribeDialog((p) => ({
        ...p, loading: false,
        status: { type: 'error', message: err.response?.data?.error || 'Subscription failed' },
      }));
    }
  }, [subscribeDialog, providerId, loadBilling]);

  // ── load bed detail per department ───────────────────────────────────────
  const loadBeds = useCallback(async (pid, fromDate, toDate) => {
    if (!pid) return;
    setBedLoading(true);
    try {
      const params = {};
      if (fromDate) params.fromDate = fromDate;
      if (toDate)   params.toDate   = toDate;
      const res = await api.get(`/beds/hospital/${pid}`, { params });
      setBedDetail(res.data);
    } catch (_) { setBedDetail({ departments: [] }); }
    finally { setBedLoading(false); }
  }, []);

  // ── load daily snapshots from MongoDB ────────────────────────────────────
  const loadSnapshots = useCallback(async (pid, fromDate, toDate) => {
    if (!pid || (!fromDate && !toDate)) { setBedSnapshots([]); return; }
    setSnapshotLoading(true);
    try {
      const params = {};
      if (fromDate) params.fromDate = fromDate;
      if (toDate)   params.toDate   = toDate;
      const res = await api.get(`/beds/snapshots/${pid}`, { params });
      const snaps = res.data?.snapshots || [];
      setBedSnapshots(snaps);
      // Auto-expand the most recent day
      if (snaps.length) setExpandedDays(new Set([snaps[snaps.length - 1].snapshot_date]));
    } catch (_) { setBedSnapshots([]); }
    finally { setSnapshotLoading(false); }
  }, []);

  // ── load real-time bed queue ──────────────────────────────────────────────
  const loadBedQueue = useCallback(async (pid) => {
    if (!pid) return;
    setQueueLoading(true);
    try {
      const res = await api.get(`/beds/queue/${pid}`);
      setBedQueue(res.data);
    } catch (_) { setBedQueue(null); }
    finally { setQueueLoading(false); }
  }, []);

  // ── discharge patient from queue view ─────────────────────────────────────
  const handleQueueDischarge = useCallback(async () => {
    const { admissionId, doctorId, diagnosis, notes, followUpDate } = dischargeQueueDialog;
    if (!doctorId) {
      setDischargeQueueDialog((d) => ({ ...d, error: 'Please select a discharging doctor' }));
      return;
    }
    setDischargeQueueDialog((d) => ({ ...d, saving: true, error: '' }));
    try {
      await api.post(`/beds/admissions/${admissionId}/discharge`, {
        dischargedByProviderId: Number(doctorId),
        dischargeDiagnosis:     diagnosis    || null,
        dischargeNotes:         notes        || null,
        followUpDate:           followUpDate || null,
      });
      setDischargeQueueDialog({ open: false, admissionId: null, admissionNumber: '', patientName: '',
        bedNumber: '', departmentName: '', doctorId: '', diagnosis: '', notes: '', followUpDate: '', saving: false, error: '' });
      loadBedQueue(providerId);
      loadBeds(providerId);
    } catch (err) {
      setDischargeQueueDialog((d) => ({ ...d, saving: false, error: err.response?.data?.error || 'Discharge failed. Please try again.' }));
    }
  }, [dischargeQueueDialog, providerId, loadBedQueue, loadBeds]);

  // ── refresh all ──────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    setLoading(true);
    const pid = await initProvider();
    if (pid) await Promise.all([loadData(pid), loadBeds(pid), loadBedQueue(pid)]);
    setLoading(false);
  }, [initProvider, loadData, loadBeds, loadBedQueue]);

  // Load billing when billing tab becomes active
  useEffect(() => {
    if (active === 'billing' && providerId && billingData.length === 0 && !billingLoading) {
      loadBilling(providerId);
    }
  }, [active, providerId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Auto-refresh live queue every 30 s when the Beds tab is active ────────
  useEffect(() => {
    if (active !== 'beds' || !providerId || bedView !== 'queue') return;
    const timer = setInterval(() => loadBedQueue(providerId), 30000);
    const onVis = () => { if (document.visibilityState === 'visible') loadBedQueue(providerId); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); };
  }, [active, providerId, bedView, loadBedQueue]);

  // ── merge departments list with bed detail (dept list is always loaded) ─
  const deptBedRows = useMemo(() => {
    const bedMap = {};
    (bedDetail?.departments || []).forEach((d) => { bedMap[String(d.department_id)] = d; });
    return departments.map((d) => {
      const b = bedMap[String(d.id)] || {};
      return {
        id: d.id,
        name: d.name,
        total_beds:             Number(b.total_beds)             || 0,
        occupied_beds:          Number(b.occupied_beds)          || 0,
        available_beds:         Number(b.available_beds)         || 0,
        total_appointments:     Number(b.total_appointments)     || 0,
        completed_appointments: Number(b.completed_appointments) || 0,
        pending_appointments:   Number(b.pending_appointments)   || 0,
        bed_type_breakdown:     b.bed_type_breakdown             || {},
      };
    });
  }, [departments, bedDetail]);

  // ── computed totals ──────────────────────────────────────────────────────
  const bedTotals = useMemo(() => deptBedRows.reduce(
    (acc, d) => ({
      total:    acc.total    + d.total_beds,
      occupied: acc.occupied + d.occupied_beds,
      available:acc.available+ d.available_beds,
    }),
    { total: 0, occupied: 0, available: 0 }
  ), [deptBedRows]);

  // Flat deduped list of all doctors for the discharge dialog
  const hospitalDoctors = useMemo(() => {
    const seen = new Set();
    const docs = [];
    Object.values(allDeptProviders).forEach((list) => {
      list.forEach((p) => { if (!seen.has(p.id)) { seen.add(p.id); docs.push(p); } });
    });
    return docs.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [allDeptProviders]);

  const apptCounts = useMemo(() => {
    const total     = appointments.length;
    const completed = appointments.filter((a) => ['completed', 'served'].includes((a.status || '').toLowerCase())).length;
    const pending   = appointments.filter((a) => (a.status || '').toLowerCase() === 'pending').length;
    const scheduled = appointments.filter((a) => (a.status || '').toLowerCase() === 'scheduled').length;
    const cancelled = appointments.filter((a) => (a.status || '').toLowerCase() === 'cancelled').length;
    return { total, completed, pending, scheduled, cancelled };
  }, [appointments]);

  const sidebarW = collapsed ? 56 : SIDEBAR_W;

  return (
    <Box sx={{ display: 'flex', height: '100%', minHeight: 'calc(100vh - 64px)', bgcolor: '#F5F7FA' }}>

      {/* ── Dark Sidebar ─────────────────────────────────────────────────── */}
      <Box sx={{
        width: sidebarW, flexShrink: 0, bgcolor: SIDEBAR_BG,
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.2s', overflow: 'hidden',
        position: 'sticky', top: 64, alignSelf: 'flex-start',
        height: 'calc(100vh - 64px)',
      }}>
        {/* Sidebar header */}
        <Box sx={{
          px: collapsed ? 1 : 2, py: 1.5, minHeight: 56,
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          borderBottom: '1px solid #1F2937',
        }}>
          {!collapsed && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden' }}>
              <LocalHospitalRoundedIcon sx={{ color: '#67E8F9', fontSize: 20, flexShrink: 0 }} />
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {providerInfo?.name || t('hd.sidebar.hospital')}
              </Typography>
            </Box>
          )}
          <IconButton size="small" onClick={() => setCollapsed((c) => !c)} sx={{ color: '#9CA3AF', p: 0.5 }}>
            {collapsed ? <MenuIcon sx={{ fontSize: 18 }} /> : <ChevronLeftIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Box>

        {/* Nav items */}
        <Box sx={{ flex: 1, py: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV.map((item) => {
            const isActive = active === item.id && item.id !== 'manage';
            return (
              <Tooltip key={item.id} title={collapsed ? t(item.label) : ''} placement="right" arrow>
                <Box
                  onClick={() => { if (item.id === 'manage') { setActive('manage'); return; } setActive(item.id); }}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 1.5,
                    px: collapsed ? 1.5 : 2, py: 1.2,
                    cursor: 'pointer',
                    bgcolor: isActive ? SIDEBAR_ACTIVE : 'transparent',
                    color: isActive ? '#fff' : '#9CA3AF',
                    transition: 'all 0.15s',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    '&:hover': { bgcolor: isActive ? SIDEBAR_ACTIVE : SIDEBAR_HOVER, color: '#fff' },
                  }}
                >
                  {React.cloneElement(item.icon, {
                    sx: { fontSize: 18, color: isActive ? '#fff' : item.color, flexShrink: 0 },
                  })}
                  {!collapsed && (
                    <Typography sx={{ fontSize: 13, fontWeight: isActive ? 700 : 400, whiteSpace: 'nowrap' }}>
                      {t(item.label)}
                    </Typography>
                  )}
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Sidebar footer */}
        {!collapsed && (
          <Box sx={{ px: 2, py: 1.5, borderTop: '1px solid #1F2937' }}>
            <Typography sx={{ fontSize: 10, color: '#6B7280', fontWeight: 600 }}>{t('hd.sidebar.portal')}</Typography>
            <Typography sx={{ fontSize: 11, color: '#9CA3AF', mt: 0.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email}
            </Typography>
          </Box>
        )}
      </Box>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <Box sx={{ flex: 1, p: 3, overflowY: 'auto', minWidth: 0 }}>
        {loading ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* ══════════════════════════════════════════════════════════════
                 OVERVIEW
            ══════════════════════════════════════════════════════════════ */}
            {active === 'overview' && (
              <Box>
                {/* Page header */}
                <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 22, color: '#1A2332', lineHeight: 1.2 }}>
                      {providerInfo?.name || 'Hospital Dashboard'}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: '#6B7280', mt: 0.3 }}>
                      {t('hd.overview.sub')}
                    </Typography>
                  </Box>
                  <Tooltip title={t('hd.overview.refreshAll')}>
                    <IconButton onClick={loadAll} sx={{ bgcolor: '#fff', border: '1px solid #E8ECF0', borderRadius: 2 }}>
                      <RefreshRoundedIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                </Box>

                {/* KPI row */}
                <Stack direction="row" spacing={1.5} sx={{ mb: 2.5, flexWrap: 'wrap' }}>
                  <KpiCard label={t('hd.kpi.totalBeds')}    value={bedTotals.total}    icon={<BedRoundedIcon />}         color={C.blue}   bg="#E3F2FD" />
                  <KpiCard label={t('hd.kpi.occupiedBeds')} value={bedTotals.occupied} icon={<PeopleRoundedIcon />}       color={C.red}    bg="#FFEBEE" />
                  <KpiCard label={t('hd.kpi.availBeds')}    value={bedTotals.available}icon={<BedRoundedIcon />}         color={C.green}  bg="#E8F5E9" />
                  <KpiCard label={t('hd.kpi.departments')}  value={departments.length} icon={<MeetingRoomRoundedIcon />} color={C.teal}   bg="#E0F2F1" />
                  <KpiCard label={t('hd.kpi.appointments')} value={apptCounts.total}   icon={<EventRoundedIcon />}       color={C.orange} bg="#FFF3E0" />
                </Stack>

                {/* Charts + department list row */}
                <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
                  {/* Bed occupancy donut */}
                  <Paper elevation={0} sx={{ flex: 1, borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>{t('hd.overview.bedOccupancy')}</Typography>
                    {bedTotals.total === 0 ? (
                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noBedData')}</Typography>
                    ) : (
                      <DonutChart slices={[
                        { label: t('hd.donut.occupied'),  value: bedTotals.occupied,  color: C.red   },
                        { label: t('hd.donut.available'), value: bedTotals.available, color: C.green },
                      ]} />
                    )}
                  </Paper>

                  {/* Appointment breakdown donut */}
                  <Paper elevation={0} sx={{ flex: 1, borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', mb: 2 }}>{t('hd.overview.apptBreakdown')}</Typography>
                    {apptCounts.total === 0 ? (
                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noAppts')}</Typography>
                    ) : (
                      <DonutChart slices={[
                        { label: t('hd.donut.completed'), value: apptCounts.completed, color: C.green  },
                        { label: t('hd.donut.pending'),   value: apptCounts.pending,   color: C.orange },
                        { label: t('hd.donut.scheduled'), value: apptCounts.scheduled, color: C.blue   },
                        { label: t('hd.donut.cancelled'), value: apptCounts.cancelled, color: C.red    },
                      ].filter((s) => s.value > 0)} />
                    )}
                  </Paper>

                  {/* Department quick list */}
                  <Paper elevation={0} sx={{ flex: 1, borderRadius: 3, border: '1px solid #E8ECF0', p: 2.5, bgcolor: '#fff' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.kpi.departments')} ({departments.length})</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('departments')}>{t('hd.overview.viewAll')}</Button>
                    </Box>
                    {departments.length === 0 ? (
                      <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{t('hd.overview.noDepts')}</Typography>
                    ) : (
                      <Stack spacing={0.6} sx={{ maxHeight: 200, overflowY: 'auto' }}>
                        {departments.map((d) => (
                          <Box
                            key={d.id || d.department_id}
                            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 0.8, borderRadius: 1.5, bgcolor: '#F8FAFC', cursor: 'pointer', '&:hover': { bgcolor: '#F0F7FF' } }}
                            onClick={() => setLoginDept(d)}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {(() => { const t = getDeptTheme(d.name); const I = t.icon; return <Avatar sx={{ width: 22, height: 22, background: t.grad }}><I sx={{ fontSize: 13, color: '#fff' }} /></Avatar>; })()}
                              <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#1A2332' }}>{d.name}</Typography>
                            </Box>
                            <ChevronRightIcon sx={{ fontSize: 14, color: '#9CA3AF' }} />
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                </Stack>

                {/* Recent appointments mini table */}
                {appointments.length > 0 && (
                  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.overview.recentAppts')}</Typography>
                      <Button size="small" sx={{ fontSize: 11, textTransform: 'none', color: C.blue }} onClick={() => setActive('appointments')}>{t('hd.overview.viewAll')}</Button>
                    </Box>
                    <Box sx={{ overflowX: 'auto' }}>
                      <Table size="small" sx={{ minWidth: 540 }}>
                        <TableHead>
                          <TableRow>
                            {[t('hd.table.patient'), t('hd.table.doctor'), t('hd.table.department'), t('hd.table.date'), t('hd.table.status')].map((h) => (
                              <TableCell key={h} sx={TH}>{h}</TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {appointments.slice(0, 7).map((a) => (
                            <TableRow key={a.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                              <TableCell sx={TC}>{a.patient_name || a.patient_first_name || `Patient #${a.patient_id}`}</TableCell>
                              <TableCell sx={TC}>{a.doctor_name || '—'}</TableCell>
                              <TableCell sx={TC}>{a.department_name || '—'}</TableCell>
                              <TableCell sx={{ ...TC, whiteSpace: 'nowrap' }}>
                                {a.appointment_date ? format(parseISO(a.appointment_date), 'dd MMM yyyy') : '—'}
                              </TableCell>
                              <TableCell sx={TC}><StatusChip status={a.status} /></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </Box>
                  </Paper>
                )}
              </Box>
            )}

            {/* ══════════════════════════════════════════════════════════════
                 APPOINTMENTS
            ══════════════════════════════════════════════════════════════ */}
            {active === 'appointments' && (
              <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#fff', overflow: 'hidden' }}>
                <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid #F0F4F8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{t('hd.nav.appointments')} ({appointments.length})</Typography>
                  <Stack direction="row" spacing={1}>
                    {[
                      { label: `${apptCounts.completed} ${t('hd.status.completed')}`, color: C.green,  bg: '#E8F5E9' },
                      { label: `${apptCounts.pending} ${t('hd.status.pending')}`,     color: C.orange, bg: '#FFF3E0' },
                      { label: `${apptCounts.scheduled} ${t('hd.status.scheduled')}`, color: C.blue,   bg: '#E3F2FD' },
                    ].map((st) => (
                      <Chip key={st.label} label={st.label} size="small" sx={{ fontSize: 10, height: 20, bgcolor: st.bg, color: st.color, fontWeight: 600 }} />
                    ))}
                    <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('hd.appts.refresh')}</Button>
                  </Stack>
                </Box>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" sx={{ minWidth: 660 }}>
                    <TableHead>
                      <TableRow>
                        {[t('hd.table.patient'), t('hd.table.doctor'), t('hd.table.department'), t('hd.table.date'), t('hd.table.type'), t('hd.table.status')].map((h) => (
                          <TableCell key={h} sx={TH}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {appointments.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary', fontSize: 12 }}>
                            {t('hd.appts.noAppts')}
                          </TableCell>
                        </TableRow>
                      )}
                      {appointments.map((a) => (
                        <TableRow key={a.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                          <TableCell sx={TC}>{a.patient_name || a.patient_first_name || `Patient #${a.patient_id}`}</TableCell>
                          <TableCell sx={TC}>{a.doctor_name || '—'}</TableCell>
                          <TableCell sx={TC}>{a.department_name || '—'}</TableCell>
                          <TableCell sx={{ ...TC, whiteSpace: 'nowrap' }}>
                            {a.appointment_date ? format(parseISO(a.appointment_date), 'dd MMM yyyy') : '—'}
                          </TableCell>
                          <TableCell sx={TC}>{a.type || '—'}</TableCell>
                          <TableCell sx={TC}><StatusChip status={a.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </Paper>
            )}

            {/* ══════════════════════════════════════════════════════════════
                 BEDS
            ══════════════════════════════════════════════════════════════ */}
            {active === 'beds' && (
              <Box>
                {/* ── Header: Live Queue / Department View sub-tabs ──────────────── */}
                <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>{t('hd.beds.title')}</Typography>
                    {bedView === 'queue' && bedQueue && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#22C55E',
                          animation: 'bedPulse 2s infinite',
                          '@keyframes bedPulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.35 } } }} />
                        <Typography sx={{ fontSize: 11, color: '#22C55E', fontWeight: 700 }}>{t('hd.beds.live')}</Typography>
                      </Box>
                    )}
                  </Box>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Box sx={{ display: 'flex', borderRadius: 2, overflow: 'hidden', border: '1px solid #E8ECF0' }}>
                      {[{ id: 'queue', label: t('hd.beds.tabQueue') }, { id: 'depts', label: t('hd.beds.tabDepts') }].map((v) => (
                        <Button key={v.id} size="small" onClick={() => setBedView(v.id)}
                          sx={{ fontSize: 11, textTransform: 'none', borderRadius: 0, px: 1.5, minWidth: 100,
                            bgcolor: bedView === v.id ? C.blue : 'transparent',
                            color: bedView === v.id ? '#fff' : '#6B7280',
                            '&:hover': { bgcolor: bedView === v.id ? C.blue : '#F0F7FF' } }}>
                          {v.label}
                        </Button>
                      ))}
                    </Box>
                    <Tooltip title="Refresh">
                      <IconButton size="small"
                        onClick={() => bedView === 'queue' ? loadBedQueue(providerId) : loadBeds(providerId, bedFromDate, bedToDate)}
                        sx={{ border: '1px solid #E8ECF0', borderRadius: 1.5, p: 0.6 }}>
                        <RefreshRoundedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Box>

                {/* ══ LIVE QUEUE VIEW ══════════════════════════════════════════════ */}
                {bedView === 'queue' && (
                  <Box>
                    {/* Criticality summary bar */}
                    <Stack direction="row" sx={{ mb: 2, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
                      {[
                        { level: 'CRITICAL', color: '#C62828', bg: '#FFEBEE' },
                        { level: 'HIGH',     color: '#E65100', bg: '#FFF3E0' },
                        { level: 'MEDIUM',   color: '#1565C0', bg: '#DBEAFE' },
                        { level: 'LOW',      color: '#2E7D32', bg: '#DCFCE7' },
                      ].map(({ level, color, bg }) => (
                        <Chip key={level}
                          label={`${level.charAt(0) + level.slice(1).toLowerCase()}: ${bedQueue?.summary?.[level] || 0}`}
                          size="small" sx={{ fontSize: 11, fontWeight: 700, height: 24, bgcolor: bg, color }} />
                      ))}
                      <Chip label={`${bedQueue?.totalAdmitted || 0} ${t('hd.beds.totalAdmitted')}`} size="small"
                        sx={{ fontSize: 11, height: 24, bgcolor: '#F1F5F9', color: '#374151', fontWeight: 600 }} />
                      <Box sx={{ flex: 1 }} />
                      {bedQueue?.fetchedAt && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Typography sx={{ fontSize: 10, color: '#9CA3AF' }}>
                            {t('hd.beds.updated')} {format(new Date(bedQueue.fetchedAt), 'HH:mm:ss')}
                          </Typography>
                          {queueLoading && <CircularProgress size={10} />}
                        </Box>
                      )}
                    </Stack>

                    {queueLoading && !bedQueue ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                        <CircularProgress size={28} />
                        <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.loadingQueue')}</Typography>
                      </Box>
                    ) : !bedQueue || bedQueue.totalAdmitted === 0 ? (
                      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 5, textAlign: 'center' }}>
                        <BedRoundedIcon sx={{ fontSize: 40, color: '#CBD5E1', mb: 1 }} />
                        <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>{t('hd.beds.noPatients')}</Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: 12, mt: 0.5 }}>{t('hd.beds.allAvail')}</Typography>
                      </Paper>
                    ) : (
                      <Stack spacing={2}>
                        {/* Per-department groups sorted by worst criticality */}
                        {bedQueue.departments.map((dept) => {
                          const th = getDeptTheme(dept.department_name);
                          const Ic = th.icon;
                          const hasCritical = dept.admitted.some((p) => p.criticality === 'CRITICAL');
                          const hasHigh     = dept.admitted.some((p) => p.criticality === 'HIGH');
                          return (
                            <Paper key={dept.department_id} elevation={0} sx={{
                              borderRadius: 3, overflow: 'hidden',
                              border: hasCritical ? '2px solid #C62828' : hasHigh ? '2px solid #E65100' : '1px solid #E8ECF0',
                            }}>
                              {/* Dept header */}
                              <Box sx={{
                                px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 1.5,
                                bgcolor: hasCritical ? '#FFF5F5' : hasHigh ? '#FFFBF5' : '#F8FAFC',
                                borderBottom: '1px solid #F0F4F8',
                              }}>
                                <Box sx={{ width: 32, height: 32, borderRadius: 1.5, background: th.grad,
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <Ic sx={{ fontSize: 16, color: '#fff' }} />
                                </Box>
                                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332', flex: 1 }}>
                                  {dept.department_name}
                                </Typography>
                                <Chip label={`${dept.admitted.length} ${t('hd.beds.admitted')}`} size="small"
                                  sx={{ fontSize: 10, height: 20, bgcolor: '#E3F2FD', color: C.blue, fontWeight: 600 }} />
                                {hasCritical && (
                                  <Chip label={t('hd.beds.criticalChip')} size="small"
                                    sx={{ fontSize: 10, height: 20, bgcolor: '#FFEBEE', color: '#C62828', fontWeight: 700 }} />
                                )}
                              </Box>
                              {/* Patients table */}
                              <Box sx={{ overflowX: 'auto' }}>
                                <Table size="small" sx={{ minWidth: 640 }}>
                                  <TableHead>
                                    <TableRow>
                                      {[t('hd.beds.colBedType'), t('hd.table.patient'), t('hd.beds.colCriticality'), t('hd.beds.colAdmitted'), t('hd.beds.colDuration'), t('hd.table.doctor'), t('hd.beds.colApptStatus'), t('hd.beds.colAction')].map((h) => (
                                        <TableCell key={h} sx={TH}>{h}</TableCell>
                                      ))}
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {dept.admitted.map((p) => {
                                      const CC = {
                                        CRITICAL: { color: '#C62828', bg: '#FFEBEE', border: '#C62828' },
                                        HIGH:     { color: '#D97706', bg: '#FFF3E0', border: '#E65100' },
                                        MEDIUM:   { color: '#1565C0', bg: '#DBEAFE', border: '#60A5FA' },
                                        LOW:      { color: '#2E7D32', bg: '#DCFCE7', border: '#86EFAC' },
                                      };
                                      const cc = CC[p.criticality] || CC.MEDIUM;
                                      const admMs = p.admitted_at ? Date.now() - new Date(p.admitted_at).getTime() : 0;
                                      const hrs = Math.floor(admMs / 3_600_000);
                                      const dur = hrs >= 24
                                        ? `${Math.floor(hrs / 24)}d ${hrs % 24}h`
                                        : `${hrs}h ${Math.floor((admMs % 3_600_000) / 60_000)}m`;
                                      return (
                                        <TableRow key={p.id} hover sx={{ borderLeft: `3px solid ${cc.border}`, '&:last-child td': { borderBottom: 0 } }}>
                                          <TableCell sx={TC}>
                                            <Typography sx={{ fontWeight: 700, fontSize: 12 }}>{p.bed_number}</Typography>
                                            <Box sx={{ display: 'inline-block', px: 0.75, py: 0.1, borderRadius: 0.75, mt: 0.2,
                                              bgcolor: `${BED_TYPE_COLOR_MAP[p.bed_type] || C.blue}18` }}>
                                              <Typography sx={{ fontSize: 9, fontWeight: 700, color: BED_TYPE_COLOR_MAP[p.bed_type] || C.blue }}>{p.bed_type}</Typography>
                                            </Box>
                                          </TableCell>
                                          <TableCell sx={TC}>
                                            <Typography sx={{ fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{p.patient_name || '—'}</Typography>
                                            <Typography sx={{ fontSize: 10, color: '#9CA3AF' }}>{p.admission_number}</Typography>
                                          </TableCell>
                                          <TableCell sx={TC}>
                                            <Chip label={p.criticality} size="small"
                                              sx={{ fontSize: 10, height: 20, bgcolor: cc.bg, color: cc.color, fontWeight: 700 }} />
                                          </TableCell>
                                          <TableCell sx={{ ...TC, fontSize: 11, whiteSpace: 'nowrap' }}>
                                            {p.admitted_at ? format(new Date(p.admitted_at), 'dd MMM HH:mm') : '—'}
                                          </TableCell>
                                          <TableCell sx={{ ...TC, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
                                            color: p.criticality === 'CRITICAL' ? '#C62828' : '#374151' }}>
                                            {p.admitted_at ? dur : '—'}
                                          </TableCell>
                                          <TableCell sx={{ ...TC, fontSize: 11, whiteSpace: 'nowrap' }}>{p.admitting_doctor_name || '—'}</TableCell>
                                          <TableCell sx={TC}>
                                            {p.appointment_status
                                              ? <StatusChip status={p.appointment_status} />
                                              : <Typography sx={{ fontSize: 11, color: '#9CA3AF' }}>—</Typography>}
                                          </TableCell>
                                          <TableCell sx={TC}>
                                            <Button size="small" variant="outlined" color="error"
                                              onClick={() => setDischargeQueueDialog({
                                                open: true, admissionId: p.id,
                                                admissionNumber: p.admission_number,
                                                patientName: p.patient_name || '—',
                                                bedNumber: `${p.bed_number} (${p.bed_type})`,
                                                departmentName: dept.department_name,
                                                doctorId: '', diagnosis: '', notes: '', followUpDate: '',
                                                saving: false, error: '',
                                              })}
                                              sx={{ fontSize: 10, textTransform: 'none', borderRadius: 1.5, py: 0.3, px: 1, whiteSpace: 'nowrap' }}>
                                              {t('hd.beds.discharge')}
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </TableBody>
                                </Table>
                              </Box>
                            </Paper>
                          );
                        })}

                        {/* Recently discharged — last 24 h */}
                        {bedQueue.recentDischarges?.length > 0 && (
                          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', overflow: 'hidden' }}>
                            <Box sx={{ px: 2, py: 1.25, bgcolor: '#F0FFF4', borderBottom: '1px solid #D1FAE5',
                              display: 'flex', alignItems: 'center', gap: 1 }}>
                              <CheckCircleRoundedIcon sx={{ fontSize: 16, color: C.green }} />
                              <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('hd.beds.recentDischarged')}</Typography>
                              <Chip label={bedQueue.recentDischarges.length} size="small"
                                sx={{ fontSize: 10, height: 18, bgcolor: '#BBF7D0', color: '#166534' }} />
                            </Box>
                            <Box sx={{ overflowX: 'auto' }}>
                              <Table size="small" sx={{ minWidth: 580 }}>
                                <TableHead>
                                  <TableRow>
                                    {[t('hd.beds.colBed'), t('hd.table.patient'), t('hd.table.department'), t('hd.beds.colAdmitted'), t('hd.beds.colDischarged'), t('hd.beds.colLOS'), t('hd.beds.colDiagnosis'), t('hd.beds.colDischargedBy')].map((h) => (
                                      <TableCell key={h} sx={TH}>{h}</TableCell>
                                    ))}
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {bedQueue.recentDischarges.map((p) => {
                                    const admMs = p.admitted_at && p.discharged_at
                                      ? new Date(p.discharged_at) - new Date(p.admitted_at) : 0;
                                    const ah = Math.floor(admMs / 3_600_000);
                                    const los = ah >= 24 ? `${Math.floor(ah / 24)}d ${ah % 24}h` : `${ah}h`;
                                    return (
                                      <TableRow key={p.id} hover sx={{ '&:last-child td': { borderBottom: 0 }, bgcolor: '#FAFFFC' }}>
                                        <TableCell sx={TC}>
                                          <Typography sx={{ fontWeight: 600, fontSize: 12 }}>{p.bed_number}</Typography>
                                          <Typography sx={{ fontSize: 9, color: '#9CA3AF' }}>{p.bed_type}</Typography>
                                        </TableCell>
                                        <TableCell sx={TC}>
                                          <Typography sx={{ fontSize: 12 }}>{p.patient_name || '—'}</Typography>
                                          <Typography sx={{ fontSize: 10, color: '#9CA3AF' }}>{p.admission_number}</Typography>
                                        </TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11 }}>{p.department_name}</TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11, whiteSpace: 'nowrap' }}>
                                          {p.admitted_at ? format(new Date(p.admitted_at), 'dd MMM HH:mm') : '—'}
                                        </TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11, whiteSpace: 'nowrap' }}>
                                          {p.discharged_at ? format(new Date(p.discharged_at), 'dd MMM HH:mm') : '—'}
                                        </TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11, fontWeight: 600 }}>{los || '—'}</TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {p.discharge_diagnosis || '—'}
                                        </TableCell>
                                        <TableCell sx={{ ...TC, fontSize: 11 }}>{p.discharging_doctor_name || '—'}</TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </Box>
                          </Paper>
                        )}
                      </Stack>
                    )}
                  </Box>
                )}

                {/* ══ DEPARTMENT VIEW ══════════════════════════════════════════════ */}
                {bedView === 'depts' && (
                <>

                {/* ── Date Range Filter Panel ───────────────────────────────────── */}
                <Paper elevation={0} sx={{ mb: 2.5, px: 2.5, py: 2, borderRadius: 3, border: '1px solid #E8ECF0', bgcolor: '#F8FAFC' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <CalendarTodayRoundedIcon sx={{ fontSize: 16, color: C.blue }} />
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1A2332' }}>{t('hd.beds.filterTitle')}</Typography>
                    {(bedFromDate || bedToDate) && (
                      <Chip
                        label="Clear"
                        size="small"
                        onDelete={() => { setBedFromDate(''); setBedToDate(''); setBedSnapshots([]); setExpandedDays(new Set()); loadBeds(providerId, '', ''); }}
                        sx={{ fontSize: 10, height: 20, ml: 1 }}
                      />
                    )}
                  </Box>
                  <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 30 }}>{t('hd.beds.filterFrom')}</Typography>
                      <TextField
                        type="date"
                        id="bed-from-date" name="bed-from-date"
                        size="small"
                        value={bedFromDate}
                        onChange={(e) => setBedFromDate(e.target.value)}
                        inputProps={{ max: bedToDate || undefined }}
                        sx={{ '& .MuiInputBase-input': { fontSize: 13, py: 0.8 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                      />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontSize: 12, color: '#6B7280', fontWeight: 600, minWidth: 12 }}>{t('hd.beds.filterTo')}</Typography>
                      <TextField
                        type="date"
                        id="bed-to-date" name="bed-to-date"
                        size="small"
                        value={bedToDate}
                        onChange={(e) => setBedToDate(e.target.value)}
                        inputProps={{ min: bedFromDate || undefined }}
                        sx={{ '& .MuiInputBase-input': { fontSize: 13, py: 0.8 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                      />
                    </Box>
                    <Button
                      variant="contained"
                      size="small"
                      disabled={!bedFromDate && !bedToDate}
                      onClick={() => { loadBeds(providerId, bedFromDate, bedToDate); loadSnapshots(providerId, bedFromDate, bedToDate); }}
                      sx={{ fontSize: 12, textTransform: 'none', borderRadius: 2, px: 2 }}
                    >
                      {t('hd.beds.filterApply')}
                    </Button>
                    {(bedFromDate || bedToDate) && (
                      <Typography sx={{ fontSize: 11, color: '#6B7280', fontStyle: 'italic' }}>
                        Showing admissions{bedFromDate ? ` from ${bedFromDate}` : ''}{bedToDate ? ` to ${bedToDate}` : ''}
                      </Typography>
                    )}
                  </Stack>
                </Paper>

                {/* Totals row */}
                <Stack direction="row" spacing={1.5} sx={{ mb: 2.5, flexWrap: 'wrap' }}>
                  <KpiCard label={t('hd.kpi.totalBeds')}    value={bedTotals.total}    icon={<BedRoundedIcon />}       color={C.blue}  bg="#E3F2FD" />
                  <KpiCard label={t('hd.kpi.occupiedBeds')} value={bedTotals.occupied} icon={<PeopleRoundedIcon />}    color={C.red}   bg="#FFEBEE" />
                  <KpiCard label={t('hd.kpi.availBeds')}    value={bedTotals.available}icon={<BedRoundedIcon />}       color={C.green} bg="#E8F5E9" />
                </Stack>

                {/* ── Daily Snapshot History (MongoDB) ─────────────────────── */}
                {(bedFromDate || bedToDate) && (
                  <Paper elevation={0} sx={{ mb: 2.5, borderRadius: 3, border: '1px solid #E8ECF0', overflow: 'hidden' }}>
                    {/* Header */}
                    <Box sx={{ px: 2.5, py: 1.5, bgcolor: '#F0F7FF', borderBottom: '1px solid #E8ECF0', display: 'flex', alignItems: 'center', gap: 1 }}>
                      <HistoryRoundedIcon sx={{ fontSize: 17, color: C.blue }} />
                      <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>{t('hd.beds.snapshotTitle')}</Typography>
                      {snapshotLoading && <CircularProgress size={14} sx={{ ml: 1 }} />}
                      {!snapshotLoading && bedSnapshots.length > 0 && (
                        <Chip label={`${bedSnapshots.length} day${bedSnapshots.length !== 1 ? 's' : ''}`} size="small"
                          sx={{ fontSize: 10, height: 18, bgcolor: '#DBEAFE', color: C.blue, ml: 0.5 }} />
                      )}
                      {!snapshotLoading && bedSnapshots.length === 0 && (
                        <Typography sx={{ fontSize: 11, color: '#9CA3AF', fontStyle: 'italic', ml: 0.5 }}>
                          {t('hd.beds.snapshotNone')}
                        </Typography>
                      )}
                    </Box>

                    {/* Per-day rows */}
                    {bedSnapshots.map((snap) => {
                      const isOpen = expandedDays.has(snap.snapshot_date);
                      const snapTotal    = snap.departments.reduce((s, d) => s + (d.total_beds    || 0), 0);
                      const snapOccupied = snap.departments.reduce((s, d) => s + (d.occupied_beds || 0), 0);
                      const snapAvail    = snap.departments.reduce((s, d) => s + (d.available_beds|| 0), 0);
                      const occPct       = snapTotal > 0 ? Math.round((snapOccupied / snapTotal) * 100) : 0;
                      return (
                        <Box key={snap.snapshot_date} sx={{ borderBottom: '1px solid #F0F4F8' }}>
                          {/* Day header — clickable */}
                          <Box
                            onClick={() => setExpandedDays((prev) => {
                              const next = new Set(prev);
                              isOpen ? next.delete(snap.snapshot_date) : next.add(snap.snapshot_date);
                              return next;
                            })}
                            sx={{ px: 2.5, py: 1.25, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer',
                              '&:hover': { bgcolor: '#F8FAFC' } }}
                          >
                            <ExpandMoreRoundedIcon sx={{ fontSize: 18, color: '#9CA3AF', transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                            <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332', minWidth: 110 }}>
                              {snap.snapshot_date}
                            </Typography>
                            <Stack direction="row" spacing={0.75}>
                              <Chip label={`${snapTotal} total`}    size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#DBEAFE', color: C.blue }} />
                              <Chip label={`${snapOccupied} occ`}  size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#FEE2E2', color: C.red }} />
                              <Chip label={`${snapAvail} avail`}   size="small" sx={{ fontSize: 10, height: 18, bgcolor: '#DCFCE7', color: C.green }} />
                            </Stack>
                            <LinearProgress variant="determinate" value={occPct}
                              sx={{ flex: 1, height: 4, borderRadius: 3, bgcolor: '#F0F4F8', ml: 1,
                                '& .MuiLinearProgress-bar': { bgcolor: occPct > 80 ? C.red : occPct > 50 ? C.orange : C.green } }} />
                            <Typography sx={{ fontSize: 11, color: '#9CA3AF', minWidth: 36 }}>{occPct}%</Typography>
                          </Box>

                          {/* Expanded dept breakdown */}
                          {isOpen && (
                            <Box sx={{ px: 2.5, pb: 1.5, bgcolor: '#FAFBFC' }}>
                              <Stack spacing={0.75}>
                                {snap.departments.map((d) => {
                                  const dOcc = d.total_beds > 0 ? Math.round((d.occupied_beds / d.total_beds) * 100) : 0;
                                  const bedTypes = Object.entries(d.bed_type_breakdown || {});
                                  return (
                                    <Box key={d.department_id} sx={{
                                      display: 'flex', alignItems: 'center', gap: 1.5,
                                      px: 1.5, py: 1, borderRadius: 2, bgcolor: '#fff',
                                      border: '1px solid #F0F4F8',
                                    }}>
                                      <Typography sx={{ fontWeight: 600, fontSize: 12, color: '#374151', flex: '0 0 160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {d.department_name}
                                      </Typography>
                                      <Stack direction="row" spacing={0.5} sx={{ flex: '0 0 auto' }}>
                                        <Typography sx={{ fontSize: 11, color: C.blue, fontWeight: 700 }}>{d.total_beds}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1' }}>·</Typography>
                                        <Typography sx={{ fontSize: 11, color: C.red, fontWeight: 700 }}>{d.occupied_beds}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1' }}>·</Typography>
                                        <Typography sx={{ fontSize: 11, color: C.green, fontWeight: 700 }}>{d.available_beds}</Typography>
                                      </Stack>
                                      {bedTypes.length > 0 && (
                                        <Stack direction="row" spacing={0} sx={{ flexWrap: 'wrap', gap: '4px', flex: 1 }}>
                                          {bedTypes.map(([bedType, stats]) => {
                                            const typeColor = BED_TYPE_COLOR_MAP[bedType] || C.blue;
                                            return (
                                              <Box key={bedType} sx={{
                                                px: 0.75, py: 0.25, borderRadius: 1,
                                                bgcolor: `${typeColor}12`, border: `1px solid ${typeColor}30`,
                                                display: 'flex', alignItems: 'center', gap: 0.5,
                                              }}>
                                                <Typography sx={{ fontSize: 9, fontWeight: 700, color: typeColor }}>{bedType}</Typography>
                                                <Typography sx={{ fontSize: 9, color: '#CBD5E1' }}>·</Typography>
                                                <Typography sx={{ fontSize: 10, color: C.red, fontWeight: 700 }}>{stats.occupied}</Typography>
                                                <Typography sx={{ fontSize: 9, color: '#9CA3AF' }}>/{stats.total}</Typography>
                                              </Box>
                                            );
                                          })}
                                        </Stack>
                                      )}
                                      <LinearProgress variant="determinate" value={dOcc}
                                        sx={{ flex: '0 0 60px', height: 4, borderRadius: 3, bgcolor: '#F0F4F8',
                                          '& .MuiLinearProgress-bar': { bgcolor: dOcc > 80 ? C.red : dOcc > 50 ? C.orange : C.green } }} />
                                    </Box>
                                  );
                                })}
                              </Stack>
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Paper>
                )}

                {bedLoading ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 8 }}>
                    <CircularProgress size={32} />
                    <Typography sx={{ ml: 2, color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.loadingBeds')}</Typography>
                  </Box>
                ) : departments.length === 0 ? (
                  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 5, textAlign: 'center' }}>
                    <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{t('hd.beds.noDepts')}</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => setActive('manage')}>{t('hd.beds.configureDepts')}</Button>
                  </Paper>
                ) : (
                  <>
                    {/* Department bed rows — vertical, like departments page */}
                    <Stack spacing={1.5}>
                      {deptBedRows.map((dept) => {
                        const occ = dept.total_beds > 0 ? Math.round((dept.occupied_beds / dept.total_beds) * 100) : 0;
                        const th  = getDeptTheme(dept.name);
                        const Ic  = th.icon;
                        const bedTypes = Object.entries(dept.bed_type_breakdown || {});
                        return (
                          <Paper key={dept.id} elevation={0}
                            sx={{
                              display: 'flex', alignItems: 'center', gap: 2,
                              px: 2, py: 1.5, borderRadius: 3,
                              border: '1px solid #E8ECF0', bgcolor: '#fff',
                              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            }}
                          >
                            {/* Medical image tile */}
                            <Box sx={{
                              width: 76, height: 76, borderRadius: 2.5, flexShrink: 0,
                              overflow: 'hidden', border: '1px solid #E8ECF0',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              bgcolor: '#fff', position: 'relative',
                            }}>
                              {th.img ? (
                                <>
                                  <Box component="img" src={th.img}
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      e.currentTarget.parentElement.querySelector('.bed-icon-fallback').style.display = 'flex';
                                    }}
                                    sx={{ width: '100%', height: '100%', objectFit: 'contain', p: '5px' }}
                                  />
                                  <Box className="bed-icon-fallback" sx={{
                                    display: 'none', position: 'absolute', inset: 0,
                                    background: th.grad, alignItems: 'center', justifyContent: 'center',
                                  }}>
                                    <Ic sx={{ fontSize: 34, color: '#fff', opacity: 0.9 }} />
                                  </Box>
                                </>
                              ) : (
                                <Box sx={{ width: '100%', height: '100%', background: th.grad, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Ic sx={{ fontSize: 34, color: '#fff', opacity: 0.9 }} />
                                </Box>
                              )}
                            </Box>

                            {/* Dept info + bed type breakdown */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              {/* Name + occupancy chip */}
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#1A2332' }}>{dept.name}</Typography>
                                <Chip
                                  label={dept.total_beds === 0 ? 'No beds' : `${occ}% full`}
                                  size="small"
                                  sx={{ fontSize: 10, height: 18,
                                    bgcolor: dept.total_beds === 0 ? '#F0F4F8' : occ > 80 ? '#FFEBEE' : occ > 50 ? '#FFF3E0' : '#E8F5E9',
                                    color:  dept.total_beds === 0 ? '#6B7280' : occ > 80 ? C.red     : occ > 50 ? C.orange   : C.green }}
                                />
                              </Box>

                              {/* Bed type tags */}
                              {bedTypes.length > 0 ? (
                                <Stack direction="row" spacing={0} sx={{ flexWrap: 'wrap', gap: '6px', mb: 0.75 }}>
                                  {bedTypes.map(([bedType, stats]) => {
                                    const typeColor = BED_TYPE_COLOR_MAP[bedType] || C.blue;
                                    return (
                                      <Box key={bedType} sx={{
                                        display: 'flex', alignItems: 'center', gap: 0.5,
                                        px: 1, py: 0.4, borderRadius: 1.5,
                                        bgcolor: `${typeColor}12`, border: `1px solid ${typeColor}30`,
                                      }}>
                                        <Typography sx={{ fontSize: 10, fontWeight: 700, color: typeColor, textTransform: 'uppercase', letterSpacing: 0.5 }}>{bedType}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1' }}>·</Typography>
                                        <Typography sx={{ fontSize: 11, fontWeight: 800, color: C.blue }}>{stats.total}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>{t('hd.beds.bedTotal')}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1' }}>·</Typography>
                                        <Typography sx={{ fontSize: 11, fontWeight: 700, color: C.red }}>{stats.occupied}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', mx: 0.25 }}>{t('hd.beds.bedOcc')}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1' }}>·</Typography>
                                        <Typography sx={{ fontSize: 11, fontWeight: 700, color: C.green }}>{stats.available}</Typography>
                                        <Typography sx={{ fontSize: 10, color: '#CBD5E1', ml: 0.25 }}>{t('hd.beds.bedAvail')}</Typography>
                                      </Box>
                                    );
                                  })}
                                </Stack>
                              ) : (
                                <Typography sx={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic', mb: 0.75 }}>{t('hd.beds.noBeds')}</Typography>
                              )}

                              {/* Summary stats + occupancy bar */}
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Stack direction="row" divider={<Typography sx={{ color: '#CBD5E1', fontSize: 10 }}>·</Typography>} spacing={1}>
                                  <Typography sx={{ fontSize: 11, color: C.blue,  fontWeight: 700 }}>{dept.total_beds} {t('hd.beds.bedTotal')}</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.red,   fontWeight: 700 }}>{dept.occupied_beds} {t('hd.beds.bedOcc')}</Typography>
                                  <Typography sx={{ fontSize: 11, color: C.green, fontWeight: 700 }}>{dept.available_beds} {t('hd.beds.bedAvail')}</Typography>
                                </Stack>
                                <LinearProgress variant="determinate" value={occ}
                                  sx={{ flex: 1, height: 5, borderRadius: 3, bgcolor: '#F0F4F8',
                                    '& .MuiLinearProgress-bar': { bgcolor: occ > 80 ? C.red : occ > 50 ? C.orange : C.green } }} />
                              </Box>
                            </Box>
                          </Paper>
                        );
                      })}
                    </Stack>
                  </>
                )}
                </>
                )}

                {/* ── Quick Discharge Dialog ────────────────────────────────────── */}
                <Dialog
                  open={dischargeQueueDialog.open}
                  onClose={() => !dischargeQueueDialog.saving && setDischargeQueueDialog((d) => ({ ...d, open: false }))}
                  maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                  <DialogTitle sx={{ pb: 0.5 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{t('hd.discharge.title')}</Typography>
                    <Typography sx={{ fontSize: 12, color: '#6B7280', mt: 0.25 }}>
                      {dischargeQueueDialog.patientName} · {dischargeQueueDialog.bedNumber} · {dischargeQueueDialog.departmentName}
                    </Typography>
                  </DialogTitle>
                  <DialogContent sx={{ pt: 1.5 }}>
                    {dischargeQueueDialog.error && (
                      <Alert severity="error" sx={{ mb: 2, fontSize: 12 }}>{dischargeQueueDialog.error}</Alert>
                    )}
                    <Stack spacing={2} sx={{ mt: 0.5 }}>
                      <TextField
                        select label={t('hd.discharge.doctor')} id="discharge-doctor-select"
                        value={dischargeQueueDialog.doctorId}
                        onChange={(e) => setDischargeQueueDialog((d) => ({ ...d, doctorId: e.target.value, error: '' }))}
                        size="small" fullWidth SelectProps={{ native: true }}
                        InputLabelProps={{ shrink: true }}>
                        <option value="">{t('hd.discharge.selectDoctor')}</option>
                        {hospitalDoctors.map((doc) => <option key={doc.id} value={doc.id}>{doc.name}</option>)}
                      </TextField>
                      <TextField id="discharge-diagnosis" name="discharge-diagnosis" label={t('hd.discharge.diagnosis')} value={dischargeQueueDialog.diagnosis}
                        onChange={(e) => setDischargeQueueDialog((d) => ({ ...d, diagnosis: e.target.value }))}
                        size="small" fullWidth multiline rows={2} />
                      <TextField id="discharge-notes" name="discharge-notes" label={t('hd.discharge.notes')} value={dischargeQueueDialog.notes}
                        onChange={(e) => setDischargeQueueDialog((d) => ({ ...d, notes: e.target.value }))}
                        size="small" fullWidth multiline rows={2} />
                      <TextField id="discharge-followup" name="discharge-followup" type="date" label={t('hd.discharge.followUp')} value={dischargeQueueDialog.followUpDate}
                        onChange={(e) => setDischargeQueueDialog((d) => ({ ...d, followUpDate: e.target.value }))}
                        size="small" fullWidth InputLabelProps={{ shrink: true }} />
                    </Stack>
                  </DialogContent>
                  <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                    <Button
                      onClick={() => setDischargeQueueDialog((d) => ({ ...d, open: false }))}
                      disabled={dischargeQueueDialog.saving}
                      sx={{ textTransform: 'none', color: '#6B7280' }}>
                      {t('hd.discharge.cancel')}
                    </Button>
                    <Button onClick={handleQueueDischarge} variant="contained" color="error"
                      disabled={dischargeQueueDialog.saving}
                      sx={{ textTransform: 'none', borderRadius: 2, px: 3 }}>
                      {dischargeQueueDialog.saving ? t('hd.discharge.discharging') : t('hd.discharge.confirm')}
                    </Button>
                  </DialogActions>
                </Dialog>
              </Box>
            )}

            {/* ══════════════════════════════════════════════════════════════
                 DEPARTMENTS
            ══════════════════════════════════════════════════════════════ */}
            {active === 'departments' && (
              <Box>
                <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#1A2332' }}>{t('hd.nav.departments')} ({departments.length})</Typography>
                  <Button size="small" variant="outlined" onClick={() => loadData(providerId)} sx={{ fontSize: 11, textTransform: 'none', borderRadius: 2 }}>{t('hd.depts.refresh')}</Button>
                </Box>

                {departments.length === 0 ? (
                  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8ECF0', p: 5, textAlign: 'center' }}>
                    <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{t('hd.depts.noDepts')}</Typography>
                    <Button sx={{ mt: 2 }} variant="outlined" size="small" onClick={() => navigate('/hospital/admin')}>{t('hd.depts.addInAdmin')}</Button>
                  </Paper>
                ) : (
                  <>
                    {/* ── Department vertical list ── */}
                    <Stack spacing={1.5}>
                      {departments.map((d) => {
                        const th  = getDeptTheme(d.name);
                        const Ic  = th.icon;
                        const sel = selectedDeptId === d.id;
                        const docs = allDeptProviders[d.id] || [];
                        return (
                          <Paper key={d.id || d.department_id} elevation={0}
                            onClick={() => handleSelectDept(d)}
                            sx={{
                              display: 'flex', alignItems: 'center', gap: 2,
                              px: 2, py: 1.5, borderRadius: 3, cursor: 'pointer',
                              border: sel ? `1.5px solid ${th.color}` : '1px solid #E8ECF0',
                              bgcolor: sel ? `${th.color}08` : '#fff',
                              boxShadow: sel ? `0 4px 16px ${th.color}20` : '0 1px 4px rgba(0,0,0,0.04)',
                              transition: 'all .15s',
                              '&:hover': { border: `1.5px solid ${th.color}99`, boxShadow: `0 3px 12px ${th.color}18` },
                            }}
                          >
                            {/* Medical image tile */}
                            <Box sx={{
                              width: 76, height: 76, borderRadius: 2.5, flexShrink: 0,
                              overflow: 'hidden', border: '1px solid #E8ECF0',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              bgcolor: '#fff', position: 'relative',
                            }}>
                              {th.img ? (
                                <>
                                  <Box component="img" src={th.img}
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      e.currentTarget.parentElement.querySelector('.dept-icon-fallback').style.display = 'flex';
                                    }}
                                    sx={{ width: '100%', height: '100%', objectFit: 'contain', p: '5px' }}
                                  />
                                  <Box className="dept-icon-fallback" sx={{
                                    display: 'none', position: 'absolute', inset: 0,
                                    background: th.grad, alignItems: 'center', justifyContent: 'center',
                                  }}>
                                    <Ic sx={{ fontSize: 34, color: '#fff', opacity: 0.9 }} />
                                  </Box>
                                </>
                              ) : (
                                <Box sx={{ display: 'flex', width: '100%', height: '100%',
                                  background: th.grad, alignItems: 'center', justifyContent: 'center' }}>
                                  <Ic sx={{ fontSize: 34, color: '#fff', opacity: 0.9 }} />
                                </Box>
                              )}
                            </Box>

                            {/* Name + doctors row */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.6 }}>
                                <Typography sx={{
                                  fontWeight: 700, fontSize: 14,
                                  color: sel ? th.color : '#1A2332',
                                }} noWrap>
                                  {d.name}
                                </Typography>
                                {sel && <CheckCircleRoundedIcon sx={{ fontSize: 16, color: th.color, flexShrink: 0 }} />}
                              </Box>

                              {/* Horizontal doctor/staff avatars */}
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexWrap: 'nowrap', overflow: 'hidden' }}>
                                {docs.length === 0 ? (
                                  <Typography sx={{ fontSize: 11, color: '#9CA3AF' }}>{t('hd.depts.noStaff')}</Typography>
                                ) : (
                                  <>
                                    {docs.slice(0, 7).map((doc) => (
                                      <Tooltip key={doc.id} title={`Dr. ${doc.name}${doc.specialization ? ` — ${doc.specialization}` : ''}`} arrow>
                                        <Avatar
                                          src={doc.avatar || undefined}
                                          sx={{
                                            width: 30, height: 30, fontSize: 11, fontWeight: 700,
                                            bgcolor: `${th.color}22`, color: th.color,
                                            border: `1.5px solid ${th.color}50`,
                                            flexShrink: 0,
                                          }}
                                        >
                                          {!doc.avatar && (doc.name?.charAt(0)?.toUpperCase() || 'D')}
                                        </Avatar>
                                      </Tooltip>
                                    ))}
                                    {docs.length > 7 && (
                                      <Avatar sx={{
                                        width: 30, height: 30, fontSize: 10,
                                        bgcolor: '#E8ECF0', color: '#6B7280', flexShrink: 0,
                                      }}>
                                        +{docs.length - 7}
                                      </Avatar>
                                    )}
                                  </>
                                )}
                              </Box>
                            </Box>

                            <ChevronRightIcon sx={{ fontSize: 20, color: sel ? th.color : '#C4C9D4', flexShrink: 0 }} />
                          </Paper>
                        );
                      })}
                    </Stack>
                  </>
                )}
              </Box>
            )}

            {active === 'billing' && (
              <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
                {/* Header */}
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
                  <CreditCardRoundedIcon sx={{ color: '#A78BFA', fontSize: 28 }} />
                  <Typography variant="h5" fontWeight={700}>{t('hd.billing.title')}</Typography>
                  <Box sx={{ flex: 1 }} />
                  <Button size="small" variant="outlined" startIcon={<RefreshRoundedIcon />}
                    onClick={() => loadBilling(providerId)} disabled={billingLoading}>
                    {t('hd.billing.refresh')}
                  </Button>
                </Stack>

                {billingLoading && <LinearProgress sx={{ mb: 2, borderRadius: 4 }} />}

                {/* Summary cards */}
                {billingReport && (
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 2, mb: 3 }}>
                    {[
                      { label: t('hd.billing.revenue'),      value: billingReport.total_revenue,      color: '#22C55E' },
                      { label: t('hd.billing.collected'),    value: billingReport.collected_revenue,   color: '#60A5FA' },
                      { label: t('hd.billing.pending'),      value: billingReport.pending_revenue,     color: '#F59E0B' },
                      { label: t('hd.billing.netProfit'),    value: billingReport.net_profit,          color: billingReport.net_profit >= 0 ? '#22C55E' : '#EF4444' },
                      { label: t('hd.billing.activeDepts'),  value: billingReport.active_departments,  color: '#A78BFA', isCnt: true },
                    ].map((card) => (
                      <Paper key={card.label} sx={{ p: 2, borderRadius: 2, bgcolor: '#1F2937', border: '1px solid #374151' }}>
                        <Typography variant="caption" sx={{ color: '#9CA3AF' }}>{card.label}</Typography>
                        <Typography variant="h6" sx={{ color: card.color, fontWeight: 700, mt: 0.3 }}>
                          {card.isCnt ? card.value : `₹${Number(card.value || 0).toLocaleString('en-IN')}`}
                        </Typography>
                      </Paper>
                    ))}
                  </Box>
                )}

                {/* Expiry alerts */}
                {billingData.filter((d) => d.subscription_expiry && new Date(d.subscription_expiry) <= new Date(Date.now() + 7 * 86400000)).map((d) => (
                  <Alert key={d.department_id} severity="warning" sx={{ mb: 1 }}>
                    ⚠ <strong>{d.department_name}</strong> — {d.plan_name || d.plan_tier || 'Subscription'} expires on{' '}
                    {new Date(d.subscription_expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Alert>
                ))}

                {/* Department billing table */}
                {billingData.length === 0 && !billingLoading ? (
                  <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#1F2937', borderRadius: 2, border: '1px solid #374151' }}>
                    <Typography color="#9CA3AF">{t('hd.billing.noDepts')}</Typography>
                  </Paper>
                ) : (
                  <Paper sx={{ bgcolor: '#1F2937', borderRadius: 2, border: '1px solid #374151', overflow: 'hidden' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#111827' }}>
                          {[t('hd.table.department'), t('hd.billing.colRevenueMTD'), t('hd.billing.collected'), t('hd.billing.pending'), t('hd.billing.colPlan'), t('hd.table.status'), t('hd.billing.colAction')].map((h) => (
                            <TableCell key={h} sx={{ color: '#9CA3AF', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, py: 1.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {billingData.map((d) => (
                          <TableRow key={d.department_id} sx={{ '&:hover': { bgcolor: '#111827' } }}>
                            <TableCell sx={{ color: '#F9FAFB', fontWeight: 600 }}>{d.department_name}</TableCell>
                            <TableCell sx={{ color: '#22C55E' }}>₹{Number(d.revenue || 0).toLocaleString('en-IN')}</TableCell>
                            <TableCell sx={{ color: '#60A5FA' }}>₹{Number(d.collected || 0).toLocaleString('en-IN')}</TableCell>
                            <TableCell sx={{ color: '#F59E0B' }}>₹{Number(d.pending || 0).toLocaleString('en-IN')}</TableCell>
                            <TableCell>
                              {d.plan_tier ? (
                                <Chip label={d.plan_tier} size="small"
                                  color={d.plan_tier === 'ENTERPRISE' ? 'secondary' : d.plan_tier === 'PREMIUM' ? 'primary' : d.plan_tier === 'STANDARD' ? 'info' : 'default'} />
                              ) : <Typography variant="caption" sx={{ color: '#6B7280' }}>—</Typography>}
                            </TableCell>
                            <TableCell>
                              <Chip label={d.subscription_status || 'No Plan'} size="small" variant="outlined"
                                color={d.subscription_status === 'ACTIVE' ? 'success' : d.subscription_status === 'EXPIRED' ? 'error' : 'default'} />
                            </TableCell>
                            <TableCell>
                              <Button size="small" variant="contained"
                                color={d.subscription_status === 'ACTIVE' ? 'primary' : 'success'}
                                onClick={() => openSubscribeDialog({ id: d.department_id, name: d.department_name })}
                                sx={{ fontSize: 11, py: 0.3 }}>
                                {d.subscription_status === 'ACTIVE' ? t('hd.billing.changePlan') : t('hd.billing.subscribe')}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Paper>
                )}

                {/* Subscribe dialog */}
                <Dialog open={subscribeDialog.open} onClose={() => setSubscribeDialog((p) => ({ ...p, open: false }))} maxWidth="sm" fullWidth
                  PaperProps={{ sx: { bgcolor: '#1F2937', color: '#F9FAFB' } }}>
                  <DialogTitle sx={{ color: '#F9FAFB' }}>{t('hd.billing.subscribeTitle')} — {subscribeDialog.departmentName}</DialogTitle>
                  <DialogContent>
                    <Stack spacing={2.5} sx={{ mt: 1 }}>
                      {subscribeDialog.status.message && (
                        <Alert severity={subscribeDialog.status.type === 'error' ? 'error' : 'success'}>{subscribeDialog.status.message}</Alert>
                      )}
                      {subscribeDialog.loading && subscribeDialog.plans.length === 0 ? (
                        <Typography sx={{ color: '#9CA3AF' }}>Loading plans…</Typography>
                      ) : (
                        <>
                          <TextField select label={t('hd.billing.planTier')} size="small" fullWidth
                            id="subscribe-plan-tier"
                            SelectProps={{ native: true }}
                            value={subscribeDialog.selectedTier}
                            onChange={(e) => setSubscribeDialog((p) => ({ ...p, selectedTier: e.target.value }))}
                            InputLabelProps={{ style: { color: '#9CA3AF' } }}
                            inputProps={{ name: 'plan-tier', style: { color: '#F9FAFB' } }}
                            sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#111827' } }}>
                            {subscribeDialog.plans.map((p) => (
                              <option key={p.plan_tier} value={p.plan_tier}>
                                {p.plan_name} — ₹{Number(p.monthly_fee).toLocaleString('en-IN')}/mo
                              </option>
                            ))}
                          </TextField>
                          <TextField select label={t('hd.billing.billingCycle')} size="small" fullWidth
                            id="subscribe-billing-cycle"
                            SelectProps={{ native: true }}
                            value={subscribeDialog.billingCycle}
                            onChange={(e) => setSubscribeDialog((p) => ({ ...p, billingCycle: e.target.value }))}
                            InputLabelProps={{ style: { color: '#9CA3AF' } }}
                            inputProps={{ name: 'billing-cycle', style: { color: '#F9FAFB' } }}
                            sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#111827' } }}>
                            <option value="MONTHLY">{t('hd.billing.monthly')}</option>
                            <option value="QUARTERLY">{t('hd.billing.quarterly')}</option>
                            <option value="YEARLY">{t('hd.billing.yearly')}</option>
                          </TextField>
                          {subscribeDialog.plans.length > 0 && (() => {
                            const sel = subscribeDialog.plans.find((p) => p.plan_tier === subscribeDialog.selectedTier);
                            if (!sel) return null;
                            const amt = subscribeDialog.billingCycle === 'YEARLY'
                              ? (sel.yearly_fee || sel.monthly_fee * 12) : sel.monthly_fee;
                            const gst = Math.round(amt * 0.18 * 100) / 100;
                            return (
                              <Box sx={{ bgcolor: '#111827', p: 1.5, borderRadius: 1 }}>
                                <Stack direction="row" justifyContent="space-between">
                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>{t('hd.billing.baseFee')}</Typography>
                                  <Typography variant="body2" sx={{ color: '#F9FAFB', fontWeight: 600 }}>₹{Number(amt).toLocaleString('en-IN')}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between">
                                  <Typography variant="body2" sx={{ color: '#9CA3AF' }}>{t('hd.billing.gst')}</Typography>
                                  <Typography variant="body2" sx={{ color: '#F9FAFB' }}>₹{Number(gst).toLocaleString('en-IN')}</Typography>
                                </Stack>
                                <Divider sx={{ my: 0.5, borderColor: '#374151' }} />
                                <Stack direction="row" justifyContent="space-between">
                                  <Typography variant="body2" sx={{ color: '#F9FAFB', fontWeight: 700 }}>{t('hd.billing.total')}</Typography>
                                  <Typography variant="body2" sx={{ color: '#A78BFA', fontWeight: 700 }}>₹{Number(amt + gst).toLocaleString('en-IN')}</Typography>
                                </Stack>
                                <Typography variant="caption" sx={{ color: '#6B7280', mt: 0.5, display: 'block' }}>
                                  {t('hd.billing.modules')} {(sel.modules_included || []).join(', ')}
                                </Typography>
                              </Box>
                            );
                          })()}
                        </>
                      )}
                    </Stack>
                  </DialogContent>
                  <DialogActions>
                    <Button sx={{ color: '#9CA3AF' }} onClick={() => setSubscribeDialog((p) => ({ ...p, open: false }))}>{t('hd.billing.cancel')}</Button>
                    <Button variant="contained" color="primary"
                      onClick={handleSubscribe}
                      disabled={subscribeDialog.loading || subscribeDialog.plans.length === 0}>
                      {subscribeDialog.loading ? t('hd.billing.processing') : t('hd.billing.confirm')}
                    </Button>
                  </DialogActions>
                </Dialog>
              </Box>
            )}

            {active === 'manage' && (
              <Box sx={{ flex: 1, overflowY: 'auto' }}>
                <HospitalAdmin />
              </Box>
            )}
          </>
        )}

        {/* Department SSO Login Dialog */}
        <DeptLoginDialog
          dept={loginDept}
          hospitalName={providerInfo?.name}
          open={Boolean(loginDept)}
          onClose={() => setLoginDept(null)}
          doctors={deptDoctors}
          doctorsLoading={deptDoctorsLoading}
        />
      </Box>
    </Box>
  );
};

export default HospitalDashboard;
