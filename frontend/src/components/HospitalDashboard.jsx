/**
 * HospitalDashboard.jsx  v2
 * Full-screen analytics dashboard for hospital persona.
 * Matches the MedVision-style design with sidebar, KPI cards, bar charts, task table.
 */
import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Paper, Avatar, Chip, Button, LinearProgress,
  Stack, Divider, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, InputAdornment, IconButton, CircularProgress, Tooltip,
} from '@mui/material';
import DashboardRoundedIcon     from '@mui/icons-material/DashboardRounded';
import PeopleRoundedIcon        from '@mui/icons-material/PeopleRounded';
import MonitorHeartRoundedIcon  from '@mui/icons-material/MonitorHeartRounded';
import BusinessRoundedIcon      from '@mui/icons-material/BusinessRounded';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import AssessmentRoundedIcon    from '@mui/icons-material/AssessmentRounded';
import SettingsRoundedIcon      from '@mui/icons-material/SettingsRounded';
import SearchRoundedIcon        from '@mui/icons-material/SearchRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import TrendingUpRoundedIcon    from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon  from '@mui/icons-material/TrendingDownRounded';
import StarRoundedIcon          from '@mui/icons-material/StarRounded';
import HotelRoundedIcon         from '@mui/icons-material/HotelRounded';
import LogoutRoundedIcon        from '@mui/icons-material/LogoutRounded';
import ArrowForwardRoundedIcon  from '@mui/icons-material/ArrowForwardRounded';
import LocalHospitalRoundedIcon from '@mui/icons-material/LocalHospitalRounded';
import MoreHorizRoundedIcon     from '@mui/icons-material/MoreHorizRounded';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

// ── Palette ────────────────────────────────────────────────────────────────
const TEAL       = '#0D6E7A';
const TEAL_DARK  = '#094F58';
const TEAL_LIGHT = '#E0F4F6';
const SIDEBAR_W  = 220;

const BAR_COLORS_DISEASE   = ['#CDDC39', '#EF5350', '#FF9800', '#26A69A', '#5C6BC0'];
const BAR_COLORS_PROCEDURE = ['#78909C', '#26A69A', '#00ACC1', '#FF7043', '#42A5F5', '#AB47BC'];

// ── Mini bar chart (profit card) ───────────────────────────────────────────
const MiniBarChart = ({ bars = [], height = 52 }) => {
  const max = Math.max(...bars.map((b) => b.v), 1);
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height }}>
      {bars.map((b, i) => (
        <Box
          key={i}
          sx={{
            flex: 1,
            height: `${Math.max(12, Math.round((b.v / max) * 100))}%`,
            bgcolor: b.active ? TEAL : '#B2DFDB',
            borderRadius: '3px 3px 0 0',
            minWidth: 10,
            transition: 'height 0.4s ease',
          }}
        />
      ))}
    </Box>
  );
};

