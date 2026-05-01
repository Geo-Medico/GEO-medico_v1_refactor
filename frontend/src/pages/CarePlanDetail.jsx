import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Chip, Stack, Paper, Radio,
  Table, TableHead, TableRow, TableCell, TableBody, TableFooter,
  CircularProgress, Alert, Button, IconButton, Tooltip, Dialog,
  DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Select, FormControl, InputLabel,
} from '@mui/material';
import ArrowBackIcon   from '@mui/icons-material/ArrowBack';
import AddIcon         from '@mui/icons-material/Add';
import EditIcon        from '@mui/icons-material/Edit';
import BookAppointmentDialog from '../components/BookAppointmentDialog';
import DeleteIcon      from '@mui/icons-material/Delete';
import GroupIcon       from '@mui/icons-material/Group';
import PublishIcon     from '@mui/icons-material/Publish';
import UnpublishedIcon from '@mui/icons-material/Unpublished';
import StarIcon        from '@mui/icons-material/Star';
import api             from '../utils/api';
import { useAuth }     from '../context/AuthContext';

const TEAL = '#00796B';
const NAVY = '#1A2332';

const TIER_COLORS = {
  silver: { bg: '#e8e8e8', text: '#444' },
  gold:   { bg: '#fef3c7', text: '#92400e' },
};

const STATUS_COLORS = {
  active:    { bg: '#d1fae5', text: '#065f46' },
  approved:  { bg: '#d1fae5', text: '#065f46' },
  pending:   { bg: '#fef3c7', text: '#92400e' },
  rejected:  { bg: '#fee2e2', text: '#991b1b' },
  suspended: { bg: '#fee2e2', text: '#991b1b' },
  completed: { bg: '#dbeafe', text: '#1e40af' },
  cancelled: { bg: '#f3f4f6', text: '#6b7280' },
  scheduled: { bg: '#dbeafe', text: '#1e40af' },
};

const CARE_TYPES = [
  'diabetes','cardio','mental_health','maternal','oncology',
  'respiratory','ortho','paediatric','general',
];

const CONDITION_LABELS = {
  diabetes: 'Diabetes', cardio: 'Cardiac', mental_health: 'Mental Health',
  maternal: 'Maternal', oncology: 'Oncology', respiratory: 'Respiratory',
  ortho: 'Orthopaedics', paediatric: 'Paediatrics', general: 'General',
};

const DURATION_LABELS_PT = {
  ongoing: 'Ongoing', '3_months': '3-month plan',
  '6_months': '6-month plan', '1_year': '12-month plan',
};

const TIER_STAR_COLOR = { silver: '#94a3b8', gold: '#d97706' };
const TIER_CHIP_STYLE = {
  silver: { bg: '#f0f0f0', text: '#555' },
  gold:   { bg: '#fef3c7', text: '#92400e' },
};
const PROVIDER_TYPES = ['doctor','lab','pharma','ambulance','therapist'];
const EMPTY_PROVIDER_FORM = {
  provider_ref_id: '', provider_name: '', provider_type: 'doctor',
  role: 'member', price: '',
};

