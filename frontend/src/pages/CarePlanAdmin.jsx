import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Typography, Paper, Button, Grid, Chip, Stack,
  Table, TableHead, TableRow, TableCell, TableBody, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  CircularProgress, Alert, Select, FormControl, InputLabel, Tooltip,
  Card, CardContent, Divider, Checkbox,
} from '@mui/material';
import AddIcon            from '@mui/icons-material/Add';
import EditIcon           from '@mui/icons-material/Edit';
import DeleteIcon         from '@mui/icons-material/Delete';
import PublishIcon        from '@mui/icons-material/Publish';
import UnpublishedIcon    from '@mui/icons-material/Unpublished';
import CheckCircleIcon    from '@mui/icons-material/CheckCircle';
import CancelIcon         from '@mui/icons-material/Cancel';
import GroupIcon          from '@mui/icons-material/Group';
import VisibilityIcon     from '@mui/icons-material/Visibility';
import DashboardIcon      from '@mui/icons-material/Dashboard';
import EventNoteIcon      from '@mui/icons-material/EventNote';
import PeopleAltIcon      from '@mui/icons-material/PeopleAlt';
import FolderIcon         from '@mui/icons-material/Folder';
import PaymentIcon        from '@mui/icons-material/Payment';
import AssignmentIcon     from '@mui/icons-material/Assignment';
import { useNavigate }    from 'react-router-dom';
import { useAuth }        from '../context/AuthContext';
import api                from '../utils/api';

const TEAL = '#00796B';
const NAVY = '#1A2332';

const CARE_TYPES = [
  'diabetes','cardio','mental_health','maternal','oncology',
  'respiratory','ortho','paediatric','general',
];

const CARE_TYPE_LABELS = {
  diabetes: 'Diabetes', cardio: 'Cardiology', mental_health: 'Mental Health',
  maternal: 'Maternal Care', oncology: 'Oncology', respiratory: 'Respiratory',
  ortho: 'Orthopaedics', paediatric: 'Paediatrics', general: 'General',
};

const DURATION_OPTS   = ['ongoing','3_months','6_months','1_year'];
const DURATION_LABELS = { ongoing:'Ongoing', '3_months':'3 Months', '6_months':'6 Months', '1_year':'1 Year' };

const TIER_COLORS = {
  silver: { bg: '#e8e8e8', text: '#444', border: '#bbb' },
  gold:   { bg: '#fef3c7', text: '#92400e', border: '#fbbf24' },
};

const STATUS_COLORS = {
  pending:   { bg: '#fef3c7', text: '#92400e' },
  approved:  { bg: '#d1fae5', text: '#065f46' },
  rejected:  { bg: '#fee2e2', text: '#991b1b' },
  active:    { bg: '#dbeafe', text: '#1e40af' },
  cancelled: { bg: '#f3f4f6', text: '#6b7280' },
};

const PROVIDER_TYPES = ['doctor','lab','pharma','ambulance','therapist'];

const PROVIDER_COLORS = {
  doctor:    '#1976d2',
  lab:       '#059669',
  pharma:    '#f59e0b',
  ambulance: '#7c3aed',
  therapist: '#ec4899',
};

const EMPTY_PLAN = {
  name: '', tier: 'silver', care_type: 'general',
  hospital_name: '', description: '', price_setup: '', price_monthly: '',
  duration: 'ongoing', country: '', state: '', city: '',
};
const EMPTY_PROVIDER_FORM = {
  provider_ref_id: '', provider_name: '', provider_type: 'doctor',
  role: 'member', price: '',
};

const NAV_ITEMS = [
  { key: 'overview',     label: 'Overview',    icon: <DashboardIcon fontSize="small" /> },
  { key: 'appointments', label: 'Appointments',icon: <EventNoteIcon fontSize="small" /> },
  { key: 'providers',    label: 'Providers',   icon: <PeopleAltIcon fontSize="small" /> },
  { key: 'records',      label: 'Records',     icon: <FolderIcon fontSize="small" /> },
  { key: 'billing',      label: 'Billing',     icon: <PaymentIcon fontSize="small" /> },
  { key: 'plans',        label: 'Plans',       icon: <AssignmentIcon fontSize="small" /> },
];