// ── Full bar chart (disease / procedure) ───────────────────────────────────
const FullBarChart = ({ data = [], height = 140, colors }) => {
  const max = Math.max(...data.map((d) => d.v), 1);
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: '6px', sm: '10px' }, height, px: 1, mt: 1 }}>
      {data.map((d, i) => (
        <Box
          key={i}
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            height: '100%',
            justifyContent: 'flex-end',
            gap: '4px',
          }}
        >
          <Typography sx={{ fontSize: 9, color: 'text.secondary', fontWeight: 600 }}>{d.v}</Typography>
          <Box
            sx={{
              width: '55%',
              maxWidth: 34,
              minWidth: 12,
              height: `${Math.max(6, Math.round((d.v / max) * 78))}%`,
              bgcolor: colors ? colors[i % colors.length] : TEAL,
              borderRadius: '4px 4px 0 0',
            }}
          />
          <Typography sx={{ fontSize: 8, textAlign: 'center', lineHeight: 1.2, color: 'text.secondary', mt: '2px', wordBreak: 'break-word' }}>
            {d.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

// ── Status chip ─────────────────────────────────────────────────────────────
const StatusChip = ({ status }) => {
  const map = {
    completed:    { label: 'Completed',   bg: '#E8F5E9', color: '#2E7D32' },
    served:       { label: 'Completed',   bg: '#E8F5E9', color: '#2E7D32' },
    'on-hold':    { label: 'On Hold',     bg: '#FFF3E0', color: '#E65100' },
    pending:      { label: 'On Hold',     bg: '#FFF3E0', color: '#E65100' },
    'in-progress':{ label: 'On Progress', bg: '#E3F2FD', color: '#1565C0' },
    scheduled:    { label: 'On Progress', bg: '#E3F2FD', color: '#1565C0' },
    cancelled:    { label: 'Cancelled',   bg: '#FFEBEE', color: '#C62828' },
    'no-show':    { label: 'No-Show',     bg: '#F5F5F5', color: '#757575' },
    'to-do':      { label: 'To Do',       bg: '#F3E5F5', color: '#6A1B9A' },
  };
  const s = map[(status || '').toLowerCase()] || { label: status || '—', bg: '#F5F5F5', color: '#757575' };
  return (
    <Box
      sx={{
        display: 'inline-block',
        bgcolor: s.bg,
        color: s.color,
        borderRadius: '8px',
        px: 1.2,
        py: 0.3,
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {s.label}
    </Box>
  );
};

// ── KPI cards ─────────────────────────────────────────────────────────────

// Profit card
const ProfitCard = ({ revenue, revHistory }) => (
  <Paper elevation={0}
    sx={{ p: 2, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 180 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Box>
        <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600, mb: 0.3 }}>
          Profit Over Time
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <TrendingUpRoundedIcon sx={{ fontSize: 13, color: '#4CAF50' }} />
          <Typography sx={{ fontSize: 9, color: '#4CAF50', fontWeight: 600 }}>+12%</Typography>
          <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>vs last month</Typography>
        </Box>
      </Box>
      <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
    </Box>
    <Typography sx={{ fontSize: 22, fontWeight: 800, color: '#1A2332', my: 1, letterSpacing: -0.5 }}>
      ₹{revenue > 0 ? revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '0'}
    </Typography>
    <MiniBarChart bars={revHistory.length ? revHistory : [
      { v: 20000, active: false }, { v: 25000, active: false },
      { v: 18000, active: false }, { v: 32000, active: true },
    ]} height={52} />
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
      {['Jan', 'Feb', 'Mar', 'Apr'].map((m) => (
        <Typography key={m} sx={{ fontSize: 8, color: 'text.secondary' }}>{m}</Typography>
      ))}
    </Box>
  </Paper>
);

// Beds card
const BedsCard = ({ beds }) => (
  <Paper elevation={0}
    sx={{ p: 2, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 150 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <HotelRoundedIcon sx={{ fontSize: 16, color: TEAL }} />
        <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>Beds</Typography>
      </Box>
      <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
    </Box>
    <Stack spacing={1.2} sx={{ mt: 1.5 }}>
      {[
        { label: 'Suite',      used: beds.suite.used,      total: beds.suite.total },
        { label: 'Semi Suite', used: beds.semiSuite.used,  total: beds.semiSuite.total },
        { label: 'General',   used: beds.general.used,    total: beds.general.total },
      ].map((row) => (
        <Box key={row.label}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.2 }}>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{row.label}</Typography>
            <Typography sx={{ fontSize: 11, fontWeight: 700 }}>
              <span style={{ color: TEAL }}>{row.used}</span>
              <span style={{ color: '#9E9E9E', fontWeight: 400 }}>/{row.total}</span>
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={row.total > 0 ? Math.min(100, Math.round((row.used / row.total) * 100)) : 0}
            sx={{
              height: 5, borderRadius: 3,
              bgcolor: '#E0E0E0',
              '& .MuiLinearProgress-bar': { bgcolor: TEAL, borderRadius: 3 },
            }}
          />
        </Box>
      ))}
    </Stack>
  </Paper>
);

// Patients card
const PatientsCard = ({ patients }) => (
  <Paper elevation={0}
    sx={{ p: 2, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 165 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <PeopleRoundedIcon sx={{ fontSize: 16, color: TEAL }} />
        <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>Patients</Typography>
      </Box>
      <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
    </Box>
    <Typography sx={{ fontSize: 28, fontWeight: 800, color: '#1A2332', mt: 1, mb: 0.5, letterSpacing: -0.5 }}>
      {patients.total.toLocaleString()}
    </Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1.2 }}>
      <TrendingUpRoundedIcon sx={{ fontSize: 13, color: '#4CAF50' }} />
      <Typography sx={{ fontSize: 9, color: '#4CAF50', fontWeight: 600 }}>+12%</Typography>
      <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>vs last month</Typography>
    </Box>
    <LinearProgress
      variant="determinate"
      value={patients.total > 0 ? Math.min(100, Math.round((patients.inpatient / (patients.total || 1)) * 100)) : 0}
      sx={{
        height: 6, borderRadius: 3, mb: 1,
        bgcolor: '#E0F4F6',
        '& .MuiLinearProgress-bar': { bgcolor: TEAL, borderRadius: 3 },
      }}
    />
    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
      <Box>
        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{patients.inpatient}</Typography>
        <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>Inpatient</Typography>
      </Box>
      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
      <Box>
        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{patients.outpatient}</Typography>
        <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>Outpatient</Typography>
      </Box>
    </Box>
  </Paper>
);

// Satisfaction card
const SatisfactionCard = ({ satisfaction }) => (
  <Paper elevation={0}
    sx={{ p: 2, borderRadius: 3, border: '1px solid #E8ECF0', flex: 1, minWidth: 160 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <StarRoundedIcon sx={{ fontSize: 16, color: '#FFC107' }} />
        <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>Satisfactions</Typography>
      </Box>
      <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
    </Box>
    <Typography sx={{ fontSize: 28, fontWeight: 800, color: '#1A2332', mt: 1, mb: 1.5, letterSpacing: -0.5 }}>
      {satisfaction.rating}
    </Typography>
    <Stack spacing={1}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography sx={{ fontSize: 10, color: 'text.secondary' }}>Positive Review</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
            <TrendingUpRoundedIcon sx={{ fontSize: 11, color: '#4CAF50' }} />
            <Typography sx={{ fontSize: 8, color: '#4CAF50', fontWeight: 600 }}>+12%</Typography>
          </Box>
        </Box>
        <Box sx={{ bgcolor: '#E8F5E9', borderRadius: 2, px: 1.2, py: 0.4 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#2E7D32' }}>
            {satisfaction.positive || 0}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography sx={{ fontSize: 10, color: 'text.secondary' }}>Negative Review</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
            <TrendingDownRoundedIcon sx={{ fontSize: 11, color: '#EF5350' }} />
            <Typography sx={{ fontSize: 8, color: '#EF5350', fontWeight: 600 }}>-7%</Typography>
          </Box>
        </Box>
        <Box sx={{ bgcolor: '#FFEBEE', borderRadius: 2, px: 1.2, py: 0.4 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#C62828' }}>
            {satisfaction.negative || 0}
          </Typography>
        </Box>
      </Box>
    </Stack>
  </Paper>
);

// ── Main Component ─────────────────────────────────────────────────────────
const HospitalDashboard = ({ user }) => {
  const [activeNav, setActiveNav] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState(0);
  const [revHistory, setRevHistory] = useState([]);
  const [beds, setBeds] = useState({
    suite:     { used: 40,  total: 60  },
    semiSuite: { used: 246, total: 300 },
    general:   { used: 856, total: 900 },
  });
  const [patientStats, setPatientStats] = useState({ total: 0, inpatient: 0, outpatient: 0 });
  const [satisfaction, setSatisfaction]  = useState({ rating: 4.8, positive: 0, negative: 0 });
  const [diseaseTrends, setDiseaseTrends] = useState([]);
  const [procedures, setProcedures]       = useState([]);
  const [tasks, setTasks]                 = useState([]);
  const [searchQ, setSearchQ]             = useState('');
  const { logout } = useAuth();

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      // Find this hospital's provider record
      const pRes  = await api.get('/providers');
      const list  = pRes.data?.providers || [];
      const hp    = list.find(
        (p) => p.type === 'hospital' && p.email?.toLowerCase() === user?.email?.toLowerCase()
      );
      const hpId  = hp?.id;

      if (!hpId) { setLoading(false); return; }

      // Parallel fetch
      const [apptRes, billRes, bedsRes] = await Promise.allSettled([
        api.get('/appointments', { params: { hospitalId: hpId } }),
        api.get('/billing/transactions', { params: { userId: user?.id } }),
        api.get('/beds', { params: { hospitalProviderId: hpId } }),
      ]);

      // ── Appointments ────────────────────────────────────────────────────
      const appts = apptRes.status === 'fulfilled'
        ? (apptRes.value.data?.appointments || [])
        : [];

      const inpatient  = appts.filter((a) => ['scheduled', 'pending', 'proposed'].includes(a.status?.toLowerCase())).length;
      const outpatient = appts.filter((a) => ['served', 'completed'].includes(a.status?.toLowerCase())).length;
      setPatientStats({ total: appts.length, inpatient, outpatient });

      const completed = appts.filter((a) => ['completed', 'served'].includes(a.status?.toLowerCase())).length;
      const cancelled = appts.filter((a) => ['cancelled', 'no-show'].includes(a.status?.toLowerCase())).length;
      setSatisfaction({ rating: 4.8, positive: completed, negative: cancelled });

      // Disease trends — group by appointment type
      const typeCount = {};
      appts.forEach((a) => {
        const t = (a.type || 'General').trim();
        typeCount[t] = (typeCount[t] || 0) + 1;
      });
      const topTypes = Object.entries(typeCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([label, v], i) => ({ label: label.length > 11 ? label.slice(0, 11) + '…' : label, v }));
      setDiseaseTrends(topTypes.length ? topTypes : [
        { label: 'Other',        v: 78   },
        { label: 'Covid-19',     v: 480  },
        { label: 'Tuberculosis', v: 1440 },
        { label: 'Malaria',      v: 1680 },
        { label: 'Checkup',      v: 1200 },
      ]);

      // Procedures — group by first word of reason
      const procCount = {};
      appts.forEach((a) => {
        const r = ((a.reason || a.type || 'Consultation').split(' ')[0]).slice(0, 12);
        procCount[r] = (procCount[r] || 0) + 1;
      });
      const topProc = Object.entries(procCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([label, v]) => ({ label, v }));
      setProcedures(topProc.length ? topProc : [
        { label: 'Other',       v: 78   },
        { label: 'Surgery',     v: 92   },
        { label: 'Endoscopy',   v: 230  },
        { label: 'Diagnostic',  v: 1380 },
        { label: 'Lab Tests',   v: 9200 },
        { label: 'Examination', v: 4568 },
      ]);

      // ── Revenue ─────────────────────────────────────────────────────────
      const txns    = billRes.status === 'fulfilled' ? (billRes.value.data?.transactions || []) : [];
      const totalRev = txns.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
      setRevenue(totalRev);

      // Revenue history: last 4 months
      const monthTotals = {};
      txns.forEach((t) => {
        const m = new Date(t.created_at || t.date || Date.now())
          .toLocaleDateString('en-US', { month: 'short' });
        monthTotals[m] = (monthTotals[m] || 0) + (parseFloat(t.amount) || 0);
      });
      const now   = new Date();
      const last4 = [3, 2, 1, 0].map((offset) => {
        const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const m = d.toLocaleDateString('en-US', { month: 'short' });
        return { v: monthTotals[m] || 0, active: offset === 0 };
      });
      setRevHistory(last4);

      // ── Beds ─────────────────────────────────────────────────────────────
      if (bedsRes.status === 'fulfilled') {
        const bedData = bedsRes.value?.data?.beds || [];
        if (bedData.length > 0) {
          const calc = (type) => ({
            used:  bedData.filter((b) => b.type === type && (b.is_occupied || b.status === 'occupied')).length,
            total: bedData.filter((b) => b.type === type).length || (type === 'suite' ? 60 : type === 'semi-suite' ? 300 : 900),
          });
          setBeds({
            suite:     calc('suite'),
            semiSuite: calc('semi-suite'),
            general:   calc('general'),
          });
        }
      }

      // ── Today's tasks (today's appointments) ────────────────────────────
      const todayStr = new Date().toISOString().split('T')[0];
      const todayAppts = appts
        .filter((a) => a.appointment_date?.startsWith(todayStr))
        .slice(0, 8);

      setTasks(
        todayAppts.length
          ? todayAppts.map((a, i) => ({
              no:         i + 1,
              task:       `${a.type || 'Consultation'} — ${a.reason ? a.reason.slice(0, 40) : 'appointment'}`,
              status:     a.status || 'scheduled',
              dueDate:    a.appointment_date
                ? format(new Date(a.appointment_date), 'yyyy-MM-dd HH:mm')
                : todayStr,
              notes:      a.notes ? a.notes.slice(0, 35) : '-',
              assignedTo: a.provider_name || 'Assigned Doctor',
            }))
          : [
              { no: 1, task: 'Check patient vitals and update records',           status: 'completed',   dueDate: todayStr, notes: '-',                           assignedTo: 'Dr. Alex'           },
              { no: 2, task: 'Administer medications to patients as prescribed',  status: 'completed',   dueDate: todayStr, notes: '-',                           assignedTo: 'Nurse Emily'        },
              { no: 3, task: 'Process patient insurance claims and billing',      status: 'on-hold',     dueDate: todayStr, notes: 'Awaiting Insurance Approval',  assignedTo: 'Nurse Ben'          },
              { no: 4, task: 'Order supplies and maintain inventory',             status: 'in-progress', dueDate: todayStr, notes: '-',                           assignedTo: 'Technician Chris'   },
              { no: 5, task: 'Clean and disinfect patient rooms and equipment',   status: 'completed',   dueDate: todayStr, notes: '-',                           assignedTo: 'Janitor David'      },
              { no: 6, task: 'Conduct patient education and discharge instructions', status: 'to-do',    dueDate: todayStr, notes: 'Prepare discharge paperwork', assignedTo: 'Receptionist Sarah' },
            ]
      );
    } catch (e) {
      console.error('[HospitalDashboard] loadAll error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Nav items ───────────────────────────────────────────────────────────
  const NAV = [
    { key: 'overview',  label: 'Overview',              icon: <DashboardRoundedIcon   sx={{ fontSize: 18 }} /> },
    { key: 'patients',  label: 'Patients',              icon: <PeopleRoundedIcon      sx={{ fontSize: 18 }} /> },
    { key: 'clinical',  label: 'Clinical Performance',  icon: <MonitorHeartRoundedIcon sx={{ fontSize: 18 }} /> },
    { key: 'operations',label: 'Operations',            icon: <BusinessRoundedIcon    sx={{ fontSize: 18 }} /> },
    { key: 'finance',   label: 'Finance',               icon: <AccountBalanceRoundedIcon sx={{ fontSize: 18 }} /> },
    { key: 'report',    label: 'Report',                icon: <AssessmentRoundedIcon  sx={{ fontSize: 18 }} /> },
    { key: 'settings',  label: 'Setting',               icon: <SettingsRoundedIcon    sx={{ fontSize: 18 }} /> },
  ];

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress sx={{ color: TEAL }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        bgcolor: '#F0F4F8',
        minHeight: 'calc(100vh - 64px)',
        mx: { xs: -1, md: -3 },
        mt: -3,
        mb: -3,
      }}
    >
      {/* ── LEFT SIDEBAR ──────────────────────────────────────────────── */}
      <Box
        sx={{
          width: SIDEBAR_W,
          flexShrink: 0,
          bgcolor: '#fff',
          borderRight: '1px solid #E8ECF0',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          py: 1.5,
          px: 1.5,
        }}
      >
        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 0.5, mb: 2.5 }}>
          <Box
            sx={{
              bgcolor: TEAL,
              borderRadius: '10px',
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LocalHospitalRoundedIcon sx={{ color: '#fff', fontSize: 18 }} />
          </Box>
          <Typography sx={{ fontWeight: 800, fontSize: 15, color: '#1A2332', letterSpacing: -0.3 }}>
            GeoMedico
          </Typography>
        </Box>

        {/* Nav items */}
        <Stack spacing={0.3} sx={{ flex: 1 }}>
          {NAV.map((n) => {
            const active = activeNav === n.key;
            return (
              <Box
                key={n.key}
                onClick={() => setActiveNav(n.key)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.2,
                  px: 1.2,
                  py: 0.85,
                  borderRadius: 2,
                  cursor: 'pointer',
                  bgcolor: active ? TEAL_LIGHT : 'transparent',
                  color: active ? TEAL : '#6B7280',
                  fontWeight: active ? 700 : 500,
                  transition: 'all 0.15s',
                  '&:hover': { bgcolor: active ? TEAL_LIGHT : '#F5F5F5' },
                }}
              >
                <Box sx={{ color: active ? TEAL : '#9CA3AF' }}>{n.icon}</Box>
                <Typography sx={{ fontSize: 12.5, fontWeight: 'inherit', color: 'inherit' }}>
                  {n.label}
                </Typography>
              </Box>
            );
          })}
        </Stack>

        {/* Promo banner */}
        <Box
          sx={{
            borderRadius: 3,
            bgcolor: TEAL,
            p: 1.5,
            mb: 1.5,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -12,
              right: -8,
              width: 64,
              height: 80,
              bgcolor: 'rgba(255,255,255,0.15)',
              borderRadius: '50%',
            }}
          />
          <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff', lineHeight: 1.4, mb: 1, position: 'relative', zIndex: 1 }}>
            Elevate your clinic's efficiency and patient care
          </Typography>
          <Button
            size="small"
            sx={{
              bgcolor: '#fff',
              color: TEAL,
              fontSize: 10,
              fontWeight: 700,
              borderRadius: 1.5,
              px: 1.2,
              py: 0.4,
              textTransform: 'none',
              minWidth: 0,
              position: 'relative',
              zIndex: 1,
              '&:hover': { bgcolor: TEAL_LIGHT },
            }}
          >
            Upgrade Pro Version
          </Button>
        </Box>

        {/* Logout */}
        <Box
          onClick={logout}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 1.2,
            py: 0.85,
            borderRadius: 2,
            cursor: 'pointer',
            color: '#9CA3AF',
            '&:hover': { bgcolor: '#FFF5F5', color: '#EF5350' },
            transition: 'all 0.15s',
          }}
        >
          <LogoutRoundedIcon sx={{ fontSize: 18 }} />
          <Typography sx={{ fontSize: 12.5 }}>Logout</Typography>
        </Box>
      </Box>

      {/* ── MAIN CONTENT ────────────────────────────────────────────────── */}
      <Box sx={{ flex: 1, overflow: 'auto', p: { xs: 2, md: 2.5 } }}>

        {/* ── Top bar ─────────────────────────────────────────────────── */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            mb: 2.5,
          }}
        >
          <TextField
            id="hospital-dept-search"
            name="hospital-dept-search"
            size="small"
            placeholder="Search…"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon sx={{ fontSize: 18, color: '#9CA3AF' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              flex: 1,
              maxWidth: 340,
              '& .MuiOutlinedInput-root': {
                bgcolor: '#fff',
                borderRadius: 3,
                fontSize: 13,
                '& fieldset': { borderColor: '#E8ECF0' },
                '&:hover fieldset': { borderColor: TEAL },
                '&.Mui-focused fieldset': { borderColor: TEAL },
              },
            }}
          />
          <Box sx={{ flex: 1 }} />
          <Tooltip title="Notifications">
            <IconButton
              size="small"
              sx={{
                bgcolor: '#fff',
                border: '1px solid #E8ECF0',
                borderRadius: 2,
                '&:hover': { bgcolor: TEAL_LIGHT },
              }}
            >
              <NotificationsNoneRoundedIcon sx={{ fontSize: 18, color: '#6B7280' }} />
            </IconButton>
          </Tooltip>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: '#fff',
              border: '1px solid #E8ECF0',
              borderRadius: 3,
              px: 1.2,
              py: 0.6,
            }}
          >
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#1A2332' }}>
              Hi, {user?.firstName || user?.name?.split(' ')[0] || 'Admin'}!
            </Typography>
            <Avatar
              sx={{ width: 26, height: 26, bgcolor: TEAL, fontSize: 11, fontWeight: 700 }}
              src={user?.avatarUrl || undefined}
            >
              {(user?.firstName?.[0] || user?.name?.[0] || 'A').toUpperCase()}
            </Avatar>
          </Box>
        </Box>

        {/* ── KPI Cards ────────────────────────────────────────────────── */}
        <Box
          sx={{
            display: 'flex',
            gap: 1.5,
            mb: 2,
            flexWrap: { xs: 'wrap', lg: 'nowrap' },
          }}
        >
          <ProfitCard     revenue={revenue}          revHistory={revHistory}   />
          <BedsCard       beds={beds}                                           />
          <PatientsCard   patients={patientStats}                               />
          <SatisfactionCard satisfaction={satisfaction}                        />
        </Box>

        {/* ── Charts row ───────────────────────────────────────────────── */}
        <Box
          sx={{
            display: 'flex',
            gap: 1.5,
            mb: 2,
            flexWrap: { xs: 'wrap', md: 'nowrap' },
          }}
        >
          {/* Disease Trends */}
          <Paper
            elevation={0}
            sx={{ flex: 1, minWidth: 240, p: 2, borderRadius: 3, border: '1px solid #E8ECF0' }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#1A2332' }}>
                  Disease Trends
                </Typography>
                <Typography sx={{ fontSize: 10, color: '#4CAF50', fontWeight: 600 }}>
                  {patientStats.total.toLocaleString()} cases
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                  <TrendingUpRoundedIcon sx={{ fontSize: 11, color: '#4CAF50' }} />
                  <Typography sx={{ fontSize: 9, color: '#4CAF50', fontWeight: 600 }}>+12%</Typography>
                  <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>vs last month</Typography>
                </Box>
              </Box>
              <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
            </Box>
            <FullBarChart data={diseaseTrends} height={150} colors={BAR_COLORS_DISEASE} />
          </Paper>

          {/* Medical Procedures */}
          <Paper
            elevation={0}
            sx={{ flex: 1, minWidth: 280, p: 2, borderRadius: 3, border: '1px solid #E8ECF0' }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#1A2332' }}>
                  Number of Medical Procedures
                </Typography>
                <Typography sx={{ fontSize: 10, color: '#4CAF50', fontWeight: 600 }}>
                  {procedures.reduce((s, p) => s + p.v, 0).toLocaleString()} cases
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                  <TrendingUpRoundedIcon sx={{ fontSize: 11, color: '#4CAF50' }} />
                  <Typography sx={{ fontSize: 9, color: '#4CAF50', fontWeight: 600 }}>+12%</Typography>
                  <Typography sx={{ fontSize: 9, color: 'text.secondary' }}>vs last month</Typography>
                </Box>
              </Box>
              <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
            </Box>
            <FullBarChart data={procedures} height={150} colors={BAR_COLORS_PROCEDURE} />
          </Paper>
        </Box>

        {/* ── Daily Tasks ──────────────────────────────────────────────── */}
        <Paper
          elevation={0}
          sx={{ borderRadius: 3, border: '1px solid #E8ECF0', overflow: 'hidden' }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              px: 2,
              py: 1.5,
              borderBottom: '1px solid #F0F4F8',
            }}
          >
            <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#1A2332' }}>
              Daily Task
            </Typography>
            <ArrowForwardRoundedIcon sx={{ fontSize: 16, color: 'text.secondary', cursor: 'pointer' }} />
          </Box>
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: '#FAFBFC' }}>
                  {['No', 'Task', 'Status', 'Due Date', 'Notes', 'Assigned To'].map((h) => (
                    <TableCell
                      key={h}
                      sx={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#6B7280',
                        py: 1,
                        borderBottom: '1px solid #F0F4F8',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {tasks.map((row) => (
                  <TableRow
                    key={row.no}
                    sx={{
                      '&:hover': { bgcolor: '#FAFBFC' },
                      '&:last-child td': { border: 0 },
                    }}
                  >
                    <TableCell sx={{ fontSize: 12, color: '#6B7280', py: 1.2, width: 36 }}>
                      {row.no}
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, py: 1.2, maxWidth: 220 }}>
                      <Typography sx={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
                        {row.task}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ py: 1.2, whiteSpace: 'nowrap' }}>
                      <StatusChip status={row.status} />
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, color: '#6B7280', py: 1.2, whiteSpace: 'nowrap' }}>
                      {row.dueDate}
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, color: '#6B7280', py: 1.2, maxWidth: 200 }}>
                      <Typography sx={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                        {row.notes}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, fontWeight: 600, py: 1.2, whiteSpace: 'nowrap' }}>
                      {row.assignedTo}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default HospitalDashboard;