function fmt(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Safely convert a DB field that may be a string, JSONB object, or array to a display string */
function fmtField(val) {
  if (val == null) return '—';
  if (typeof val === 'string') return val || '—';
  if (Array.isArray(val)) {
    return val.map(item =>
      typeof item === 'object'
        ? ([item.name, item.dosage, item.duration, item.frequency].filter(Boolean).join(', '))
        : String(item)
    ).join(' | ') || '—';
  }
  if (typeof val === 'object') {
    return [val.name, val.dosage, val.duration, val.frequency].filter(Boolean).join(', ') || JSON.stringify(val);
  }
  return String(val);
}

const TAB_KEYS  = ['patients', 'appointments', 'providers', 'records', 'billing'];
const TAB_LABELS = ['Enrolled Patients', 'Appointments', 'Providers', 'Records', 'Billing'];

const TH = ({ children, align }) => (
  <TableCell align={align}
    sx={{ fontWeight: 700, fontSize: 11, color: '#6b7280', whiteSpace: 'nowrap',
          letterSpacing: 0.5, borderRight: '1px solid #f3f4f6',
          '&:last-child': { borderRight: 'none' }, bgcolor: '#f9fafb' }}>
    {children}
  </TableCell>
);
const TD = ({ children, align, sx }) => (
  <TableCell align={align}
    sx={{ fontSize: 13, borderRight: '1px solid #f3f4f6',
          '&:last-child': { borderRight: 'none' }, ...sx }}>
    {children}
  </TableCell>
);

export default function CarePlanDetail() {
  const { id, planId, patientId } = useParams();
  const resolvedId = id || planId;
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab]   = useState(isAdmin ? 'patients' : 'providers');
  const [plan, setPlan]             = useState(null);
  const [planError, setPlanError]   = useState('');
  const [loadedTabs, setLoadedTabs] = useState({});
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError]     = useState('');

  const [patients,     setPatients]     = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [providers,    setProviders]    = useState([]);
  const [records,      setRecords]      = useState([]);
  const [billing,      setBilling]      = useState([]);

  // -- patient selection state --
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedLab,    setSelectedLab]    = useState('');
  const [enrollMsg,      setEnrollMsg]      = useState({ type: '', text: '' });
  const [myEnrolment,    setMyEnrolment]    = useState(null);
  const [bookOpen,       setBookOpen]       = useState(false);

  // -- provider management state (inline in this page) --
  const [allProvidersList, setAllProvidersList] = useState([]);
  const [provDlg, setProvDlg] = useState({ open: false, data: { ...EMPTY_PROVIDER_FORM } });
  const [savingProv, setSavingProv] = useState(false);
  const [editDlg, setEditDlg] = useState({ open: false });

  // Load plan header
  useEffect(() => {
    api.get(`/care-plans/${resolvedId}`)
      .then(r => { setPlan(r.data); setProviders(r.data.providers || []); setLoadedTabs(l => ({ ...l, providers: true })); })
      .catch(() => setPlanError('Care plan not found'));
  }, [resolvedId]);

  // Load all real providers for "Add Provider" dropdown
  useEffect(() => {
    api.get('/providers').then(r => {
      setAllProvidersList(Array.isArray(r.data) ? r.data : (r.data?.providers || []));
    }).catch(() => {});
  }, []);

  // Load tab data on demand — admin-only tabs skipped for non-admin users
  useEffect(() => {
    if (!resolvedId || loadedTabs[activeTab]) return;
    const adminOnlyTabs = ['patients', 'appointments', 'records', 'billing'];
    if (!isAdmin && adminOnlyTabs.includes(activeTab)) return;
    const loaders = {
      patients:     () => api.get(`/care-plans/${resolvedId}/patients`).then(r => setPatients(r.data)),
      appointments: () => api.get(`/care-plans/${resolvedId}/appointments`).then(r => setAppointments(r.data)),
      records:      () => api.get(`/care-plans/${resolvedId}/records`).then(r => setRecords(r.data)),
      billing:      () => api.get(`/care-plans/${resolvedId}/billing`).then(r => setBilling(r.data)),
    };
    if (!loaders[activeTab]) return;
    setTabLoading(true);
    setTabError('');
    loaders[activeTab]()
      .catch(e => setTabError(e?.response?.data?.error || 'Failed to load'))
      .finally(() => {
        setTabLoading(false);
        setLoadedTabs(l => ({ ...l, [activeTab]: true }));
      });
  }, [resolvedId, activeTab, loadedTabs]);

  // Load patient's own enrolment for this plan
  useEffect(() => {
    if (isAdmin || !resolvedId) return;
    api.get('/care-plans/my/enrollments')
      .then(r => setMyEnrolment((r.data || []).find(e => String(e.care_plan_id) === String(resolvedId)) || null))
      .catch(() => {});
  }, [isAdmin, resolvedId]);

  const handleEnrol = async () => {
    setEnrolling(true);
    try {
      await api.post(`/care-plans/${resolvedId}/enroll`, {});
      setEnrollMsg({ type: 'success', text: 'Enrolment submitted! The admin will review and approve shortly.' });
      // re-fetch enrolment status
      const r = await api.get('/care-plans/my/enrollments');
      setMyEnrolment((r.data || []).find(e => String(e.care_plan_id) === String(resolvedId)) || null);
    } catch (e) {
      setEnrollMsg({ type: 'error', text: e?.response?.data?.error || 'Enrolment failed' });
    } finally { setEnrolling(false); }
  };

  const refreshProviders = async () => {
    const r = await api.get(`/care-plans/${resolvedId}`);
    setProviders(r.data.providers || []);
    setLoadedTabs(l => ({ ...l, providers: true }));
  };

  const addProvider = async () => {
    setSavingProv(true);
    try {
      await api.post(`/care-plans/${resolvedId}/providers`, provDlg.data);
      setProvDlg({ open: false, data: { ...EMPTY_PROVIDER_FORM } });
      await refreshProviders();
    } catch (e) {
      setTabError(e?.response?.data?.error || 'Failed to add provider');
    } finally { setSavingProv(false); }
  };

  const removeProvider = async (providerRefId) => {
    try {
      await api.delete(`/care-plans/${resolvedId}/providers/${providerRefId}`);
      await refreshProviders();
    } catch (e) { setTabError(e?.response?.data?.error || 'Failed'); }
  };

  const togglePublish = async () => {
    try {
      await api.put(`/care-plans/${id}/publish`);
      const r = await api.get(`/care-plans/${resolvedId}`);
      setPlan(r.data);
    } catch (e) { setTabError(e?.response?.data?.error || 'Failed'); }
  };

  const filteredForDlg = allProvidersList.filter(p =>
    (p.type || p.provider_type || '').toLowerCase() === provDlg.data.provider_type
  );

  if (planError) return (
    <Box sx={{ p: 4 }}>
      <Alert severity="error">{planError}</Alert>
      <Button onClick={() => navigate('/care-plans/admin')} startIcon={<ArrowBackIcon />} sx={{ mt: 2 }}>
        Back to Care Plans
      </Button>
    </Box>
  );

  const tc = TIER_COLORS[plan?.tier] || TIER_COLORS.silver;

  // ── Patient-facing view ───────────────────────────────────────────────────
  if (!isAdmin) {
    const doctors   = providers.filter(p => p.provider_type === 'doctor');
    const labs      = providers.filter(p => p.provider_type === 'lab');
    const userTier  = (user?.subscriptionTier || 'silver').toLowerCase();
    const starColor = TIER_STAR_COLOR[userTier] || TIER_STAR_COLOR.silver;
    const chipStyle = TIER_CHIP_STYLE[userTier] || TIER_CHIP_STYLE.silver;
    const condLabel = CONDITION_LABELS[plan?.care_type] || plan?.care_type || '';
    const durLabel  = DURATION_LABELS_PT[plan?.duration] || plan?.duration || 'Ongoing';

    const StatusEnrolled = () => {
      if (!myEnrolment) return null;
      const statusColors = {
        pending:  { bg: '#fef3c7', text: '#92400e' },
        approved: { bg: '#d1fae5', text: '#065f46' },
        active:   { bg: '#dbeafe', text: '#1e40af' },
        rejected: { bg: '#fee2e2', text: '#991b1b' },
      };
      const sc = statusColors[myEnrolment.status] || { bg: '#f3f4f6', text: '#333' };
      return (
        <Chip label={`${myEnrolment.status.charAt(0).toUpperCase()}${myEnrolment.status.slice(1)} · Enrolled`}
          sx={{ bgcolor: sc.bg, color: sc.text, fontWeight: 700, fontSize: 13, height: 36, px: 1 }} />
      );
    };

    const selectedDoctorObj = doctors.find(x => String(x.provider_ref_id) === selectedDoctor);
    const dialogDoctor = selectedDoctorObj ? {
      id: selectedDoctorObj.provider_ref_id,
      name: selectedDoctorObj.provider_name,
      specialization: selectedDoctorObj.specialization || condLabel || '',
    } : null;
    const selectedLabObj = labs.find(l => String(l.provider_ref_id) === selectedLab);

    return (
      <Box sx={{ bgcolor: '#f9fafb', minHeight: '100vh', p: { xs: 2, md: 3 } }}>
        {bookOpen && (
          <BookAppointmentDialog
            open={bookOpen}
            onClose={() => setBookOpen(false)}
            patientId={user?.id}
            carePlanId={resolvedId}
            carePlanDoctors={doctors.map(d => ({
              id: d.provider_ref_id,
              name: d.provider_name,
              specialization: d.specialization || condLabel || '',
            }))}
            initialDoctor={dialogDoctor}
            carePlanLabId={selectedLabObj?.provider_ref_id || null}
            carePlanLabName={selectedLabObj?.provider_name || null}
            onBooked={async () => {
              setBookOpen(false);
              if (!myEnrolment) {
                try { await api.post(`/care-plans/${resolvedId}/enroll`, {}); } catch {}
                try {
                  const r = await api.get('/care-plans/my/enrollments');
                  setMyEnrolment((r.data || []).find(e => String(e.care_plan_id) === String(resolvedId)) || null);
                } catch {}
              }
              setEnrollMsg({ type: 'success', text: 'Appointment booked successfully through your care plan!' });
            }}
          />
        )}
        {/* Welcome header */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="subtitle1" fontWeight={800} color={NAVY}>
              Welcome, {user?.firstName || user?.first_name || 'Patient'}
            </Typography>
            <Typography variant="body2" sx={{ color: starColor, fontWeight: 500 }}>
              <StarIcon sx={{ fontSize: 13, verticalAlign: 'middle', mr: 0.25 }} />
              {userTier.charAt(0).toUpperCase() + userTier.slice(1)} tier
            </Typography>
          </Box>
        </Stack>

        {/* Back */}
        <Button size="small" onClick={() => navigate(patientId ? `/patient/${patientId}/careplan` : '/care-plans')}
          sx={{ color: '#6b7280', mb: 2, textTransform: 'none', fontWeight: 500, pl: 0 }}>
          ← Back to plans
        </Button>

        {!plan ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
        ) : (
          <>
            {/* Plan header */}
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between"
              alignItems={{ md: 'flex-start' }} sx={{ mb: 3 }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h5" fontFamily="monospace" fontWeight={700} color={NAVY}
                  sx={{ mb: 1, letterSpacing: -0.5 }}>
                  {plan.name}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Chip
                    icon={<StarIcon sx={{ fontSize: '13px !important', color: `${starColor} !important` }} />}
                    label={plan.tier?.charAt(0).toUpperCase() + plan.tier?.slice(1)}
                    size="small"
                    sx={{ bgcolor: chipStyle.bg, color: chipStyle.text, fontWeight: 700, fontSize: 11 }}
                  />
                  {condLabel && (
                    <Chip label={condLabel} size="small"
                      sx={{ bgcolor: '#fee2e2', color: '#dc2626', fontWeight: 600, fontSize: 11 }} />
                  )}
                  <Typography variant="body2" color="text.secondary">· {durLabel}</Typography>
                </Stack>
              </Box>
              <Box sx={{ textAlign: { md: 'right' }, mt: { xs: 2, md: 0 } }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Base monthly price from
                </Typography>
                <Typography sx={{ fontSize: 34, fontWeight: 800, color: NAVY, lineHeight: 1.1 }}>
                  ₹{Number(plan.price_monthly || 0).toLocaleString('en-IN')}
                  <Typography component="span" variant="body2" color="text.secondary">/mo</Typography>
                </Typography>
              </Box>
            </Stack>

            {/* Info banner */}
            <Paper elevation={0}
              sx={{ bgcolor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 2, p: 2, mb: 3 }}>
              <Typography variant="body2" color={NAVY}>
                Choose your preferred providers below. You pay only for the ones you select.
              </Typography>
            </Paper>

            {enrollMsg.text && (
              <Alert severity={enrollMsg.type} sx={{ mb: 2 }} onClose={() => setEnrollMsg({ type: '', text: '' })}>
                {enrollMsg.text}
              </Alert>
            )}

            {/* Doctors */}
            {doctors.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle1" fontWeight={700} color={NAVY} sx={{ mb: 1.5 }}>
                  Doctors{'  '}
                  <Typography component="span" variant="body2"
                    sx={{ color: '#ef4444', fontWeight: 600 }}>* Choose one</Typography>
                </Typography>
                <Paper elevation={0}
                  sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflow: 'hidden' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TH />
                        <TH>NAME</TH>
                        <TH>SPECIALITY</TH>
                        <TH align="right">CONSULTATION FEE</TH>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {doctors.map(d => (
                        <TableRow key={d.id} hover
                          onClick={() => setSelectedDoctor(String(d.provider_ref_id))}
                          sx={{ cursor: 'pointer',
                            bgcolor: selectedDoctor === String(d.provider_ref_id) ? '#eff6ff' : 'transparent' }}>
                          <TD sx={{ width: 40 }}>
                            <Radio size="small"
                              checked={selectedDoctor === String(d.provider_ref_id)}
                              onChange={() => setSelectedDoctor(String(d.provider_ref_id))}
                              onClick={e => e.stopPropagation()}
                              sx={{ p: 0.5 }}
                            />
                          </TD>
                          <TD sx={{ fontWeight: 600 }}>{d.provider_name}</TD>
                          <TD sx={{ color: '#6b7280' }}>
                            {d.specialization || condLabel || '—'}
                          </TD>
                          <TD align="right" sx={{ fontWeight: 600 }}>
                            ₹{Number(d.price || 0).toLocaleString('en-IN')}
                          </TD>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              </Box>
            )}

            {/* Labs */}
            {labs.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle1" fontWeight={700} color={NAVY} sx={{ mb: 1.5 }}>
                  Labs &amp; Diagnostic Tests
                </Typography>
                <Paper elevation={0}
                  sx={{ border: '1px solid #e5e7eb', borderRadius: 2, overflow: 'hidden' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TH />
                        <TH>LAB NAME</TH>
                        <TH>TESTS AVAILABLE</TH>
                        <TH align="right">BOOKING FEE</TH>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {labs.map(l => (
                        <TableRow key={l.id} hover
                          onClick={() => setSelectedLab(String(l.provider_ref_id))}
                          sx={{ cursor: 'pointer',
                            bgcolor: selectedLab === String(l.provider_ref_id) ? '#eff6ff' : 'transparent' }}>
                          <TD sx={{ width: 40 }}>
                            <Radio size="small"
                              checked={selectedLab === String(l.provider_ref_id)}
                              onChange={() => setSelectedLab(String(l.provider_ref_id))}
                              onClick={e => e.stopPropagation()}
                              sx={{ p: 0.5 }}
                            />
                          </TD>
                          <TD>
                            <Typography variant="body2" fontWeight={600}>{l.provider_name}</Typography>
                            {(l.address || l.prov_city) && (
                              <Typography variant="caption" color="text.secondary">
                                {[l.address, l.prov_city, l.prov_state, l.zip_code].filter(Boolean).join(', ')}
                              </Typography>
                            )}
                          </TD>
                          <TD sx={{ color: '#9ca3af' }}>{l.services || '—'}</TD>
                          <TD align="right" sx={{ fontWeight: 600 }}>
                            ₹{Number(l.price || 0).toLocaleString('en-IN')}
                          </TD>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              </Box>
            )}

            {/* Book Appointment */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2, mt: 2 }}>
              {myEnrolment && <StatusEnrolled />}
              <Button variant="contained" size="large"
                disabled={doctors.length > 0 && !selectedDoctor}
                onClick={() => setBookOpen(true)}
                sx={{
                  bgcolor: NAVY, '&:hover': { bgcolor: '#0f172a' },
                  textTransform: 'none', fontWeight: 700, px: 4, borderRadius: 2,
                }}>
                Book Appointment
              </Button>
            </Box>
          </>
        )}
      </Box>
    );
  }

  // ── Admin view ─────────────────────────────────────────────────────────────
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f9fafb', p: { xs: 2, md: 4 } }}>
      {/* Back */}
      <Button
        onClick={() => navigate(isAdmin ? '/care-plans/admin' : '/care-plans')}
        size="small"
        sx={{ color: '#6b7280', mb: 2, textTransform: 'none', fontWeight: 500 }}
      >
        ← Back
      </Button>

      {/* Plan header */}
      {plan ? (
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
            <Box>
              <Typography variant="h5" fontWeight={700} fontFamily="monospace"
                sx={{ color: NAVY, mb: 0.5, letterSpacing: -0.5 }}>
                {plan.name}
              </Typography>
              <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                <Chip label={plan.tier?.charAt(0).toUpperCase() + plan.tier?.slice(1)} size="small"
                  sx={{ bgcolor: tc.bg, color: tc.text, fontWeight: 700, fontSize: 11 }} />
                <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                  {(plan.care_type || '').replace(/_/g, ' ')}
                </Typography>
                <Typography variant="body2" color="text.secondary">·</Typography>
                <Typography variant="body2" color="text.secondary">
                  ₹{Number(plan.price_monthly || 0).toLocaleString()}/mo
                </Typography>
                {plan.is_published
                  ? <Typography variant="body2" sx={{ color: '#059669', fontWeight: 600 }}>● Published</Typography>
                  : <Typography variant="body2" sx={{ color: '#d97706', fontWeight: 600 }}>● Draft</Typography>}
              </Stack>
            </Box>

          </Stack>
        </Box>
      ) : (
        <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
          <CircularProgress size={20} />
          <Typography color="text.secondary" variant="body2">Loading plan…</Typography>
        </Box>
      )}

      {/* Tabs — admin sees all 5; patients see only Providers */}
      <Box sx={{ borderBottom: '1px solid #e5e7eb', mb: 0 }}>
        <Stack direction="row">
          {TAB_KEYS.filter((key) => isAdmin || key === 'providers').map((key) => (
            <Box key={key} onClick={() => setActiveTab(key)}
              sx={{
                px: 2, py: 1.5, cursor: 'pointer', fontSize: 14, fontWeight: activeTab === key ? 600 : 500,
                color: activeTab === key ? NAVY : '#6b7280',
                borderBottom: activeTab === key ? `2px solid ${NAVY}` : '2px solid transparent',
                mb: '-1px', transition: 'all 0.15s',
                '&:hover': { color: NAVY },
              }}>
              {TAB_LABELS[TAB_KEYS.indexOf(key)]}
            </Box>
          ))}
        </Stack>
      </Box>

      {tabError && <Alert severity="error" sx={{ mt: 1 }} onClose={() => setTabError('')}>{tabError}</Alert>}

      {/* Tab Content */}
      <Paper elevation={0}
        sx={{ border: '1px solid #e5e7eb', borderTop: 'none', borderRadius: '0 0 12px 12px', overflow: 'hidden' }}>

        {/* ── Enrolled Patients ── */}
        {activeTab === 'patients' && (
          <>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', bgcolor: '#fafafa' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>Enrolled Patients</Typography>
              <Typography variant="caption" color="text.secondary">
                {patients.length} patient{patients.length !== 1 ? 's' : ''} enrolled
              </Typography>
            </Box>
            {tabLoading ? (
              <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress size={24} /></Box>
            ) : patients.length === 0 ? (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">No patients enrolled yet.</Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 1000 }}>
                  <TableHead>
                    <TableRow>
                      {['#','NAME','EMAIL','PHONE','ADDRESS','TIER','STATUS','GENDER','DOB','BLOOD GROUP','EMERGENCY CONTACT','ENROLLED','EXPIRES']
                        .map(h => <TH key={h}>{h}</TH>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {patients.map((p, idx) => {
                      const ptc = TIER_COLORS[p.tier] || TIER_COLORS.silver;
                      const sc  = STATUS_COLORS[p.status] || {};
                      const ecVal = p.emergency_contact
                        ? (typeof p.emergency_contact === 'object'
                            ? (p.emergency_contact.name || p.emergency_contact.phone || JSON.stringify(p.emergency_contact))
                            : String(p.emergency_contact))
                        : '—';
                      return (
                        <TableRow key={p.enrollment_id}
                          sx={{ '&:nth-of-type(even)': { bgcolor: '#fafafa' }, '&:hover': { bgcolor: '#f0f9ff' } }}>
                          <TD sx={{ color: '#9ca3af' }}>{idx + 1}</TD>
                          <TD sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{p.name}</TD>
                          <TD sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>{p.email}</TD>
                          <TD sx={{ whiteSpace: 'nowrap' }}>{p.phone || '—'}</TD>
                          <TD sx={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.address || '—'}
                          </TD>
                          <TD>
                            <Chip label={p.tier?.charAt(0).toUpperCase() + p.tier?.slice(1)} size="small"
                              sx={{ bgcolor: ptc.bg, color: ptc.text, fontWeight: 700, fontSize: 11 }} />
                          </TD>
                          <TD>
                            <Chip label={p.status} size="small"
                              sx={{ bgcolor: sc.bg || '#f3f4f6', color: sc.text || '#333', fontSize: 11 }} />
                          </TD>
                          <TD sx={{ textTransform: 'capitalize' }}>{p.gender || '—'}</TD>
                          <TD sx={{ whiteSpace: 'nowrap' }}>{p.dob ? fmt(p.dob) : '—'}</TD>
                          <TD>{p.blood_group || '—'}</TD>
                          <TD sx={{ fontSize: 12, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ecVal}
                          </TD>
                          <TD sx={{ whiteSpace: 'nowrap' }}>{fmt(p.enrolled_at)}</TD>
                          <TD>
                            <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700 }}>Ongoing</Typography>
                          </TD>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
            )}
          </>
        )}

        {/* ── Appointments ── */}
        {activeTab === 'appointments' && (
          <>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', bgcolor: '#fafafa' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>Appointments</Typography>
            </Box>
            {tabLoading ? (
              <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress size={24} /></Box>
            ) : appointments.length === 0 ? (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">No appointments found for enrolled patients.</Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['PATIENT','DOCTOR','SCHEDULED','STATUS','NOTES'].map(h => <TH key={h}>{h}</TH>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {appointments.map(a => {
                      const sc = STATUS_COLORS[a.status] || {};
                      return (
                        <TableRow key={a.id} sx={{ '&:hover': { bgcolor: '#f0f9ff' } }}>
                          <TD sx={{ fontWeight: 600 }}>{a.patient_name}</TD>
                          <TD sx={{ color: a.doctor_name ? 'inherit' : '#9ca3af', fontStyle: a.doctor_name ? 'normal' : 'italic' }}>
                            {a.doctor_name || 'Unassigned'}
                          </TD>
                          <TD sx={{ whiteSpace: 'nowrap' }}>{fmt(a.scheduled_at)}</TD>
                          <TD>
                            <Chip label={a.status} size="small"
                              sx={{ bgcolor: sc.bg || '#f3f4f6', color: sc.text || '#333', fontSize: 11 }} />
                          </TD>
                          <TD sx={{ color: '#9ca3af', fontSize: 12, maxWidth: 200 }}>{a.notes || '—'}</TD>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
            )}
          </>
        )}

        {/* ── Providers ── */}
        {activeTab === 'providers' && (
          <>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', bgcolor: '#fafafa',
                       display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>Providers</Typography>
                <Typography variant="caption" color="text.secondary">
                  {providers.length} provider{providers.length !== 1 ? 's' : ''} assigned
                </Typography>
              </Box>
              {isAdmin && (
              <Button size="small" variant="outlined" startIcon={<AddIcon />}
                sx={{ color: TEAL, borderColor: TEAL, textTransform: 'none' }}
                onClick={() => setProvDlg({ open: true, data: { ...EMPTY_PROVIDER_FORM } })}>
                Add Provider
              </Button>
              )}
            </Box>
            {providers.length === 0 ? (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">No providers assigned. Click "Add Provider" to add one.</Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['NAME','TYPE','ROLE','PRICE (₹)', ...(isAdmin ? [''] : [])].map(h => <TH key={h}>{h}</TH>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {providers.map(pv => (
                      <TableRow key={pv.id} sx={{ '&:hover': { bgcolor: '#f0f9ff' } }}>
                        <TD sx={{ fontWeight: 600 }}>{pv.provider_name}</TD>
                        <TD><Chip label={pv.provider_type} size="small" variant="outlined" sx={{ fontSize: 11 }} /></TD>
                        <TD><Chip label={pv.role} size="small" sx={{ bgcolor: '#eef2ff', color: '#4338ca', fontSize: 11 }} /></TD>
                        <TD>₹{Number(pv.price || 0).toLocaleString()}</TD>
                        <TD align="right">
                          {isAdmin && (
                          <Tooltip title="Remove">
                            <IconButton size="small" sx={{ color: '#dc2626' }}
                              onClick={() => removeProvider(pv.provider_ref_id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          )}
                        </TD>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </>
        )}

        {/* ── Records ── */}
        {activeTab === 'records' && (
          <>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', bgcolor: '#fafafa' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>Patient Records</Typography>
            </Box>
            {tabLoading ? (
              <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress size={24} /></Box>
            ) : records.length === 0 ? (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">No medical records found for enrolled patients.</Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['PATIENT','TYPE','TITLE','DIAGNOSIS','MEDICATIONS','DATE'].map(h => <TH key={h}>{h}</TH>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {records.map(r => (
                      <TableRow key={r.id} sx={{ '&:hover': { bgcolor: '#f0f9ff' } }}>
                        <TD>
                          <Typography variant="body2" fontWeight={600}>{r.patient_name}</Typography>
                          <Typography variant="caption" color="text.secondary">{r.patient_email}</Typography>
                        </TD>
                        <TD><Chip label={r.record_type || 'general'} size="small" variant="outlined" sx={{ fontSize: 11 }} /></TD>
                        <TD sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.title}
                        </TD>
                        <TD sx={{ color: '#6b7280', fontSize: 12 }}>{fmtField(r.diagnosis)}</TD>
                        <TD sx={{ color: '#6b7280', fontSize: 12 }}>{fmtField(r.medications)}</TD>
                        <TD sx={{ whiteSpace: 'nowrap', color: '#9ca3af', fontSize: 12 }}>{fmt(r.created_at)}</TD>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </>
        )}

        {/* ── Billing ── */}
        {activeTab === 'billing' && (
          <>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #f3f4f6', bgcolor: '#fafafa' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY }}>Billing</Typography>
            </Box>
            {tabLoading ? (
              <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress size={24} /></Box>
            ) : billing.length === 0 ? (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">No billing records found.</Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['PATIENT','TIER','ENROLLED','EXPIRES','MONTHLY (₹)','SETUP (₹)','TOTAL BILLED (₹)'].map(h => (
                        <TH key={h} align={['MONTHLY (₹)','SETUP (₹)','TOTAL BILLED (₹)'].includes(h) ? 'right' : undefined}>{h}</TH>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {billing.map((b, i) => {
                      const btc   = TIER_COLORS[b.patient_tier] || TIER_COLORS.silver;
                      const total = Number(b.price_monthly || 0) + Number(b.price_setup || 0);
                      return (
                        <TableRow key={i} sx={{ '&:hover': { bgcolor: '#f0f9ff' } }}>
                          <TD>
                            <Typography variant="body2" fontWeight={600}>{b.patient_name}</Typography>
                            <Typography variant="caption" color="text.secondary">{b.patient_email}</Typography>
                          </TD>
                          <TD>
                            <Chip label={b.patient_tier?.charAt(0).toUpperCase() + b.patient_tier?.slice(1)} size="small"
                              sx={{ bgcolor: btc.bg, color: btc.text, fontWeight: 700, fontSize: 11 }} />
                          </TD>
                          <TD sx={{ whiteSpace: 'nowrap' }}>{fmt(b.enrolled_at)}</TD>
                          <TD>
                            <Typography variant="caption" sx={{ color: '#059669', fontWeight: 700 }}>Ongoing</Typography>
                          </TD>
                          <TD align="right">₹{Number(b.price_monthly || 0).toLocaleString()}</TD>
                          <TD align="right">₹{Number(b.price_setup || 0).toLocaleString()}</TD>
                          <TD align="right" sx={{ fontWeight: 700, color: NAVY }}>₹{total.toLocaleString()}</TD>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                  <TableFooter>
                    <TableRow sx={{ bgcolor: '#f9fafb' }}>
                      <TableCell colSpan={6} align="right"
                        sx={{ fontWeight: 600, color: '#374151', fontSize: 13, borderTop: '2px solid #e5e7eb' }}>
                        Grand Total
                      </TableCell>
                      <TableCell align="right"
                        sx={{ fontWeight: 800, color: NAVY, fontSize: 15, borderTop: '2px solid #e5e7eb' }}>
                        ₹{billing.reduce((s, b) => s + Number(b.price_monthly || 0) + Number(b.price_setup || 0), 0).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </Box>
            )}
          </>
        )}
      </Paper>

      {/* ── Add Provider Dialog ── */}
      <Dialog open={provDlg.open} onClose={() => setProvDlg({ ...provDlg, open: false })} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: NAVY }}>Add Provider to Plan</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Provider Type</InputLabel>
              <Select value={provDlg.data.provider_type} label="Provider Type"
                onChange={e => setProvDlg({ ...provDlg, data: { ...provDlg.data, provider_type: e.target.value, provider_ref_id: '', provider_name: '' } })}>
                {PROVIDER_TYPES.map(t => (
                  <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Select Provider</InputLabel>
              <Select value={provDlg.data.provider_ref_id} label="Select Provider"
                onChange={e => {
                  const sel = filteredForDlg.find(p => p.id === e.target.value);
                  setProvDlg({ ...provDlg, data: { ...provDlg.data, provider_ref_id: e.target.value, provider_name: sel?.name || '' } });
                }}>
                {filteredForDlg.length === 0
                  ? <MenuItem disabled value="">No {provDlg.data.provider_type}s found</MenuItem>
                  : filteredForDlg.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Role (e.g. lead_doctor, member)" fullWidth size="small"
              value={provDlg.data.role}
              onChange={e => setProvDlg({ ...provDlg, data: { ...provDlg.data, role: e.target.value } })} />
            <TextField label="Price (₹)" type="number" fullWidth size="small"
              value={provDlg.data.price}
              onChange={e => setProvDlg({ ...provDlg, data: { ...provDlg.data, price: e.target.value } })} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProvDlg({ ...provDlg, open: false })}>Cancel</Button>
          <Button variant="contained" onClick={addProvider} disabled={savingProv || !provDlg.data.provider_ref_id}
            sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695c' } }}>
            {savingProv ? <CircularProgress size={18} color="inherit" /> : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
