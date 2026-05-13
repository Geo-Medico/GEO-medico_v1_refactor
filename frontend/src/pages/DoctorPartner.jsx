import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Divider, Avatar, Alert, CircularProgress,
  Tabs, Tab, InputAdornment, IconButton,
  List, ListItem, ListItemIcon, ListItemText,
} from '@mui/material';
import {
  MedicalServices as MedicalServicesIcon,
  LocalHospital as LocalHospitalIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  EventNote as EventNoteIcon,
  Science as ScienceIcon,
  Biotech as BiotechIcon,
  Notifications as NotificationsIcon,
  Timeline as TimelineIcon,
  VideoCall as VideoCallIcon,
  Person as PersonIcon,
  BarChart as BarChartIcon,
  Psychology as PsychologyIcon,
  EditNote as EditNoteIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';

// ── colour palette ────────────────────────────────────────────────────────
const BLUE        = '#1565C0';
const BLUE_DARK   = '#0D47A1';
const BLUE_LIGHT  = '#E3F2FD';
const TEAL        = '#00796B';
const TEAL_LIGHT  = '#E0F2F1';
const NAVY        = '#1A2332';
const GRAY        = '#6B7A8D';
const BG          = '#F7F9FC';
const CORAL       = '#FF6B6B';

// ── specializations dropdown ──────────────────────────────────────────────
const SPECIALIZATIONS = [
  'General Practice / Family Medicine',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology & Obstetrics',
  'Dermatology',
  'Oncology',
  'Psychiatry',
  'Endocrinology',
  'Gastroenterology',
  'Pulmonology',
  'Nephrology',
  'Ophthalmology',
  'ENT (Otolaryngology)',
  'Radiology',
  'Anesthesiology',
  'Emergency Medicine',
  'Other',
];

// ── testimonials (real quotes — not translated) ───────────────────────────
const TESTIMONIALS = [
  {
    name: 'Dr. Priya Sharma',
    role: 'Cardiologist, Apollo Hospital, New Delhi',
    avatar: 'PS',
    quote: 'GEO completely replaced my paper prescription pad. My patients get digital records instantly, lab results arrive right on my dashboard — it reduced my admin time by nearly 60%.',
  },
  {
    name: 'Dr. Arun Menon',
    role: 'General Practitioner, Kochi',
    avatar: 'AM',
    quote: 'The telemedicine feature let me continue serving patients during the monsoon when clinic footfall drops. Appointment management is the smoothest I\'ve seen in 15 years of practice.',
  },
];

export default function DoctorPartner() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { login, register, verifyOtp, googleLogin } = useAuth();

  // tab: 0 = Sign In, 1 = Register
  const [tab, setTab] = useState(0);

  // login form
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // MFA / OTP state
  const [mfaState, setMfaState] = useState({ open: false, token: '', loading: false, error: '' });
  const [otpValue, setOtpValue] = useState('');

  // register form
  const [regForm, setRegForm] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    specialization: '', license_number: '', hpr_id: '', hospital_affiliation: '',
    password: '', confirmPassword: '',
  });
  const [regErrors, setRegErrors] = useState({});
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regSubmitted, setRegSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── translated arrays (inside component so they re-render on lang change) ──
  const WORKFLOW_STEPS = [
    { label: t('dr.step0.label'), icon: <EventNoteIcon sx={{ color: BLUE }} />, description: t('dr.step0.desc') },
    { label: t('dr.step1.label'), icon: <EditNoteIcon sx={{ color: BLUE }} />, description: t('dr.step1.desc') },
    { label: t('dr.step2.label'), icon: <BiotechIcon sx={{ color: TEAL }} />, description: t('dr.step2.desc') },
    { label: t('dr.step3.label'), icon: <BarChartIcon sx={{ color: BLUE }} />, description: t('dr.step3.desc') },
  ];

  const FEATURES = [
    { icon: <EventNoteIcon sx={{ fontSize: 36, color: BLUE }} />, title: t('dr.feat0.title'), desc: t('dr.feat0.desc') },
    { icon: <EditNoteIcon sx={{ fontSize: 36, color: TEAL }} />, title: t('dr.feat1.title'), desc: t('dr.feat1.desc') },
    { icon: <BiotechIcon sx={{ fontSize: 36, color: CORAL }} />, title: t('dr.feat2.title'), desc: t('dr.feat2.desc') },
    { icon: <PsychologyIcon sx={{ fontSize: 36, color: '#6A1B9A' }} />, title: t('dr.feat3.title'), desc: t('dr.feat3.desc') },
    { icon: <TimelineIcon sx={{ fontSize: 36, color: '#2E7D32' }} />, title: t('dr.feat4.title'), desc: t('dr.feat4.desc') },
    { icon: <VideoCallIcon sx={{ fontSize: 36, color: '#E65100' }} />, title: t('dr.feat5.title'), desc: t('dr.feat5.desc') },
  ];

  const ECOSYSTEM = [
    { label: t('dr.eco0'), icon: <PersonIcon />, color: CORAL },
    { label: t('dr.eco1'), icon: <LocalHospitalIcon />, color: TEAL },
    { label: t('dr.eco2'), icon: <ScienceIcon />, color: '#6A1B9A' },
  ];

  // ── handlers ──────────────────────────────────────────────────────────────
  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const result = await login(loginForm.email, loginForm.password, 'doctor');
    setLoginLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else if (result.mfaRequired) {
      setMfaState({ open: true, token: result.mfaToken, loading: false, error: '' });
    } else {
      setLoginError(result.error || t('dr.err.loginFailed'));
    }
  };

  const handleOtpVerify = async () => {
    setMfaState((s) => ({ ...s, loading: true, error: '' }));
    const result = await verifyOtp(mfaState.token, otpValue);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setMfaState((s) => ({ ...s, loading: false, error: result.error }));
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const result = await googleLogin(credentialResponse.credential, 'doctor');
    if (result.success) {
      navigate('/dashboard');
    } else {
      setLoginError(result.error || t('dr.err.googleFailed'));
    }
  };

  const handleRegChange = (e) => {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
    if (regErrors[name]) setRegErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateReg = () => {
    const next = {};
    if (!regForm.first_name.trim())    next.first_name    = t('dr.val.firstName');
    if (!regForm.last_name.trim())     next.last_name     = t('dr.val.lastName');
    if (!regForm.email.trim())         next.email         = t('dr.val.email');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email)) next.email = t('dr.val.emailInvalid');
    if (!regForm.phone.trim())         next.phone         = t('dr.val.phone');
    if (!regForm.specialization)       next.specialization = t('dr.val.specialization');
    if (!regForm.license_number.trim()) next.license_number = t('dr.val.license');
    if (!regForm.password)             next.password      = t('dr.val.password');
    else if (regForm.password.length < 8) next.password   = t('dr.val.passwordLen');
    if (regForm.password !== regForm.confirmPassword) next.confirmPassword = t('dr.val.passwordMatch');
    return next;
  };

  const handleRegSubmit = async (e) => {
    e.preventDefault();
    const v = validateReg();
    if (Object.keys(v).length) { setRegErrors(v); return; }
    setRegLoading(true);
    setRegError('');
    try {
      const payload = {
        role: 'doctor',
        firstName: regForm.first_name,
        lastName: regForm.last_name,
        email: regForm.email,
        password: regForm.password,
        phone: regForm.phone,
        specialization: regForm.specialization,
        licenseNumber: regForm.license_number,
        hprId: regForm.hpr_id || undefined,
        hospitalAffiliation: regForm.hospital_affiliation,
      };
      const result = await register(payload);
      if (result.success) {
        setRegSubmitted(true);
      } else {
        setRegError(result.error || t('dr.err.regFailed'));
      }
    } catch {
      setRegError(t('dr.err.regFailed'));
    } finally {
      setRegLoading(false);
    }
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${BLUE_DARK} 0%, ${BLUE} 55%, ${TEAL} 100%)`,
          color: '#fff',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label={t('dr.hero.tag')}
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                {t('dr.hero.title')}
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                {t('dr.hero.sub')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => document.getElementById('doctor-auth-form')?.scrollIntoView({ behavior: 'smooth' })}
                  sx={{ bgcolor: '#fff', color: BLUE_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: BLUE_LIGHT } }}
                >
                  {t('dr.hero.cta')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => { setTab(0); document.getElementById('doctor-auth-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('dr.hero.signin')}
                </Button>
              </Box>
            </Grid>

            {/* stats panel */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '2 min',  label: t('dr.hero.stat0') },
                  { value: '100%',   label: t('dr.hero.stat1') },
                  { value: '24/7',   label: t('dr.hero.stat2') },
                  { value: 'Zero',   label: t('dr.hero.stat3') },
                ].map((s) => (
                  <Grid item xs={6} key={s.label}>
                    <Paper
                      elevation={0}
                      sx={{ bgcolor: 'rgba(255,255,255,0.12)', p: 2.5, borderRadius: 3, textAlign: 'center', backdropFilter: 'blur(4px)' }}
                    >
                      <Typography variant="h3" sx={{ fontWeight: 800, color: '#fff', fontSize: '2rem' }}>{s.value}</Typography>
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
          {t('dr.workflow.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('dr.workflow.sub')}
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
                          bgcolor: BLUE_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${BLUE}`,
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

          {/* day-in-the-life visual */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${BLUE_LIGHT}`, bgcolor: '#fff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                {t('dr.day.title')}
              </Typography>
              {[
                { time: '08:30', action: t('dr.day.s1.action'), detail: t('dr.day.s1.detail'), color: BLUE },
                { time: '09:00', action: t('dr.day.s2.action'), detail: t('dr.day.s2.detail'), color: TEAL },
                { time: '11:15', action: t('dr.day.s3.action'), detail: t('dr.day.s3.detail'), color: '#6A1B9A' },
                { time: '13:00', action: t('dr.day.s4.action'), detail: t('dr.day.s4.detail'), color: '#E65100' },
                { time: '17:30', action: t('dr.day.s5.action'), detail: t('dr.day.s5.detail'), color: '#2E7D32' },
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
            {t('dr.features.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('dr.features.sub')}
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
          {t('dr.ecosystem.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('dr.ecosystem.sub')}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
          {/* sources */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
            {ECOSYSTEM.map((e) => (
              <Paper
                key={e.label} elevation={0}
                sx={{ p: 2, borderRadius: 2, border: `2px solid ${e.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 170 }, width: { xs: '100%', sm: 'auto' } }}
              >
                <Box sx={{ color: e.color }}>{e.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
              </Paper>
            ))}
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('dr.ecosystem.sends')}</Typography>
          </Box>

          {/* doctor hub */}
          <Paper
            elevation={0}
            sx={{
              p: 3, borderRadius: 3,
              background: `linear-gradient(135deg, ${BLUE_LIGHT}, #BBDEFB)`,
              border: `2px solid ${BLUE}`,
              textAlign: 'center', minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' },
            }}
          >
            <MedicalServicesIcon sx={{ fontSize: 40, color: BLUE, mb: 0.5 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: BLUE_DARK }}>
              {t('dr.ecosystem.yourDashboard')}
            </Typography>
          </Paper>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('dr.ecosystem.delivers')}</Typography>
          </Box>

          {/* destinations */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
            {[
              { label: t('dr.ecosystem.dest0'), icon: <PersonIcon />, color: CORAL },
              { label: t('dr.ecosystem.dest1'), icon: <ScienceIcon />, color: '#6A1B9A' },
            ].map((d) => (
              <Paper
                key={d.label} elevation={0}
                sx={{ p: 2, borderRadius: 2, border: `2px solid ${d.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 170 }, width: { xs: '100%', sm: 'auto' } }}
              >
                <Box sx={{ color: d.color }}>{d.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{d.label}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap', mt: 4 }}>
          {['FHIR R4', 'HL7 Compatible', 'REST API', 'Telemedicine', 'AI-Assisted Notes', 'Secure Messaging'].map((tag) => (
            <Chip key={tag} label={tag} size="small" sx={{ bgcolor: BLUE_LIGHT, color: BLUE_DARK, fontWeight: 600 }} />
          ))}
        </Box>
      </Container>

      <Divider />

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          {t('dr.trusted')}
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS.map((tm) => (
            <Grid item xs={12} sm={6} key={tm.name}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{tm.quote}"
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: BLUE, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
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
      <Box id="doctor-auth-form" sx={{ bgcolor: BLUE_LIGHT, py: { xs: 6, md: 10 } }}>
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <MedicalServicesIcon sx={{ fontSize: 48, color: BLUE, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              {t('dr.form.title')}
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              {t('dr.form.sub')}
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${BLUE}33`, overflow: 'hidden' }}>
            {/* tabs */}
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="fullWidth"
              sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8EDF2' }}
              TabIndicatorProps={{ style: { backgroundColor: BLUE, height: 3 } }}
            >
              <Tab label={t('dr.form.tabSignin')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: BLUE } }} />
              <Tab label={t('dr.form.tabRegister')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: BLUE } }} />
            </Tabs>

            {/* ── Sign In Tab ── */}
            {tab === 0 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}
                <Box component="form" onSubmit={handleLoginSubmit}>
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dr.form.email')} name="email" type="email"
                    autoComplete="email" autoFocus
                    value={loginForm.email} onChange={handleLoginChange}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label={t('dr.form.password')} name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginForm.password} onChange={handleLoginChange}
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
                    disabled={loginLoading}
                    sx={{ mt: 3, mb: 2, bgcolor: BLUE, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: BLUE_DARK } }}
                  >
                    {loginLoading ? <CircularProgress size={22} color="inherit" /> : t('dr.form.signinBtn')}
                  </Button>
                </Box>

                {/* Google SSO */}
                {import.meta.env.VITE_GOOGLE_CLIENT_ID && import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'REPLACE_WITH_YOUR_GOOGLE_CLIENT_ID' && (
                  <Box sx={{ mt: 1, mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <Box sx={{ flex: 1, height: 1, bgcolor: '#e0e0e0' }} />
                      <Typography variant="caption" color="text.secondary">OR</Typography>
                      <Box sx={{ flex: 1, height: 1, bgcolor: '#e0e0e0' }} />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => setLoginError('Google sign-in failed. Please try again.')}
                        text="signin_with"
                        shape="rectangular"
                        width="400"
                      />
                    </Box>
                  </Box>
                )}

                <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                  {t('dr.form.noAccount')}{' '}
                  <Box component="span" onClick={() => setTab(1)} sx={{ color: BLUE, fontWeight: 600, cursor: 'pointer' }}>
                    {t('dr.form.registerLink')}
                  </Box>
                </Typography>

                {/* OTP Verification Panel */}
                {mfaState.open && (
                  <Box sx={{ mt: 3, p: 3, borderRadius: 3, border: '1px solid #e0e0e0', bgcolor: '#f0f4ff' }}>
                    <Typography variant="subtitle1" fontWeight={700} mb={1} color={BLUE}>
                      {t('dr.mfa.title')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                      {t('dr.mfa.sent')}
                    </Typography>
                    {mfaState.error && <Alert severity="error" sx={{ mb: 1.5 }}>{mfaState.error}</Alert>}
                    <TextField
                      fullWidth
                      label={t('dr.mfa.code')}
                      value={otpValue}
                      onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputProps={{ maxLength: 6, inputMode: 'numeric', style: { fontSize: 28, letterSpacing: 8, textAlign: 'center' } }}
                      sx={{ mb: 2 }}
                    />
                    <Button
                      fullWidth variant="contained" size="large"
                      disabled={otpValue.length !== 6 || mfaState.loading}
                      onClick={handleOtpVerify}
                      sx={{ bgcolor: BLUE, fontWeight: 700, '&:hover': { bgcolor: BLUE_DARK } }}
                    >
                      {mfaState.loading ? <CircularProgress size={22} color="inherit" /> : t('dr.mfa.verify')}
                    </Button>
                    <Button
                      fullWidth size="small" sx={{ mt: 1, color: GRAY }}
                      onClick={() => { setMfaState({ open: false, token: '', loading: false, error: '' }); setOtpValue(''); }}
                    >
                      {t('dr.mfa.back')}
                    </Button>
                  </Box>
                )}
              </Box>
            )}

            {/* ── Register Tab ── */}
            {tab === 1 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                {regSubmitted ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <CheckCircleIcon sx={{ fontSize: 64, color: TEAL, mb: 2 }} />
                    <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                      {t('dr.form.success.title')}
                    </Typography>
                    <Typography variant="body1" sx={{ color: GRAY, mb: 3 }}>
                      {t('dr.form.success.sub')}
                    </Typography>
                    <Button
                      variant="outlined"
                      onClick={() => navigate('/')}
                      sx={{ borderColor: BLUE, color: BLUE }}
                    >
                      {t('dr.form.backHome')}
                    </Button>
                  </Box>
                ) : (
                  <>
                    {regError && <Alert severity="error" sx={{ mb: 2 }}>{regError}</Alert>}
                    <Box component="form" onSubmit={handleRegSubmit}>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.firstName')} name="first_name"
                            value={regForm.first_name} onChange={handleRegChange}
                            error={!!regErrors.first_name} helperText={regErrors.first_name}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.lastName')} name="last_name"
                            value={regForm.last_name} onChange={handleRegChange}
                            error={!!regErrors.last_name} helperText={regErrors.last_name}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.email')} name="email" type="email"
                            value={regForm.email} onChange={handleRegChange}
                            error={!!regErrors.email} helperText={regErrors.email}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.phone')} name="phone"
                            value={regForm.phone} onChange={handleRegChange}
                            error={!!regErrors.phone} helperText={regErrors.phone}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            select fullWidth required
                            label={t('dr.form.specialization')} name="specialization"
                            value={regForm.specialization} onChange={handleRegChange}
                            error={!!regErrors.specialization} helperText={regErrors.specialization}
                          >
                            {SPECIALIZATIONS.map((s) => (
                              <MenuItem key={s} value={s}>{s}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.license')} name="license_number"
                            value={regForm.license_number} onChange={handleRegChange}
                            error={!!regErrors.license_number} helperText={regErrors.license_number}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label={t('dr.form.hprId')}
                            name="hpr_id"
                            value={regForm.hpr_id} onChange={handleRegChange}
                            placeholder={t('dr.form.hprIdPlaceholder')}
                            helperText={t('dr.form.hprIdHint')}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label={t('dr.form.hospital')} name="hospital_affiliation"
                            value={regForm.hospital_affiliation} onChange={handleRegChange}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.password')} name="password"
                            type={showPassword ? 'text' : 'password'}
                            value={regForm.password} onChange={handleRegChange}
                            error={!!regErrors.password}
                            helperText={regErrors.password || t('dr.form.passwordHint')}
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
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('dr.form.confirm')} name="confirmPassword"
                            type="password"
                            value={regForm.confirmPassword} onChange={handleRegChange}
                            error={!!regErrors.confirmPassword} helperText={regErrors.confirmPassword}
                          />
                        </Grid>
                      </Grid>
                      <Button
                        type="submit" fullWidth variant="contained" size="large"
                        disabled={regLoading}
                        sx={{ mt: 3, mb: 2, bgcolor: BLUE, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: BLUE_DARK } }}
                      >
                        {regLoading ? <CircularProgress size={22} color="inherit" /> : t('dr.form.submit')}
                      </Button>
                      <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                        {t('dr.form.alreadyReg')}{' '}
                        <Box component="span" onClick={() => setTab(0)} sx={{ color: BLUE, fontWeight: 600, cursor: 'pointer' }}>
                          {t('dr.form.signinLink')}
                        </Box>
                      </Typography>
                    </Box>
                  </>
                )}
              </Box>
            )}
          </Paper>
        </Container>
      </Box>
    </Box>
  );
}