/* â”€â”€ Inline SVG donut chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function DonutChart({ segments, size = 160, thickness = 28 }) {
  const r = (size - thickness) / 2;
  const cx = size / 2, cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = segments.reduce((s, g) => s + Number(g.value), 0) || 1;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {segments.map((seg, i) => {
        const frac = Number(seg.value) / total;
        const dash = frac * circumference;
        const gap  = circumference - dash;
        const el = (
          <circle key={i} cx={cx} cy={cy} r={r}
            fill="none" stroke={seg.color} strokeWidth={thickness}
            strokeDasharray={`${dash} ${gap}`}
            transform={`rotate(${-90 + 360 * offset / total} ${cx} ${cy})`}
          />
        );
        offset += Number(seg.value);
        return el;
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={22} fontWeight={700} fill={NAVY}>{total}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize={11} fill="#6b7280">Providers</text>
    </svg>
  );
}

/* â”€â”€ Inline SVG trend / area chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function TrendChart({ trends, width = 520, height = 180 }) {
  const padL = 32, padR = 16, padT = 12, padB = 36;
  const W = width - padL - padR;
  const H = height - padT - padB;

  const pts = useMemo(() => (trends || []).map((t) => ({ date: t.date, v: Number(t.count) })), [trends]);

  if (pts.length === 0) {
    return (
      <Box sx={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="caption" color="text.secondary">No data in last 30 days</Typography>
      </Box>
    );
  }

  const maxV  = Math.max(...pts.map((p) => p.v), 1);
  const xStep = pts.length > 1 ? W / (pts.length - 1) : W;
  const toX   = (i) => padL + (pts.length > 1 ? i * xStep : W / 2);
  const toY   = (v) => padT + H - (v / maxV) * H;

  const polyline = pts.map((p, i) => `${toX(i)},${toY(p.v)}`).join(' ');
  const area     = `${toX(0)},${padT + H} ${polyline} ${toX(pts.length - 1)},${padT + H}`;
  const yTicks   = [0, Math.round(maxV / 2), maxV];
  const labelStep = Math.max(1, Math.floor(pts.length / 6));

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={padL} y1={toY(t)} x2={padL + W} y2={toY(t)} stroke="#e5e7eb" strokeWidth={1} />
          <text x={padL - 6} y={toY(t) + 4} textAnchor="end" fontSize={10} fill="#9ca3af">{t}</text>
        </g>
      ))}
      <polygon points={area} fill="#e91e6320" />
      <polyline points={polyline} fill="none" stroke="#e91e63" strokeWidth={2} />
      {pts.map((p, i) => <circle key={i} cx={toX(i)} cy={toY(p.v)} r={3} fill="#e91e63" />)}
      {pts.filter((_, i) => i % labelStep === 0 || i === pts.length - 1).map((p, i) => {
        const idx = pts.indexOf(p);
        const label = new Date(p.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        return <text key={i} x={toX(idx)} y={padT + H + 18} textAnchor="middle" fontSize={10} fill="#9ca3af">{label}</text>;
      })}
    </svg>
  );
}

/* â”€â”€ Stat card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function StatCard({ abbr, label, value, color }) {
  return (
    <Card elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, height: '100%' }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, '&:last-child': { pb: 2 } }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: color + '20',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Typography sx={{ fontSize: 11, fontWeight: 800, color, letterSpacing: 0 }}>{abbr}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
          <Typography variant="h5" fontWeight={700}>{value ?? 'â€”'}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   MAIN COMPONENT
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function fmtField(val) {
  if (val == null) return '\u2014';
  if (typeof val === 'string') return val || '\u2014';
  if (Array.isArray(val)) {
    const parts = val.map(item =>
      typeof item === 'object' ? [item.name, item.dosage, item.duration, item.frequency].filter(Boolean).join(', ') : String(item)
    );
    return parts.join(' | ') || '\u2014';
  }
  if (typeof val === 'object') {
    return [val.name, val.dosage, val.duration, val.frequency].filter(Boolean).join(', ') || JSON.stringify(val);
  }
  return String(val);
}

export default function CarePlanAdmin() {
  const { user } = useAuth();
  const navigate  = useNavigate();

  const [activeNav, setActiveNav]   = useState('overview');
  const [tab, setTab]               = useState(0);
  const [distView, setDistView]     = useState('providers');

  const [plans, setPlans]           = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [summary, setSummary]       = useState(null);
  const [providers, setProviders]   = useState([]);  // all providers — for Add Provider dialog
  const [adminAppts, setAdminAppts] = useState([]);
  const [adminRecords, setAdminRecords] = useState([]);
  const [adminProvList, setAdminProvList] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [selectedDoctors, setSelectedDoctors] = useState(new Set());
  const [selectedLabs,    setSelectedLabs]    = useState(new Set());

  // geo dropdowns for Create/Edit plan dialog
  const [dlgCountryList,  setDlgCountryList]  = useState([]);
  const [dlgStateList,    setDlgStateList]    = useState([]);
  const [dlgCityList,     setDlgCityList]     = useState([]);
  const [dlgGeoLoading,   setDlgGeoLoading]   = useState(false);

  const [planDlg,  setPlanDlg]      = useState({ open: false, data: { ...EMPTY_PLAN }, editing: false });
  const [provView, setProvView]     = useState({ open: false, plan: null });
  const [provDlg,  setProvDlg]      = useState({ open: false, data: { ...EMPTY_PROVIDER_FORM } });
  const [provLoading, setProvLoading] = useState(false);
  // load all countries once on mount
  useEffect(() => {
    fetch('https://countriesnow.space/api/v0.1/countries/positions')
      .then(r => r.json())
      .then(d => { if (d.data) setDlgCountryList(d.data.map(c => c.name).sort()); })
      .catch(() => {});
  }, []);

  // reload states when dialog country changes
  useEffect(() => {
    setDlgStateList([]); setDlgCityList([]);
    const country = planDlg.data.country;
    if (!country) return;
    setDlgGeoLoading(true);
    fetch('https://countriesnow.space/api/v0.1/countries/states', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country }),
    })
      .then(r => r.json())
      .then(d => { if (d.data?.states) setDlgStateList(d.data.states.map(s => s.name).sort()); })
      .catch(() => {})
      .finally(() => setDlgGeoLoading(false));
  }, [planDlg.data.country]);

  // reload cities when dialog state changes
  useEffect(() => {
    setDlgCityList([]);
    const country = planDlg.data.country;
    const state   = planDlg.data.state;
    if (!country || !state) return;
    setDlgGeoLoading(true);
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country, state }),
    })
      .then(r => r.json())
      .then(d => { if (d.data) setDlgCityList([...d.data].sort()); })
      .catch(() => {})
      .finally(() => setDlgGeoLoading(false));
  }, [planDlg.data.country, planDlg.data.state]);

  /* â”€â”€ data loading â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, e, s, prov, appts, recs, provList] = await Promise.all([
        api.get('/care-plans/admin/all'),
        api.get('/care-plans/admin/enrollments'),
        api.get('/care-plans/admin/summary'),
        api.get('/providers'),
        api.get('/care-plans/admin/appointments'),
        api.get('/care-plans/admin/records'),
        api.get('/care-plans/admin/providers-list'),
      ]);
      setPlans(p.data);
      setEnrollments(e.data);
      setSummary(s.data);
      setProviders(Array.isArray(prov.data) ? prov.data : (prov.data?.providers || []));
      setAdminAppts(appts.data);
      setAdminRecords(recs.data);
      setAdminProvList(provList.data);
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  /* â”€â”€ plan CRUD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const savePlan = async () => {
    const { id, ...body } = planDlg.data;
    try {
      if (id) {
        await api.put(`/care-plans/${id}`, body);
      } else {
        const { data: newPlan } = await api.post('/care-plans', body);
        const toAdd = [
          ...[...selectedDoctors].map(pid => {
            const p = providers.find(x => x.id === pid);
            return p ? { provider_ref_id: p.id, provider_name: p.name, provider_type: 'doctor', role: 'member', price: p.consultation_fee || 0 } : null;
          }),
          ...[...selectedLabs].map(pid => {
            const p = providers.find(x => x.id === pid);
            return p ? { provider_ref_id: p.id, provider_name: p.name, provider_type: 'lab', role: 'member', price: p.consultation_fee || 0 } : null;
          }),
        ].filter(Boolean);
        await Promise.allSettled(toAdd.map(prov => api.post(`/care-plans/${newPlan.id}/providers`, prov)));
        setSelectedDoctors(new Set());
        setSelectedLabs(new Set());
      }
      setPlanDlg({ open: false, data: { ...EMPTY_PLAN }, editing: false });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Save failed'); }
  };

  const togglePublish = async (plan) => {
    try { await api.put(`/care-plans/${plan.id}/publish`); load(); }
    catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  const deletePlan = async (id) => {
    if (!window.confirm('Delete this care plan and all its enrollments?')) return;
    try { await api.delete(`/care-plans/${id}`); load(); }
    catch (e) { setError(e?.response?.data?.error || 'Delete failed'); }
  };

  /* â”€â”€ provider management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const openProviders = async (plan) => {
    setProvLoading(true);
    try {
      const res = await api.get(`/care-plans/${plan.id}`);
      setProvView({ open: true, plan: res.data });
    } catch (e) { setError(e?.response?.data?.error || 'Failed to load plan'); }
    finally { setProvLoading(false); }
  };

  const refreshProviders = async (planId) => {
    const res = await api.get(`/care-plans/${planId}`);
    setProvView({ open: true, plan: res.data });
  };

  const addProvider = async () => {
    try {
      await api.post(`/care-plans/${provView.plan.id}/providers`, provDlg.data);
      setProvDlg({ open: false, data: { ...EMPTY_PROVIDER_FORM } });
      await refreshProviders(provView.plan.id);
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed to add provider'); }
  };

  const removeProvider = async (planId, providerRefId) => {
    try {
      await api.delete(`/care-plans/${planId}/providers/${providerRefId}`);
      await refreshProviders(planId);
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  const setEnrollmentStatus = async (id, status) => {
    try { await api.put(`/care-plans/enrollments/${id}`, { status }); load(); }
    catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  const filteredProviders = providers.filter((p) => {
    const t = (p.type || p.provider_type || '').toLowerCase();
    return t === provDlg.data.provider_type;
  });

  const doctorsForCreate = useMemo(() => {
    const seen = new Set();
    return providers.filter(p => {
      const t = (p.type || '').toLowerCase();
      if (t !== 'doctor') return false;
      if (seen.has(p.id)) return false;
      seen.add(p.id); return true;
    });
  }, [providers]);

  const labsForCreate = useMemo(() => {
    const seen = new Set();
    return providers.filter(p => {
      const t = (p.type || '').toLowerCase();
      if (t !== 'lab') return false;
      if (seen.has(p.id)) return false;
      seen.add(p.id); return true;
    });
  }, [providers]);

  const hospitalOptions = useMemo(() => {
    const seen = new Set();
    return plans.map(p => p.hospital_name).filter(n => n && !seen.has(n) && seen.add(n));
  }, [plans]);

  /* â”€â”€ Donut chart data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const providerTypeRows = summary?.providerTypes || [];
  const providerTotal    = providerTypeRows.reduce((s, r) => s + Number(r.count), 0) || 1;
  const donutSegments    = providerTypeRows.map((r) => ({
    label: r.type.charAt(0).toUpperCase() + r.type.slice(1),
    value: Number(r.count),
    color: PROVIDER_COLORS[r.type] || '#6b7280',
  }));

  const planTypeRows = summary?.plansByType || [];
  const planDonut    = planTypeRows.map((r, idx) => ({
    label: r.care_type.replace(/_/g, ' '),
    value: Number(r.count),
    color: Object.values(PROVIDER_COLORS)[idx % 5],
  }));

  const activeDonut = distView === 'providers' ? donutSegments : planDonut;
  const activeTotal = (distView === 'providers' ? providerTypeRows : planTypeRows)
    .reduce((s, r) => s + Number(r.count), 0) || 1;

  if (loading && !plans.length) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 10 }}>
        <CircularProgress sx={{ color: TEAL }} />
      </Box>
    );
  }

  /* â”€â”€â”€ Layout: dark sidebar + main content â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  return (
    <Box sx={{ display: 'flex', minHeight: 'calc(100vh - 80px)', bgcolor: '#f8fafc' }}>

      {/* â”€â”€ Sidebar â”€â”€ */}
      <Box sx={{
        width: 220, flexShrink: 0, bgcolor: NAVY, color: '#fff',
        display: 'flex', flexDirection: 'column', py: 3, px: 1.5, minHeight: '100%',
      }}>
        <Typography variant="subtitle2" sx={{ color: '#94a3b8', px: 1.5, mb: 2, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' }}>
          Admin Panel
        </Typography>

        {NAV_ITEMS.map((item) => (
          <Box key={item.key} onClick={() => setActiveNav(item.key)}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.5,
              px: 1.5, py: 1.2, borderRadius: 2, mb: 0.5, cursor: 'pointer', userSelect: 'none',
              bgcolor: activeNav === item.key ? TEAL : 'transparent',
              color:   activeNav === item.key ? '#fff' : '#94a3b8',
              '&:hover': { bgcolor: activeNav === item.key ? TEAL : 'rgba(255,255,255,0.07)', color: '#fff' },
              transition: 'background 0.15s, color 0.15s',
            }}>
            {item.icon}
            <Typography variant="body2" fontWeight={activeNav === item.key ? 700 : 400}>{item.label}</Typography>
          </Box>
        ))}

        <Box sx={{ flexGrow: 1 }} />
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', my: 2 }} />
        <Typography variant="caption" sx={{ color: '#64748b', px: 1.5 }}>Logged in as</Typography>
        <Typography variant="body2" sx={{ color: '#e2e8f0', px: 1.5, fontWeight: 600 }}>Super Admin</Typography>
      </Box>

      {/* â”€â”€ Main content â”€â”€ */}
      <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, overflowX: 'hidden' }}>
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• OVERVIEW â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {activeNav === 'overview' && (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </Typography>

            {/* Provider type stat cards */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              {[
                { abbr: 'PA', label: 'PATIENTS',   value: summary?.patients?.total,                                   color: '#6366f1' },
                { abbr: 'DO', label: 'DOCTORS',    value: providerTypeRows.find((r) => r.type === 'doctor')?.count,    color: '#10b981' },
                { abbr: 'LA', label: 'LABS',       value: providerTypeRows.find((r) => r.type === 'lab')?.count,       color: '#06b6d4' },
                { abbr: 'PH', label: 'PHARMAS',    value: providerTypeRows.find((r) => r.type === 'pharma')?.count,    color: '#f59e0b' },
                { abbr: 'AM', label: 'AMBULANCES', value: providerTypeRows.find((r) => r.type === 'ambulance')?.count, color: '#8b5cf6' },
                { abbr: 'TH', label: 'THERAPISTS', value: providerTypeRows.find((r) => r.type === 'therapist')?.count, color: '#ec4899' },
              ].map((s) => (
                <Grid item xs={6} sm={4} md={2} key={s.label}>
                  <StatCard {...s} />
                </Grid>
              ))}
            </Grid>

            {/* Charts row */}
            <Grid container spacing={2}>

              {/* Enrollment Trend */}
              <Grid item xs={12} md={7}>
                <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700} color={NAVY}>Enrollment Trend</Typography>
                      <Typography variant="caption" color="text.secondary">Past 30 days</Typography>
                    </Box>
                    <Stack direction="row" spacing={3}>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="h5" fontWeight={800} color="#e91e63" lineHeight={1}>{summary?.enrollments?.total ?? 0}</Typography>
                        <Typography variant="caption" color="text.secondary">Total All-Time</Typography>
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="h5" fontWeight={800} color="#059669" lineHeight={1}>{summary?.enrollments?.approved ?? 0}</Typography>
                        <Typography variant="caption" color="text.secondary">Approved</Typography>
                      </Box>
                    </Stack>
                  </Box>
                  <TrendChart trends={summary?.trends || []} />
                </Paper>
              </Grid>

              {/* User Distribution */}
              <Grid item xs={12} md={5}>
                <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle1" fontWeight={700} color={NAVY}>User Distribution</Typography>
                    <Box sx={{ display: 'flex', border: '1px solid #e5e7eb', borderRadius: 1, overflow: 'hidden' }}>
                      {['providers', 'plans'].map((v) => (
                        <Box key={v} onClick={() => setDistView(v)}
                          sx={{
                            px: 1.5, py: 0.5, cursor: 'pointer', fontSize: 12, fontWeight: 600,
                            bgcolor: distView === v ? TEAL : '#fff',
                            color:   distView === v ? '#fff' : NAVY,
                            transition: 'all 0.15s',
                          }}>
                          {v.charAt(0).toUpperCase() + v.slice(1)}
                        </Box>
                      ))}
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                    <Box sx={{ flexShrink: 0 }}>
                      <DonutChart segments={activeDonut} size={150} thickness={26} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 120 }}>
                      {activeDonut.map((seg) => (
                        <Box key={seg.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: seg.color, flexShrink: 0 }} />
                            <Typography variant="body2">{seg.label}</Typography>
                          </Box>
                          <Typography variant="body2" fontWeight={600}>
                            {Math.round(seg.value / activeTotal * 100)}%
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>

                  {/* Approval summary */}
                  <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                    {[
                      { label: 'APPROVED', value: summary?.enrollments?.approved ?? 0, color: '#059669', bg: '#d1fae5' },
                      { label: 'PENDING',  value: summary?.enrollments?.pending  ?? 0, color: '#d97706', bg: '#fef3c7' },
                      { label: 'REJECTED', value: enrollments.filter((e) => e.status === 'rejected').length, color: '#dc2626', bg: '#fee2e2' },
                    ].map((s) => (
                      <Box key={s.label} sx={{ textAlign: 'center', p: 1.5, borderRadius: 2, bgcolor: s.bg, flex: 1 }}>
                        <Typography variant="h6" fontWeight={800} sx={{ color: s.color, lineHeight: 1 }}>{s.value}</Typography>
                        <Typography variant="caption" sx={{ color: s.color, fontWeight: 600, fontSize: 10 }}>{s.label}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Paper>
              </Grid>
            </Grid>

            {/* Care plan summary cards */}
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {[
                { icon: 'ðŸ“‹', label: 'Total Plans',       value: summary?.plans?.total,        color: TEAL },
                { icon: 'âœ…', label: 'Published Plans',   value: summary?.plans?.published,    color: '#059669' },
                { icon: 'ðŸ‘¥', label: 'Total Enrolments', value: summary?.enrollments?.total,  color: '#7c3aed' },
                { icon: 'â³', label: 'Pending Approval', value: summary?.enrollments?.pending, color: '#d97706' },
              ].map((s) => (
                <Grid item xs={6} sm={3} key={s.label}>
                  <Card elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2 }}>
                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, '&:last-child': { pb: 2 } }}>
                      <Typography sx={{ fontSize: 22 }}>{s.icon}</Typography>
                      <Box>
                        <Typography variant="h5" fontWeight={700}>{s.value ?? 'â€”'}</Typography>
                        <Typography variant="caption" color="text.secondary">{s.label}</Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• APPOINTMENTS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {activeNav === 'appointments' && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} color={NAVY}>Appointments</Typography>
              <Chip label={`${adminAppts.length} records`} size="small" variant="outlined" />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Showing appointments for enrolled patients linked to active care plan providers only.
            </Typography>
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f9fafb' }}>
                    {['Patient', 'Plan', 'Doctor / Provider', 'Type', 'Date', 'Status', 'Notes'].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {adminAppts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>No appointments found.</TableCell>
                    </TableRow>
                  ) : adminAppts.map((a) => (
                    <TableRow key={a.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{a.patient_name}</Typography>
                        <Typography variant="caption" color="text.secondary">{a.patient_email}</Typography>
                      </TableCell>
                      <TableCell><Typography variant="caption">{a.plan_name}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{a.doctor_name || '—'}</Typography></TableCell>
                      <TableCell>
                        <Chip label={a.provider_type || '—'} size="small" variant="outlined"
                          sx={{ fontSize: 10, borderColor: PROVIDER_COLORS[a.provider_type] || '#888', color: PROVIDER_COLORS[a.provider_type] || '#888' }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" sx={{ whiteSpace: 'nowrap' }}>
                          {a.scheduled_at ? new Date(a.scheduled_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={a.status || '—'} size="small"
                          sx={{ bgcolor: (STATUS_COLORS[a.status] || {}).bg || '#f3f4f6',
                                color:   (STATUS_COLORS[a.status] || {}).text || '#333', fontWeight: 500 }} />
                      </TableCell>
                      <TableCell><Typography variant="caption">{a.notes || '—'}</Typography></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </Box>
        )}

        {activeNav === 'providers' && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} color={NAVY}>Providers</Typography>
              <Chip label={`${adminProvList.length} active`} size="small" variant="outlined" />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Only providers actively assigned to a care plan are listed below.
            </Typography>
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f9fafb' }}>
                    {['Name', 'Type', 'Role', 'Care Plan', 'Email', 'Phone', 'City', 'Verified'].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {adminProvList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.secondary' }}>No care-plan providers found.</TableCell>
                    </TableRow>
                  ) : adminProvList.map((p) => (
                    <TableRow key={`${p.plan_id}-${p.provider_ref_id}`} hover>
                      <TableCell><Typography variant="body2" fontWeight={600}>{p.name}</Typography></TableCell>
                      <TableCell>
                        <Chip label={p.type} size="small" variant="outlined"
                          sx={{ fontSize: 11, borderColor: PROVIDER_COLORS[p.type] || '#888', color: PROVIDER_COLORS[p.type] || '#888' }} />
                      </TableCell>
                      <TableCell><Typography variant="caption">{p.role || '—'}</Typography></TableCell>
                      <TableCell>
                        <Typography variant="caption" sx={{ color: TEAL, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                          onClick={() => navigate(`/care-plans/admin/${p.plan_id}`)}>
                          {p.plan_name}
                        </Typography>
                      </TableCell>
                      <TableCell><Typography variant="caption">{p.email || '—'}</Typography></TableCell>
                      <TableCell><Typography variant="caption">{p.phone || '—'}</Typography></TableCell>
                      <TableCell><Typography variant="caption">{p.city || '—'}</Typography></TableCell>
                      <TableCell>
                        <Chip label={p.is_verified ? 'Yes' : 'No'} size="small"
                          sx={{ bgcolor: p.is_verified ? '#d1fae5' : '#fee2e2',
                                color:   p.is_verified ? '#065f46' : '#991b1b', fontWeight: 600 }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </Box>
        )}

        {/* RECORDS */}
        {activeNav === 'records' && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} color={NAVY}>Records</Typography>
              <Chip label={`${adminRecords.length} records`} size="small" variant="outlined" />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Showing medical records for enrolled patients linked to active care plan providers only.
            </Typography>
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f9fafb' }}>
                    {['Patient', 'Plan', 'Doctor', 'Title', 'Type', 'Diagnosis', 'Medications', 'Date'].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {adminRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.secondary' }}>No records found.</TableCell>
                    </TableRow>
                  ) : adminRecords.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{r.patient_name}</Typography>
                        <Typography variant="caption" color="text.secondary">{r.patient_email}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">{r.plan_name}</Typography>
                        {r.tier && <Chip label={r.tier.toUpperCase()} size="small"
                          sx={{ ml: 0.5, bgcolor: (TIER_COLORS[r.tier] || TIER_COLORS.silver).bg,
                                color: (TIER_COLORS[r.tier] || TIER_COLORS.silver).text, fontSize: 9, fontWeight: 700 }} />}
                      </TableCell>
                      <TableCell><Typography variant="caption">{r.doctor_name || '—'}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{r.title}</Typography></TableCell>
                      <TableCell>
                        <Chip label={r.record_type || '—'} size="small" variant="outlined" sx={{ fontSize: 10 }} />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 160 }}>
                        <Typography variant="caption" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {fmtField(r.diagnosis)}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 160 }}>
                        <Typography variant="caption" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {fmtField(r.medications)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" sx={{ whiteSpace: 'nowrap' }}>
                          {r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </Box>
        )}

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• BILLING â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {activeNav === 'billing' && (
          <Box>
            <Typography variant="h6" fontWeight={700} color={NAVY} sx={{ mb: 2 }}>Billing</Typography>
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f9fafb' }}>
                    {['Patient', 'Plan', 'Tier', 'Care Type', 'Enrolled On', 'Status'].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {enrollments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 5, color: 'text.secondary' }}>No billing records.</TableCell>
                    </TableRow>
                  ) : enrollments.map((e) => {
                    const tc = TIER_COLORS[e.tier] || TIER_COLORS.silver;
                    const sc = STATUS_COLORS[e.status] || {};
                    return (
                      <TableRow key={e.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{e.first_name} {e.last_name}</Typography>
                          <Typography variant="caption" color="text.secondary">{e.email}</Typography>
                        </TableCell>
                        <TableCell><Typography variant="body2">{e.plan_name}</Typography></TableCell>
                        <TableCell>
                          <Chip label={e.tier?.toUpperCase()} size="small"
                            sx={{ bgcolor: tc.bg, color: tc.text, fontWeight: 700, fontSize: 10 }} />
                        </TableCell>
                        <TableCell>
                          <Chip label={e.care_type?.replace(/_/g, ' ')} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption">
                            {new Date(e.enrolled_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={e.status} size="small"
                            sx={{ bgcolor: sc.bg || '#f3f4f6', color: sc.text || '#333', fontWeight: 500 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Paper>
          </Box>
        )}

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• PLANS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {activeNav === 'plans' && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Typography variant="h6" fontWeight={700} color={NAVY}>Care Plans</Typography>
                <Typography variant="body2" color="text.secondary">Manage silver / gold tier virtual care programmes</Typography>
              </Box>
              <Button variant="contained" startIcon={<AddIcon />}
                sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695c' } }}
                onClick={() => setPlanDlg({ open: true, data: { ...EMPTY_PLAN }, editing: false })}>
                New Plan
              </Button>
            </Box>

            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2 }}>
              {/* tab bar */}
              <Box sx={{ display: 'flex', borderBottom: '1px solid #e5e7eb' }}>
                {[`Care Plans (${plans.length})`, `Enrolments (${enrollments.length})`].map((label, i) => (
                  <Box key={i} onClick={() => setTab(i)}
                    sx={{
                      px: 3, py: 1.5, cursor: 'pointer', fontSize: 14, fontWeight: 600,
                      color: tab === i ? TEAL : '#6b7280',
                      borderBottom: tab === i ? `2px solid ${TEAL}` : '2px solid transparent',
                      '&:hover': { color: TEAL },
                    }}>
                    {label}
                  </Box>
                ))}
              </Box>

              <Box sx={{ p: 2 }}>

                {/* Care Plans table */}
                {tab === 0 && (
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f9fafb' }}>
                          {['Plan Name', 'Tier', 'Care Type', 'Hospital', 'Pricing (â‚¹)', 'Providers', 'Enrolled', 'Status', 'Actions'].map((h) => (
                            <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {plans.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={9} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                              No care plans yet â€” click "New Plan" to create one.
                            </TableCell>
                          </TableRow>
                        ) : plans.map((plan) => {
                          const tc = TIER_COLORS[plan.tier] || TIER_COLORS.silver;
                          return (
                            <TableRow key={plan.id} hover>
                              <TableCell sx={{ minWidth: 160 }}>
                                <Typography variant="body2" fontWeight={600}
                                  onClick={() => navigate(`/care-plans/admin/${plan.id}`)}
                                  sx={{ cursor: 'pointer', color: TEAL, '&:hover': { textDecoration: 'underline' } }}>
                                  {plan.name}
                                </Typography>
                                {plan.description && (
                                  <Typography variant="caption" color="text.secondary">
                                    {plan.description.substring(0, 55)}{plan.description.length > 55 ? 'â€¦' : ''}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                <Chip label={plan.tier?.toUpperCase()} size="small"
                                  sx={{ bgcolor: tc.bg, color: tc.text, fontWeight: 700, fontSize: 10 }} />
                              </TableCell>
                              <TableCell>
                                <Chip label={plan.care_type?.replace(/_/g, ' ')} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                              </TableCell>
                              <TableCell><Typography variant="caption">{plan.hospital_name || 'â€”'}</Typography></TableCell>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                <Typography variant="caption" display="block">Setup: â‚¹{Number(plan.price_setup || 0).toLocaleString()}</Typography>
                                <Typography variant="caption" display="block">/mo: â‚¹{Number(plan.price_monthly || 0).toLocaleString()}</Typography>
                              </TableCell>
                              <TableCell>
                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                  <Typography variant="body2">{plan.provider_count || 0}</Typography>
                                  <Tooltip title="Manage providers">
                                    <IconButton size="small" onClick={() => openProviders(plan)} disabled={provLoading}>
                                      <GroupIcon fontSize="small" sx={{ color: TEAL }} />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                              <TableCell>{plan.enrollment_count || 0}</TableCell>
                              <TableCell>
                                <Chip label={plan.is_published ? 'Published' : 'Draft'} size="small"
                                  sx={{ bgcolor: plan.is_published ? '#d1fae5' : '#f3f4f6',
                                        color:   plan.is_published ? '#065f46' : '#6b7280', fontWeight: 500 }} />
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" justifyContent="flex-end" spacing={0.25}>
                                  <Tooltip title="Open Plan">
                                    <IconButton size="small" onClick={() => navigate(`/care-plans/admin/${plan.id}`)} sx={{ color: TEAL }}>
                                      <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title={plan.is_published ? 'Unpublish' : 'Publish'}>
                                    <IconButton size="small" onClick={() => togglePublish(plan)}>
                                      {plan.is_published
                                        ? <UnpublishedIcon fontSize="small" sx={{ color: '#d97706' }} />
                                        : <PublishIcon     fontSize="small" sx={{ color: TEAL }} />}
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Edit">
                                    <IconButton size="small" onClick={() => setPlanDlg({ open: true, data: { ...plan }, editing: true })}>
                                      <EditIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Delete">
                                    <IconButton size="small" onClick={() => deletePlan(plan.id)} sx={{ color: '#dc2626' }}>
                                      <DeleteIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </Box>
                )}

                {/* Enrolments table */}
                {tab === 1 && (
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f9fafb' }}>
                          {['Patient', 'Plan', 'Tier', 'Care Type', 'Enrolled On', 'Status', 'Actions'].map((h) => (
                            <TableCell key={h} sx={{ fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {enrollments.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>No enrolments yet.</TableCell>
                          </TableRow>
                        ) : enrollments.map((e) => {
                          const tc = TIER_COLORS[e.tier] || TIER_COLORS.silver;
                          const sc = STATUS_COLORS[e.status] || {};
                          return (
                            <TableRow key={e.id} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>{e.first_name} {e.last_name}</Typography>
                                <Typography variant="caption" color="text.secondary">{e.email}</Typography>
                              </TableCell>
                              <TableCell><Typography variant="body2">{e.plan_name}</Typography></TableCell>
                              <TableCell>
                                <Chip label={e.tier?.toUpperCase()} size="small"
                                  sx={{ bgcolor: tc.bg, color: tc.text, fontWeight: 700, fontSize: 10 }} />
                              </TableCell>
                              <TableCell>
                                <Chip label={e.care_type?.replace(/_/g, ' ')} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption">
                                  {new Date(e.enrolled_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip label={e.status} size="small"
                                  sx={{ bgcolor: sc.bg || '#f3f4f6', color: sc.text || '#333', fontWeight: 500 }} />
                              </TableCell>
                              <TableCell align="right">
                                {e.status === 'pending' && (
                                  <Stack direction="row" justifyContent="flex-end" spacing={0.5}>
                                    <Tooltip title="Approve">
                                      <IconButton size="small" onClick={() => setEnrollmentStatus(e.id, 'approved')} sx={{ color: '#059669' }}>
                                        <CheckCircleIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Reject">
                                      <IconButton size="small" onClick={() => setEnrollmentStatus(e.id, 'rejected')} sx={{ color: '#dc2626' }}>
                                        <CancelIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </Stack>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </Box>
                )}
              </Box>
            </Paper>
          </Box>
        )}
      </Box>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• DIALOGS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}

      {/* ══════ Create New Care Plan — Comprehensive Dialog ══════ */}
      {planDlg.open && !planDlg.editing && (
        <Dialog open fullWidth maxWidth="lg" scroll="paper"
          onClose={() => { setPlanDlg({ open: false, data: { ...EMPTY_PLAN }, editing: false }); setSelectedDoctors(new Set()); setSelectedLabs(new Set()); }}
          PaperProps={{ sx: { minHeight: '85vh' } }}>
          {/* Header */}
          <Box sx={{ px: 3, pt: 3, pb: 1.5, borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="h5" fontWeight={700} color={NAVY}>Create New Care Plan</Typography>
            </Box>
            <Chip
              label={`${(planDlg.data.tier || 'silver').charAt(0).toUpperCase() + (planDlg.data.tier || 'silver').slice(1)} Plan`}
              sx={{ bgcolor: (TIER_COLORS[planDlg.data.tier] || TIER_COLORS.silver).bg,
                    color: (TIER_COLORS[planDlg.data.tier] || TIER_COLORS.silver).text, fontWeight: 700, fontSize: 13 }} />
          </Box>

          <DialogContent>
            <Stack spacing={3} sx={{ mt: 1 }}>
              {/* Row 1: Name + Plan Type + Condition + Hospital */}
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField label="Plan Name" fullWidth required size="small"
                    value={planDlg.data.name}
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, name: e.target.value } })} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Plan Type</InputLabel>
                    <Select value={planDlg.data.tier} label="Plan Type"
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, tier: e.target.value } })}>
                      <MenuItem value="silver">Silver</MenuItem>
                      <MenuItem value="gold">Gold</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Condition</InputLabel>
                    <Select value={planDlg.data.care_type} label="Condition"
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, care_type: e.target.value } })}>
                      {CARE_TYPES.map((t) => <MenuItem key={t} value={t}>{CARE_TYPE_LABELS[t] || t}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Hospital (optional)</InputLabel>
                    <Select value={planDlg.data.hospital_name || ''} label="Hospital (optional)"
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, hospital_name: e.target.value } })}>
                      <MenuItem value="">Independent / No Hospital</MenuItem>
                      {hospitalOptions.map((h) => <MenuItem key={h} value={h}>{h}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Row 2: Duration + Country + State + City */}
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Duration</InputLabel>
                    <Select value={planDlg.data.duration || 'ongoing'} label="Duration"
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, duration: e.target.value } })}>
                      {DURATION_OPTS.map((d) => <MenuItem key={d} value={d}>{DURATION_LABELS[d]}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Country (optional)</InputLabel>
                    <Select label="Country (optional)"
                      value={planDlg.data.country || ''}
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, country: e.target.value, state: '', city: '' } })}>
                      <MenuItem value="">— Any Country —</MenuItem>
                      {dlgCountryList.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small" disabled={!planDlg.data.country || dlgGeoLoading}>
                    <InputLabel>State / Province (optional)</InputLabel>
                    <Select label="State / Province (optional)"
                      value={planDlg.data.state || ''}
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, state: e.target.value, city: '' } })}>
                      <MenuItem value="">{dlgGeoLoading ? 'Loading…' : '— Any State —'}</MenuItem>
                      {dlgStateList.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small" disabled={!planDlg.data.state || dlgGeoLoading}>
                    <InputLabel>District / City (optional)</InputLabel>
                    <Select label="District / City (optional)"
                      value={planDlg.data.city || ''}
                      onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, city: e.target.value } })}>
                      <MenuItem value="">{dlgGeoLoading ? 'Loading…' : '— Any District —'}</MenuItem>
                      {dlgCityList.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Provider filter banner */}
              <Alert severity="info" icon={false} sx={{ borderRadius: 2, py: 1 }}>
                Showing{' '}
                <strong style={{ color: (TIER_COLORS[planDlg.data.tier] || TIER_COLORS.silver).text }}>
                  {(planDlg.data.tier || 'silver').charAt(0).toUpperCase() + (planDlg.data.tier || 'silver').slice(1)}
                </strong>-tier providers for{' '}
                <strong style={{ color: '#1976d2' }}>{CARE_TYPE_LABELS[planDlg.data.care_type] || planDlg.data.care_type}</strong> condition.
              </Alert>

              {/* Doctors & Consultation Fees */}
              <Box>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>Doctors &amp; Consultation Fees</Typography>
                <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f9fafb' }}>
                        <TableCell padding="checkbox" />
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Doctor</TableCell>
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Speciality</TableCell>
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Consult Fee</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {doctorsForCreate.length === 0 ? (
                        <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>No doctors registered yet.</TableCell></TableRow>
                      ) : doctorsForCreate.map((doc) => (
                        <TableRow key={doc.id} hover sx={{ cursor: 'pointer' }}
                          onClick={() => setSelectedDoctors((prev) => { const n = new Set(prev); n.has(doc.id) ? n.delete(doc.id) : n.add(doc.id); return n; })}>
                          <TableCell padding="checkbox">
                            <Checkbox checked={selectedDoctors.has(doc.id)} size="small"
                              sx={{ color: TEAL, '&.Mui-checked': { color: TEAL } }} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {doc.name.startsWith('Dr') ? doc.name : `Dr. ${doc.name}`}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {doc.specialization || CARE_TYPE_LABELS[planDlg.data.care_type] || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">
                              {doc.consultation_fee ? `₹${Number(doc.consultation_fee).toLocaleString()}` : '—'}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              </Box>

              {/* Labs, Booking Fees & Tests */}
              <Box>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>Labs, Booking Fees &amp; Tests</Typography>
                <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f9fafb' }}>
                        <TableCell padding="checkbox" />
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Lab</TableCell>
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Address</TableCell>
                        <TableCell sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.5, color: NAVY }}>Booking Fee (₹)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {labsForCreate.length === 0 ? (
                        <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>No labs registered yet.</TableCell></TableRow>
                      ) : labsForCreate.map((lab) => (
                        <TableRow key={lab.id} hover sx={{ cursor: 'pointer' }}
                          onClick={() => setSelectedLabs((prev) => { const n = new Set(prev); n.has(lab.id) ? n.delete(lab.id) : n.add(lab.id); return n; })}>
                          <TableCell padding="checkbox">
                            <Checkbox checked={selectedLabs.has(lab.id)} size="small"
                              sx={{ color: '#059669', '&.Mui-checked': { color: '#059669' } }} />
                          </TableCell>
                          <TableCell><Typography variant="body2" fontWeight={600}>{lab.name}</Typography></TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {[lab.address, lab.city, lab.state].filter(Boolean).join(', ') || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">
                              {lab.consultation_fee ? `₹${Number(lab.consultation_fee).toLocaleString()}` : '—'}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              </Box>

              {/* Description + fees */}
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField label="Description (optional)" fullWidth multiline rows={2} size="small"
                    value={planDlg.data.description || ''}
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, description: e.target.value } })} />
                </Grid>
                <Grid item xs={6} md={3}>
                  <TextField label="Setup Fee (₹)" type="number" fullWidth size="small"
                    value={planDlg.data.price_setup || ''}
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, price_setup: e.target.value } })} />
                </Grid>
                <Grid item xs={6} md={3}>
                  <TextField label="Monthly Fee (₹)" type="number" fullWidth size="small"
                    value={planDlg.data.price_monthly || ''}
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, price_monthly: e.target.value } })} />
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2, pt: 1.5, borderTop: '1px solid #e5e7eb', gap: 1 }}>
            <Button onClick={() => { setPlanDlg({ open: false, data: { ...EMPTY_PLAN }, editing: false }); setSelectedDoctors(new Set()); setSelectedLabs(new Set()); }}>
              Cancel
            </Button>
            <Button variant="contained" sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695c' } }}
              onClick={savePlan} disabled={!planDlg.data.name.trim()}>
              Create Plan{(selectedDoctors.size + selectedLabs.size) > 0
                ? ` + Add ${selectedDoctors.size + selectedLabs.size} Provider${(selectedDoctors.size + selectedLabs.size) > 1 ? 's' : ''}`
                : ''}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* ══════ Edit Care Plan — simple dialog ══════ */}
      {planDlg.open && planDlg.editing && (
        <Dialog open onClose={() => setPlanDlg({ ...planDlg, open: false })} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ color: NAVY }}>Edit Care Plan</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Plan Name" fullWidth required
                value={planDlg.data.name}
                onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, name: e.target.value } })} />
              <Stack direction="row" spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Tier</InputLabel>
                  <Select value={planDlg.data.tier} label="Tier"
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, tier: e.target.value } })}>
                    <MenuItem value="silver">🥈 Silver</MenuItem>
                    <MenuItem value="gold">🥇 Gold</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Condition</InputLabel>
                  <Select value={planDlg.data.care_type} label="Condition"
                    onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, care_type: e.target.value } })}>
                    {CARE_TYPES.map((t) => <MenuItem key={t} value={t}>{CARE_TYPE_LABELS[t] || t}</MenuItem>)}
                  </Select>
                </FormControl>
              </Stack>
              <TextField label="Hospital / Organisation" fullWidth
                value={planDlg.data.hospital_name || ''}
                onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, hospital_name: e.target.value } })} />
              <TextField label="Description" fullWidth multiline rows={2}
                value={planDlg.data.description || ''}
                onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, description: e.target.value } })} />
              <Stack direction="row" spacing={2}>
                <TextField label="Setup Fee (₹)" type="number" fullWidth
                  value={planDlg.data.price_setup || ''}
                  onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, price_setup: e.target.value } })} />
                <TextField label="Monthly Fee (₹)" type="number" fullWidth
                  value={planDlg.data.price_monthly || ''}
                  onChange={(e) => setPlanDlg({ ...planDlg, data: { ...planDlg.data, price_monthly: e.target.value } })} />
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setPlanDlg({ ...planDlg, open: false })}>Cancel</Button>
            <Button variant="contained" sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695c' } }} onClick={savePlan}>
              Update
            </Button>
          </DialogActions>
        </Dialog>
      )}


      {/* View / Manage Plan Providers */}
      <Dialog open={provView.open} onClose={() => setProvView({ open: false, plan: null })} maxWidth="md" fullWidth>
        <DialogTitle sx={{ color: NAVY, pb: 0 }}>
          {provView.plan?.name}
          <Chip label={provView.plan?.is_published ? 'Published' : 'Draft'} size="small"
            sx={{ ml: 1, bgcolor: provView.plan?.is_published ? '#d1fae5' : '#f3f4f6',
                  color: provView.plan?.is_published ? '#065f46' : '#6b7280', fontWeight: 500, verticalAlign: 'middle' }} />
        </DialogTitle>
        <DialogContent>
          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2, mt: 1 }}>
            <Chip label={(provView.plan?.tier || '').toUpperCase()} size="small"
              sx={{ bgcolor: (TIER_COLORS[provView.plan?.tier] || TIER_COLORS.silver).bg,
                    color:   (TIER_COLORS[provView.plan?.tier] || TIER_COLORS.silver).text, fontWeight: 700 }} />
            <Chip label={(provView.plan?.care_type || '').replace(/_/g, ' ')} size="small" variant="outlined" />
            {provView.plan?.hospital_name && <Chip label={provView.plan.hospital_name} size="small" variant="outlined" />}
            <Chip label={`Setup â‚¹${Number(provView.plan?.price_setup || 0).toLocaleString()}`} size="small" variant="outlined" />
            <Chip label={`/mo â‚¹${Number(provView.plan?.price_monthly || 0).toLocaleString()}`} size="small" variant="outlined" />
          </Stack>
          {provView.plan?.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{provView.plan.description}</Typography>
          )}
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="subtitle2" sx={{ color: NAVY }}>
              Providers ({(provView.plan?.providers || []).length} assigned)
            </Typography>
            <Button size="small" variant="outlined" startIcon={<AddIcon />}
              sx={{ color: TEAL, borderColor: TEAL }}
              onClick={() => setProvDlg({ open: true, data: { ...EMPTY_PROVIDER_FORM } })}>
              Add Provider
            </Button>
          </Stack>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#f9fafb' }}>
                {['Provider Name', 'Type', 'Role', 'Price (â‚¹)', ''].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 600, color: NAVY }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {(provView.plan?.providers || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No providers assigned. Click "Add Provider" above.
                  </TableCell>
                </TableRow>
              ) : (provView.plan?.providers || []).map((pv) => (
                <TableRow key={pv.id} hover>
                  <TableCell>{pv.provider_name}</TableCell>
                  <TableCell><Chip label={pv.provider_type} size="small" variant="outlined" sx={{ fontSize: 11 }} /></TableCell>
                  <TableCell>{pv.role}</TableCell>
                  <TableCell>â‚¹{Number(pv.price || 0).toLocaleString()}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Remove">
                      <IconButton size="small" sx={{ color: '#dc2626' }}
                        onClick={() => removeProvider(provView.plan.id, pv.provider_ref_id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProvView({ open: false, plan: null })}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Add Provider */}
      <Dialog open={provDlg.open} onClose={() => setProvDlg({ ...provDlg, open: false })} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: NAVY }}>Add Provider to Plan</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Provider Type</InputLabel>
              <Select value={provDlg.data.provider_type} label="Provider Type"
                onChange={(e) => setProvDlg({ ...provDlg, data: { ...provDlg.data, provider_type: e.target.value, provider_ref_id: '', provider_name: '' } })}>
                {PROVIDER_TYPES.map((t) => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Select Provider</InputLabel>
              <Select value={provDlg.data.provider_ref_id} label="Select Provider"
                onChange={(e) => {
                  const sel = filteredProviders.find((p) => p.id === e.target.value);
                  setProvDlg({ ...provDlg, data: { ...provDlg.data, provider_ref_id: e.target.value, provider_name: sel?.name || '' } });
                }}>
                {filteredProviders.length === 0
                  ? <MenuItem disabled value="">No {provDlg.data.provider_type}s found</MenuItem>
                  : filteredProviders.map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Role (e.g. lead_doctor, member)" fullWidth size="small"
              value={provDlg.data.role}
              onChange={(e) => setProvDlg({ ...provDlg, data: { ...provDlg.data, role: e.target.value } })} />
            <TextField label="Price (â‚¹)" type="number" fullWidth size="small"
              value={provDlg.data.price}
              onChange={(e) => setProvDlg({ ...provDlg, data: { ...provDlg.data, price: e.target.value } })} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProvDlg({ ...provDlg, open: false })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695c' } }}
            disabled={!provDlg.data.provider_ref_id} onClick={addProvider}>
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
