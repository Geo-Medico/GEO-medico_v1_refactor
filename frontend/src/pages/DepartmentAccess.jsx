import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Container, Divider,
  Grid, MenuItem, Paper, Stack, Step, StepContent, StepLabel,
  Stepper, Tab, Tabs, TextField, Typography, Avatar,
  InputAdornment, IconButton,
} from '@mui/material';
import {
  Apartment as ApartmentIcon,
  ArrowForward as ArrowForwardIcon,
  Assignment as AssignmentIcon,
  Bed as BedIcon,
  CheckCircle as CheckCircleIcon,
  Dashboard as DashboardIcon,
  EventNote as EventNoteIcon,
  Groups as GroupsIcon,
  LocalHospital as LocalHospitalIcon,
  MedicalServices as MedicalServicesIcon,
  Notifications as NotificationsIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  Security as SecurityIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import api from '../utils/api';
import deptApi from '../utils/deptApi';
import { useNavigate } from 'react-router-dom';

// ── colour palette ────────────────────────────────────────────────────────
const INDIGO      = '#303F9F';
const INDIGO_DARK = '#1A237E';
const INDIGO_LIGHT= '#E8EAF6';
const PURPLE      = '#6A1B9A';
const TEAL        = '#00796B';
const TEAL_LIGHT  = '#E0F2F1';
const NAVY        = '#1A2332';
const GRAY        = '#6B7A8D';
const BG          = '#F7F9FC';
const CORAL       = '#FF6B6B';
const AMBER       = '#E65100';
const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ── static data (no translation needed for staff portal) ─────────────────
const WORKFLOW_STEPS = [
  {
    label: 'Select Your Hospital & Department',
    icon: <LocalHospitalIcon sx={{ color: INDIGO }} />,
    description: 'Pick the registered hospital and department you work in. GEO immediately loads your department\'s patient queue, appointments, and settings.',
  },
  {
    label: 'Sign In or Self-Onboard',
    icon: <SecurityIcon sx={{ color: INDIGO }} />,
    description: 'Use your existing department credentials or register a new staff account in seconds — no IT ticket required. Credentials are scoped to your department only.',
  },
  {
    label: 'Manage Your Queue & Appointments',
    icon: <EventNoteIcon sx={{ color: TEAL }} />,
    description: 'View today\'s confirmed, pending and walk-in patients. Assign beds, update appointment status, and send real-time notifications to nursing staff.',
  },
  {
    label: 'Update Records & Handover',
    icon: <AssignmentIcon sx={{ color: INDIGO }} />,
    description: 'Complete patient encounter notes, update bed occupancy, and hand over to the next shift — all from the same portal, with a full audit trail.',
  },
];

const FEATURES = [
  { icon: <EventNoteIcon sx={{ fontSize: 36, color: INDIGO }} />,    title: 'Live Appointment Queue',       desc: 'See every appointment for your department in real-time — status, priority, wait time, and assigned doctor at a glance.' },
  { icon: <BedIcon sx={{ fontSize: 36, color: TEAL }} />,            title: 'Bed & Ward Management',        desc: 'Track bed occupancy across your ward. Assign, discharge, and transfer patients without calls to the central desk.' },
  { icon: <NotificationsIcon sx={{ fontSize: 36, color: CORAL }} />, title: 'Instant Staff Alerts',         desc: 'Send push and SMS alerts to nursing staff when a patient arrives, is ready for discharge, or needs urgent attention.' },
  { icon: <AssignmentIcon sx={{ fontSize: 36, color: PURPLE }} />,   title: 'Encounter Notes & History',    desc: 'Nurses and front-desk staff can add triage notes, vital signs, and handover summaries that sync with the patient record.' },
  { icon: <ScheduleIcon sx={{ fontSize: 36, color: AMBER }} />,      title: 'Shift-Based Access Control',   desc: 'Staff credentials are time-scoped. Off-duty staff cannot access patient data — reducing risk and meeting compliance requirements.' },
  { icon: <DashboardIcon sx={{ fontSize: 36, color: '#2E7D32' }} />, title: 'Department Analytics',         desc: 'End-of-day summaries: patients seen, average wait time, bed utilisation, and doctor throughput — available instantly at shift end.' },
];

const TESTIMONIALS = [
  {
    name: 'Sr. Meena Pillai',
    role: 'Head Nurse, Cardiology Dept — Amrita Hospital, Kochi',
    avatar: 'MP',
    quote: 'Before GEO, shift handovers took 20 minutes of going through paper registers. Now I open the department portal, see yesterday\'s pending tasks, and brief the new shift in 3 minutes flat.',
  },
  {
    name: 'Ramesh Nair',
    role: 'Front Desk Coordinator, Orthopedics — Manipal Hospital',
    avatar: 'RN',
    quote: 'Sending appointment confirmations used to mean calling each patient. With GEO notifications it\'s one click. Our no-show rate dropped by half in the first month.',
  },
];

const DepartmentAccess = () => {
  const navigate = useNavigate();

  // ── department selector state ─────────────────────────────────────────
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [hospitalId, setHospitalId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [loadingDeps, setLoadingDeps] = useState(false);

  // ── auth tabs 0=login 1=register ──────────────────────────────────────
  const [tab, setTab] = useState(0);
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => { loadHospitals(); }, []);

  useEffect(() => {
    if (hospitalId) {
      loadDepartments(hospitalId);
    } else {
      setDepartments([]);
      setDepartmentId('');
    }
  }, [hospitalId]);

  const sortedHospitals = useMemo(
    () => [...hospitals].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [hospitals]
  );
  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [departments]
  );

  const loadHospitals = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      setHospitals(res.data?.providers || []);
    } catch {
      setStatus({ type: 'error', message: 'Failed to load hospitals' });
    }
  };

  const loadDepartments = async (id) => {
    setLoadingDeps(true);
    try {
      const res = await api.get(`/providers/${id}/departments`);
      let depts = res.data?.departments || [];
      if (!depts.length) {
        const catalogRes = await api.get('/departments');
        depts = catalogRes.data?.departments || [];
      }
      setDepartments(depts);
      if (depts.length) setDepartmentId(String(depts[0].id));
    } catch {
      setStatus({ type: 'error', message: 'Failed to load departments for this hospital' });
    } finally {
      setLoadingDeps(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!departmentId || !registerForm.email || !registerForm.password) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const selectedDept = departments.find((d) => String(d.id) === String(departmentId));
      const selectedHosp = hospitals.find((h) => String(h.id) === String(hospitalId));
      const res = await deptApi.post('/department-auth/register', {
        departmentId,
        email: registerForm.email,
        password: registerForm.password,
        name: registerForm.name,
      });
      localStorage.setItem('deptToken', res.data.token);
      localStorage.setItem('deptDepartmentId', String(departmentId));
      const regDeptSlug = toSlug(selectedDept?.name || String(departmentId));
      if (selectedDept) localStorage.setItem('deptDepartmentName', selectedDept.name || 'Department');
      localStorage.setItem('deptDepartmentSlug', regDeptSlug);
      if (selectedHosp) localStorage.setItem('deptHospitalName', selectedHosp.name || selectedHosp.email || 'Hospital');
      setStatus({ type: 'success', message: 'Department user created. Redirecting...' });
      navigate(`/department/${regDeptSlug}/dashboard`);
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Registration failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!departmentId || !loginForm.email || !loginForm.password) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const selectedDept = departments.find((d) => String(d.id) === String(departmentId));
      const selectedHosp = hospitals.find((h) => String(h.id) === String(hospitalId));
      const res = await deptApi.post('/department-auth/login', {
        departmentId,
        email: loginForm.email,
        password: loginForm.password,
      });
      localStorage.setItem('deptToken', res.data.token);
      localStorage.setItem('deptDepartmentId', String(departmentId));
      const loginDeptSlug = toSlug(selectedDept?.name || String(departmentId));
      if (selectedDept) localStorage.setItem('deptDepartmentName', selectedDept.name || 'Department');
      localStorage.setItem('deptDepartmentSlug', loginDeptSlug);
      if (selectedHosp) localStorage.setItem('deptHospitalName', selectedHosp.name || selectedHosp.email || 'Hospital');
      setStatus({ type: 'success', message: 'Logged in. Redirecting...' });
      navigate(`/department/${loginDeptSlug}/dashboard`);
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Login failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${INDIGO_DARK} 0%, ${INDIGO} 55%, ${PURPLE} 100%)`,
          color: '#fff',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label="For Hospital Department Staff"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                Your Department, Your Command Centre
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                Manage your ward's patient queue, bed occupancy, staff assignments, and shift handovers — all from a single secure department portal designed for nurses, coordinators, and department heads.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => { setTab(1); document.getElementById('dept-auth-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ bgcolor: '#fff', color: INDIGO_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: INDIGO_LIGHT } }}
                >
                  Self-Onboard Your Department
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => { setTab(0); document.getElementById('dept-auth-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Sign In to Portal
                </Button>
              </Box>
            </Grid>

            {/* stats */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: 'Live',    label: 'Patient queue updates' },
                  { value: '100%',    label: 'Paperless shift handovers' },
                  { value: '1-click', label: 'Staff alert notifications' },
                  { value: 'Zero',    label: 'Separate login systems' },
                ].map((s) => (
                  <Grid item xs={6} key={s.label}>
                    <Paper
                      elevation={0}
                      sx={{ bgcolor: 'rgba(255,255,255,0.12)', p: 2.5, borderRadius: 3, textAlign: 'center', backdropFilter: 'blur(4px)' }}
                    >
                      <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', fontSize: '1.8rem' }}>{s.value}</Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.3 }}>{s.label}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          How Department Access Works
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          From first login to end-of-shift report — every step is designed for busy clinical staff.
        </Typography>

        <Grid container spacing={4} alignItems="flex-start">
          <Grid item xs={12} md={6}>
            <Stepper orientation="vertical" nonLinear activeStep={-1}>
              {WORKFLOW_STEPS.map((step) => (
                <Step key={step.label} active>
                  <StepLabel
                    StepIconComponent={() => (
                      <Box
                        sx={{
                          width: 40, height: 40, borderRadius: '50%',
                          bgcolor: INDIGO_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${INDIGO}`,
                        }}
                      >
                        {step.icon}
                      </Box>
                    )}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY }}>{step.label}</Typography>
                  </StepLabel>
                  <StepContent>
                    <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.7, mb: 2 }}>{step.description}</Typography>
                  </StepContent>
                </Step>
              ))}
            </Stepper>
          </Grid>

          {/* shift day card */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${INDIGO_LIGHT}`, bgcolor: '#fff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                A Typical Shift Morning
              </Typography>
              {[
                { time: '07:00', action: 'Signed into Cardiology portal', detail: 'Instantly see 12 patients in queue', color: INDIGO },
                { time: '07:05', action: 'Reviewed overnight handover notes', detail: '3 flagged patients need follow-up', color: TEAL },
                { time: '07:30', action: 'Assigned beds to 2 new admissions', detail: 'Bed map updated in real-time', color: PURPLE },
                { time: '09:00', action: 'Sent alert: Dr. Sharma running 15 min late', detail: 'All 5 queued patients notified instantly', color: AMBER },
                { time: '14:30', action: 'Completed shift handover notes', detail: 'Next shift briefed in under 3 minutes', color: '#2E7D32' },
              ].map((item) => (
                <Box key={item.time} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      minWidth: 48, height: 28, borderRadius: 1, flexShrink: 0,
                      bgcolor: item.color + '22', color: item.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '0.7rem',
                    }}
                  >
                    {item.time}
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{item.action}</Typography>
                    <Typography variant="caption" sx={{ color: GRAY }}>{item.detail}</Typography>
                  </Box>
                </Box>
              ))}
            </Paper>
          </Grid>
        </Grid>
      </Container>

      <Divider />

      {/* ── FEATURES ──────────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 10 } }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            Built for Clinical Operations
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            Every feature is shaped around the real work of nurses, coordinators, and department heads.
          </Typography>
          <Grid container spacing={3}>
            {FEATURES.map((f) => (
              <Grid item xs={12} sm={6} md={4} key={f.title}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3, borderRadius: 3, height: '100%',
                    border: '1px solid #E8EDF2', transition: 'box-shadow 0.2s',
                    '&:hover': { boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
                  }}
                >
                  <Box sx={{ mb: 2 }}>{f.icon}</Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>{f.title}</Typography>
                  <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.7 }}>{f.desc}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      <Divider />

      {/* ── ECOSYSTEM ─────────────────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          Your Department in the GEO Network
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          The department portal sits at the centre of hospital operations — connecting every patient touch-point.
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 2 }}>
          {/* sources */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: 'Doctors & Consultants', icon: <MedicalServicesIcon />, color: TEAL },
              { label: 'Hospital Admin',         icon: <ApartmentIcon />,       color: INDIGO },
              { label: 'Incoming Patients',      icon: <PersonIcon />,          color: CORAL },
            ].map((e) => (
              <Paper key={e.label} elevation={0}
                sx={{ p: 2, borderRadius: 2, border: `2px solid ${e.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: 180 }}
              >
                <Box sx={{ color: e.color }}>{e.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
              </Paper>
            ))}
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 1 }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32 }} />
            <Typography variant="caption" sx={{ color: GRAY }}>feeds into</Typography>
          </Box>

          {/* dept hub */}
          <Paper elevation={0}
            sx={{
              p: 3, borderRadius: 3,
              background: `linear-gradient(135deg, ${INDIGO_LIGHT}, #C5CAE9)`,
              border: `2px solid ${INDIGO}`,
              textAlign: 'center', minWidth: 150,
            }}
          >
            <GroupsIcon sx={{ fontSize: 40, color: INDIGO, mb: 0.5 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: INDIGO_DARK }}>
              Department Portal
            </Typography>
          </Paper>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 1 }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32 }} />
            <Typography variant="caption" sx={{ color: GRAY }}>delivers</Typography>
          </Box>

          {/* outputs */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: 'Live Queue Updates',   icon: <EventNoteIcon />,   color: INDIGO },
              { label: 'Bed Status Changes',   icon: <BedIcon />,         color: TEAL },
              { label: 'Staff Notifications',  icon: <NotificationsIcon />, color: PURPLE },
            ].map((d) => (
              <Paper key={d.label} elevation={0}
                sx={{ p: 2, borderRadius: 2, border: `2px solid ${d.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: 180 }}
              >
                <Box sx={{ color: d.color }}>{d.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{d.label}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap', mt: 4 }}>
          {['Role-Based Access', 'Shift Scoping', 'Audit Trail', 'Real-Time Sync', 'Multi-Department', 'HIPAA Compliant'].map((tag) => (
            <Chip key={tag} label={tag} size="small" sx={{ bgcolor: INDIGO_LIGHT, color: INDIGO_DARK, fontWeight: 600 }} />
          ))}
        </Box>
      </Container>

      <Divider />

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          Trusted by Department Staff Across India
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS.map((tm) => (
            <Grid item xs={12} sm={6} key={tm.name}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{tm.quote}"
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: INDIGO, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
                    {tm.avatar}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY }}>{tm.name}</Typography>
                    <Typography variant="caption" sx={{ color: GRAY }}>{tm.role}</Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Divider />

      {/* ── AUTH FORM ─────────────────────────────────────────────────────── */}
      <Box id="dept-auth-form" sx={{ bgcolor: INDIGO_LIGHT, py: { xs: 6, md: 10 } }}>
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <GroupsIcon sx={{ fontSize: 48, color: INDIGO, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              Access Your Department Portal
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              Select your hospital and department, then sign in or self-onboard below.
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${INDIGO}33`, overflow: 'hidden', mb: 2 }}>
            {/* hospital + department selectors */}
            <Box sx={{ p: 3, bgcolor: '#fff', borderBottom: '1px solid #E8EDF2' }}>
              {status.message && (
                <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                  {status.message}
                </Alert>
              )}
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    select required label="Hospital" fullWidth
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    helperText="Choose the hospital that owns the department"
                  >
                    {sortedHospitals.map((h) => (
                      <MenuItem key={h.id} value={h.id}>
                        {h.name || h.email || `Hospital ${h.id}`}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    select required label="Department" fullWidth
                    disabled={!hospitalId || loadingDeps}
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    helperText={loadingDeps ? 'Loading departments…' : hospitalId ? 'Choose a department' : 'Select a hospital first'}
                  >
                    {sortedDepartments.map((d) => (
                      <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
            </Box>

            {/* tabs */}
            <Tabs
              value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth"
              sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8EDF2' }}
              TabIndicatorProps={{ style: { backgroundColor: INDIGO, height: 3 } }}
            >
              <Tab label="Sign In" sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: INDIGO } }} />
              <Tab label="Self-Onboard (New Staff)" sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: INDIGO } }} />
            </Tabs>

            {/* ── sign-in tab ── */}
            {tab === 0 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                <Box component="form" onSubmit={handleLogin}>
                  <TextField
                    fullWidth margin="normal" required
                    label="Email Address" name="email" type="email"
                    autoComplete="email" autoFocus
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label="Password" name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword((v) => !v)} edge="end">
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="submit" fullWidth variant="contained" size="large"
                    disabled={!departmentId || submitting}
                    sx={{ mt: 3, mb: 2, bgcolor: INDIGO, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: INDIGO_DARK } }}
                  >
                    {submitting ? <CircularProgress size={22} color="inherit" /> : 'Sign In to Portal'}
                  </Button>
                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                    New to GEO?{' '}
                    <Box component="span" onClick={() => setTab(1)} sx={{ color: INDIGO, fontWeight: 600, cursor: 'pointer' }}>
                      Self-onboard here
                    </Box>
                  </Typography>
                </Box>
              </Box>
            )}

            {/* ── register tab ── */}
            {tab === 1 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                <Box component="form" onSubmit={handleRegister}>
                  <TextField
                    fullWidth margin="normal"
                    label="Your Name (optional)"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label="Email Address" type="email"
                    autoComplete="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    helperText="Minimum 8 characters"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword((v) => !v)} edge="end">
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="submit" fullWidth variant="contained" size="large"
                    disabled={!departmentId || submitting}
                    sx={{ mt: 3, mb: 2, bgcolor: INDIGO, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: INDIGO_DARK } }}
                  >
                    {submitting ? <CircularProgress size={22} color="inherit" /> : 'Create Account & Enter Portal'}
                  </Button>
                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                    Already have credentials?{' '}
                    <Box component="span" onClick={() => setTab(0)} sx={{ color: INDIGO, fontWeight: 600, cursor: 'pointer' }}>
                      Sign in here
                    </Box>
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Button variant="text" sx={{ color: GRAY }} onClick={() => navigate('/')}>
              ← Back to Home
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default DepartmentAccess;
