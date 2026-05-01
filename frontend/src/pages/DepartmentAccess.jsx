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
import { useTranslation } from 'react-i18next';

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

// static avatars/names stay hardcoded
const TESTIMONIALS_META = [
  { name: 'Sr. Meena Pillai', role: 'Head Nurse, Cardiology Dept — Amrita Hospital, Kochi', avatar: 'MP', quoteKey: 'dept.tm0.quote' },
  { name: 'Ramesh Nair',      role: 'Front Desk Coordinator, Orthopedics — Manipal Hospital', avatar: 'RN', quoteKey: 'dept.tm1.quote' },
];

const DepartmentAccess = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const WORKFLOW_STEPS = [
    { label: t('dept.step0.label'), icon: <LocalHospitalIcon sx={{ color: INDIGO }} />, description: t('dept.step0.desc') },
    { label: t('dept.step1.label'), icon: <SecurityIcon sx={{ color: INDIGO }} />,      description: t('dept.step1.desc') },
    { label: t('dept.step2.label'), icon: <EventNoteIcon sx={{ color: TEAL }} />,       description: t('dept.step2.desc') },
    { label: t('dept.step3.label'), icon: <AssignmentIcon sx={{ color: INDIGO }} />,    description: t('dept.step3.desc') },
  ];

  const FEATURES = [
    { icon: <EventNoteIcon sx={{ fontSize: 36, color: INDIGO }} />,    title: t('dept.feat0.title'), desc: t('dept.feat0.desc') },
    { icon: <BedIcon sx={{ fontSize: 36, color: TEAL }} />,            title: t('dept.feat1.title'), desc: t('dept.feat1.desc') },
    { icon: <NotificationsIcon sx={{ fontSize: 36, color: CORAL }} />, title: t('dept.feat2.title'), desc: t('dept.feat2.desc') },
    { icon: <AssignmentIcon sx={{ fontSize: 36, color: PURPLE }} />,   title: t('dept.feat3.title'), desc: t('dept.feat3.desc') },
    { icon: <ScheduleIcon sx={{ fontSize: 36, color: AMBER }} />,      title: t('dept.feat4.title'), desc: t('dept.feat4.desc') },
    { icon: <DashboardIcon sx={{ fontSize: 36, color: '#2E7D32' }} />, title: t('dept.feat5.title'), desc: t('dept.feat5.desc') },
  ];

  const SHIFT_ITEMS = [
    { time: '07:00', action: t('dept.shift0.action'), detail: t('dept.shift0.detail'), color: INDIGO },
    { time: '07:05', action: t('dept.shift1.action'), detail: t('dept.shift1.detail'), color: TEAL },
    { time: '07:30', action: t('dept.shift2.action'), detail: t('dept.shift2.detail'), color: PURPLE },
    { time: '09:00', action: t('dept.shift3.action'), detail: t('dept.shift3.detail'), color: AMBER },
    { time: '14:30', action: t('dept.shift4.action'), detail: t('dept.shift4.detail'), color: '#2E7D32' },
  ];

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
                label={t('dept.hero.tag')}
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                {t('dept.hero.title')}
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                {t('dept.hero.sub')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => { setTab(1); document.getElementById('dept-auth-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ bgcolor: '#fff', color: INDIGO_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: INDIGO_LIGHT } }}
                >
                  {t('dept.hero.cta')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => { setTab(0); document.getElementById('dept-auth-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('dept.hero.signin')}
                </Button>
              </Box>
            </Grid>

            {/* stats */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: t('dept.stat0.value'), label: t('dept.stat0.label') },
                  { value: t('dept.stat1.value'), label: t('dept.stat1.label') },
                  { value: t('dept.stat2.value'), label: t('dept.stat2.label') },
                  { value: t('dept.stat3.value'), label: t('dept.stat3.label') },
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
          {t('dept.workflow.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('dept.workflow.sub')}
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
                {t('dept.shiftCard.title')}
              </Typography>
              {SHIFT_ITEMS.map((item) => (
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
            {t('dept.features.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('dept.features.sub')}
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
          {t('dept.eco.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('dept.eco.sub')}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 2 }}>
          {/* sources */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: t('dept.eco.src0'), icon: <MedicalServicesIcon />, color: TEAL },
              { label: t('dept.eco.src1'), icon: <ApartmentIcon />,       color: INDIGO },
              { label: t('dept.eco.src2'), icon: <PersonIcon />,          color: CORAL },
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
            <Typography variant="caption" sx={{ color: GRAY }}>{t('dept.eco.feedsInto')}</Typography>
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
              {t('dept.eco.hub')}
            </Typography>
          </Paper>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 1 }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32 }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('dept.eco.delivers')}</Typography>
          </Box>

          {/* outputs */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: t('dept.eco.dest0'), icon: <EventNoteIcon />,     color: INDIGO },
              { label: t('dept.eco.dest1'), icon: <BedIcon />,           color: TEAL },
              { label: t('dept.eco.dest2'), icon: <NotificationsIcon />, color: PURPLE },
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
          {t('dept.trusted')}
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS_META.map((tm) => (
            <Grid item xs={12} sm={6} key={tm.name}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{t(tm.quoteKey)}"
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
              {t('dept.form.title')}
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              {t('dept.form.sub')}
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
                    helperText={t('dept.form.hospHint')}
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
                    helperText={loadingDeps ? t('dept.form.loadingDepts') : hospitalId ? t('dept.form.deptHint') : t('dept.form.deptFirst')}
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
              <Tab label={t('dept.form.tabSignin')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: INDIGO } }} />
              <Tab label={t('dept.form.tabRegister')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: INDIGO } }} />
            </Tabs>

            {/* ── sign-in tab ── */}
            {tab === 0 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                <Box component="form" onSubmit={handleLogin}>
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dept.form.email')} name="email" type="email"
                    autoComplete="email" autoFocus
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dept.form.password')} name="password"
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
                    {submitting ? <CircularProgress size={22} color="inherit" /> : t('dept.form.signinBtn')}
                  </Button>
                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                    {t('dept.form.noAccount')}{' '}
                    <Box component="span" onClick={() => setTab(1)} sx={{ color: INDIGO, fontWeight: 600, cursor: 'pointer' }}>
                      {t('dept.form.onboardLink')}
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
                    label={t('dept.form.name')}
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dept.form.email')} type="email"
                    autoComplete="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dept.form.password')}
                    type={showPassword ? 'text' : 'password'}
                    helperText={t('dept.form.passwordHint')}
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
                    {submitting ? <CircularProgress size={22} color="inherit" /> : t('dept.form.submit')}
                  </Button>
                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                    {t('dept.form.haveCredentials')}{' '}
                    <Box component="span" onClick={() => setTab(0)} sx={{ color: INDIGO, fontWeight: 600, cursor: 'pointer' }}>
                      {t('dept.form.signinLink')}
                    </Box>
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Button variant="text" sx={{ color: GRAY }} onClick={() => navigate('/')}>
              {t('dept.form.backHome')}
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default DepartmentAccess;
