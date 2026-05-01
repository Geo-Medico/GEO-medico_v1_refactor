import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Divider, Avatar, Alert, CircularProgress,
  Tabs, Tab, InputAdornment, IconButton,
} from '@mui/material';
import {
  FavoriteOutlined as FavoriteIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  CalendarMonth as CalendarIcon,
  Description as DescriptionIcon,
  Biotech as BiotechIcon,
  Timeline as TimelineIcon,
  VideoCall as VideoCallIcon,
  Lock as LockIcon,
  LocalHospital as LocalHospitalIcon,
  Person as PersonIcon,
  Science as ScienceIcon,
  MedicalInformation as MedicalInfoIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';

// ── colour palette ────────────────────────────────────────────────────────
const GREEN       = '#2E7D32';
const GREEN_DARK  = '#1B5E20';
const GREEN_LIGHT = '#E8F5E9';
const TEAL        = '#00796B';
const TEAL_LIGHT  = '#E0F2F1';
const NAVY        = '#1A2332';
const GRAY        = '#6B7A8D';
const BG          = '#F7F9FC';
const CORAL       = '#FF6B6B';
const PURPLE      = '#6A1B9A';
const AMBER       = '#E65100';

// ── testimonials ──────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Ritu Mehta',
    role: 'Patient, Bangalore',
    avatar: 'RM',
    quote: 'I used to lose my paper prescriptions constantly. Now everything is in the app — my cardiologist\'s notes, my lab reports, follow-up reminders. GEO has genuinely changed how I manage my health.',
  },
  {
    name: 'Anand Krishnan',
    role: 'Caregiver, Chennai',
    avatar: 'AK',
    quote: 'My mother is 75 and recovering from surgery. I can see all her test results and prescriptions in real-time. GEO gave our whole family peace of mind during a very stressful time.',
  },
];

const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

export default function PatientPartner() {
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
    date_of_birth: '', gender: '', password: '', confirmPassword: '',
  });
  const [regErrors, setRegErrors] = useState({});
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regSubmitted, setRegSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── translated arrays (inside component to re-render on lang change) ─────
  const WORKFLOW_STEPS = [
    { label: t('pt.step0.label'), icon: <PersonIcon sx={{ color: GREEN }} />, description: t('pt.step0.desc') },
    { label: t('pt.step1.label'), icon: <CalendarIcon sx={{ color: GREEN }} />, description: t('pt.step1.desc') },
    { label: t('pt.step2.label'), icon: <DescriptionIcon sx={{ color: TEAL }} />, description: t('pt.step2.desc') },
    { label: t('pt.step3.label'), icon: <TimelineIcon sx={{ color: GREEN }} />, description: t('pt.step3.desc') },
  ];

  const FEATURES = [
    { icon: <CalendarIcon sx={{ fontSize: 36, color: GREEN }} />,      title: t('pt.feat0.title'), desc: t('pt.feat0.desc') },
    { icon: <DescriptionIcon sx={{ fontSize: 36, color: TEAL }} />,    title: t('pt.feat1.title'), desc: t('pt.feat1.desc') },
    { icon: <BiotechIcon sx={{ fontSize: 36, color: CORAL }} />,       title: t('pt.feat2.title'), desc: t('pt.feat2.desc') },
    { icon: <TimelineIcon sx={{ fontSize: 36, color: PURPLE }} />,     title: t('pt.feat3.title'), desc: t('pt.feat3.desc') },
    { icon: <VideoCallIcon sx={{ fontSize: 36, color: AMBER }} />,     title: t('pt.feat4.title'), desc: t('pt.feat4.desc') },
    { icon: <LockIcon sx={{ fontSize: 36, color: '#2E7D32' }} />,      title: t('pt.feat5.title'), desc: t('pt.feat5.desc') },
  ];

  const ECOSYSTEM = [
    { label: t('pt.eco0'), icon: <LocalHospitalIcon />, color: TEAL },
    { label: t('pt.eco1'), icon: <PersonIcon />,        color: GREEN },
    { label: t('pt.eco2'), icon: <ScienceIcon />,       color: PURPLE },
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
    const result = await login(loginForm.email, loginForm.password, 'patient');
    setLoginLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else if (result.mfaRequired) {
      setMfaState({ open: true, token: result.mfaToken, loading: false, error: '' });
    } else {
      setLoginError(result.error || 'Login failed. Please try again.');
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
    const result = await googleLogin(credentialResponse.credential, 'patient');
    if (result.success) {
      navigate(`/patient/${result.user.id}/dashboard`);
    } else {
      setLoginError(result.error || 'Google login failed.');
    }
  };

  const handleRegChange = (e) => {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
    if (regErrors[name]) setRegErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateReg = () => {
    const next = {};
    if (!regForm.first_name.trim())  next.first_name  = 'First name is required.';
    if (!regForm.last_name.trim())   next.last_name   = 'Last name is required.';
    if (!regForm.email.trim())       next.email       = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email)) next.email = 'Enter a valid email.';
    if (!regForm.phone.trim())       next.phone       = 'Phone is required.';
    if (!regForm.password)           next.password    = 'Password is required.';
    else if (regForm.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (regForm.password !== regForm.confirmPassword) next.confirmPassword = 'Passwords do not match.';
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
        role: 'patient',
        firstName: regForm.first_name,
        lastName: regForm.last_name,
        email: regForm.email,
        password: regForm.password,
        phone: regForm.phone,
        dateOfBirth: regForm.date_of_birth,
        gender: regForm.gender,
      };
      const result = await register(payload);
      if (result.success) {
        setRegSubmitted(true);
      } else {
        setRegError(result.error || 'Registration failed. Please try again.');
      }
    } catch {
      setRegError('Registration failed. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  const scrollToForm = (tabIndex = 1) => {
    setTab(tabIndex);
    setTimeout(() => document.getElementById('patient-auth-form')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${GREEN_DARK} 0%, ${GREEN} 55%, ${TEAL} 100%)`,
          color: '#fff',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label={t('pt.hero.tag')}
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                {t('pt.hero.title')}
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                {t('pt.hero.sub')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => scrollToForm(1)}
                  sx={{ bgcolor: '#fff', color: GREEN_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: GREEN_LIGHT } }}
                >
                  {t('pt.hero.cta')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => scrollToForm(0)}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('pt.hero.signin')}
                </Button>
              </Box>
            </Grid>

            {/* stats panel */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '5 min',  label: t('pt.hero.stat0') },
                  { value: '100%',   label: t('pt.hero.stat1') },
                  { value: '24/7',   label: t('pt.hero.stat2') },
                  { value: 'Zero',   label: t('pt.hero.stat3') },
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
          {t('pt.workflow.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('pt.workflow.sub')}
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
                          bgcolor: GREEN_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${GREEN}`,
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

          {/* day-in-the-life card */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${GREEN_LIGHT}`, bgcolor: '#fff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                {t('pt.day.title')}
              </Typography>
              {[
                { time: '09:00', action: t('pt.day.s1.action'), detail: t('pt.day.s1.detail'), color: GREEN },
                { time: '09:05', action: t('pt.day.s2.action'), detail: t('pt.day.s2.detail'), color: TEAL },
                { time: '14:00', action: t('pt.day.s3.action'), detail: t('pt.day.s3.detail'), color: PURPLE },
                { time: '14:10', action: t('pt.day.s4.action'), detail: t('pt.day.s4.detail'), color: AMBER },
                { time: '15:30', action: t('pt.day.s5.action'), detail: t('pt.day.s5.detail'), color: CORAL },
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
            {t('pt.features.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('pt.features.sub')}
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
          {t('pt.ecosystem.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('pt.ecosystem.sub')}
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
            <Typography variant="caption" sx={{ color: GRAY }}>{t('pt.ecosystem.sends')}</Typography>
          </Box>

          {/* patient hub */}
          <Paper
            elevation={0}
            sx={{
              p: 3, borderRadius: 3,
              background: `linear-gradient(135deg, ${GREEN_LIGHT}, #C8E6C9)`,
              border: `2px solid ${GREEN}`,
              textAlign: 'center', minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' },
            }}
          >
            <FavoriteIcon sx={{ fontSize: 40, color: GREEN, mb: 0.5 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: GREEN_DARK }}>
              {t('pt.ecosystem.yourDashboard')}
            </Typography>
          </Paper>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('pt.ecosystem.delivers')}</Typography>
          </Box>

          {/* destinations */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
            {[
              { label: t('pt.ecosystem.dest0'), icon: <DescriptionIcon />, color: TEAL },
              { label: t('pt.ecosystem.dest1'), icon: <BiotechIcon />,     color: CORAL },
              { label: t('pt.ecosystem.dest2'), icon: <CalendarIcon />,    color: GREEN },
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
          {['Free for Patients', 'ABDM Ready', 'Encrypted Records', 'Instant Prescriptions', 'Video Consult', 'Hindi & 11 Languages'].map((tag) => (
            <Chip key={tag} label={tag} size="small" sx={{ bgcolor: GREEN_LIGHT, color: GREEN_DARK, fontWeight: 600 }} />
          ))}
        </Box>
      </Container>

      <Divider />

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          {t('pt.trusted')}
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS.map((tm) => (
            <Grid item xs={12} sm={6} key={tm.name}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{tm.quote}"
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: GREEN, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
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
      <Box id="patient-auth-form" sx={{ bgcolor: GREEN_LIGHT, py: { xs: 6, md: 10 } }}>
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <FavoriteIcon sx={{ fontSize: 48, color: GREEN, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              {t('pt.form.title')}
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              {t('pt.form.sub')}
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${GREEN}33`, overflow: 'hidden' }}>
            {/* tabs */}
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="fullWidth"
              sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8EDF2' }}
              TabIndicatorProps={{ style: { backgroundColor: GREEN, height: 3 } }}
            >
              <Tab label={t('pt.form.tabSignin')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: GREEN } }} />
              <Tab label={t('pt.form.tabRegister')} sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { color: GREEN } }} />
            </Tabs>

            {/* ── Sign In Tab ── */}
            {tab === 0 && (
              <Box sx={{ p: 4, bgcolor: '#fff' }}>
                {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}
                <Box component="form" onSubmit={handleLoginSubmit}>
                  <TextField
                    fullWidth margin="normal" required
                    label={t('pt.form.email')} name="email" type="email"
                    autoComplete="email" autoFocus
                    value={loginForm.email} onChange={handleLoginChange}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label={t('pt.form.password')} name="password"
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
                    sx={{ mt: 3, mb: 2, bgcolor: GREEN, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: GREEN_DARK } }}
                  >
                    {loginLoading ? <CircularProgress size={22} color="inherit" /> : t('pt.form.signinBtn')}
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
                  {t('pt.form.noAccount')}{' '}
                  <Box component="span" onClick={() => setTab(1)} sx={{ color: GREEN, fontWeight: 600, cursor: 'pointer' }}>
                    {t('pt.form.registerLink')}
                  </Box>
                </Typography>

                {/* OTP Verification Dialog */}
                {mfaState.open && (
                  <Box sx={{ mt: 3, p: 3, borderRadius: 3, border: '1px solid #e0e0e0', bgcolor: '#fafff8' }}>
                    <Typography variant="subtitle1" fontWeight={700} mb={1} color={GREEN}>
                      Enter Verification Code
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                      A 6-digit code was sent to your email. Enter it below to complete sign-in.
                    </Typography>
                    {mfaState.error && <Alert severity="error" sx={{ mb: 1.5 }}>{mfaState.error}</Alert>}
                    <TextField
                      fullWidth
                      label="6-digit code"
                      value={otpValue}
                      onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputProps={{ maxLength: 6, inputMode: 'numeric', style: { fontSize: 28, letterSpacing: 8, textAlign: 'center' } }}
                      sx={{ mb: 2 }}
                    />
                    <Button
                      fullWidth variant="contained" size="large"
                      disabled={otpValue.length !== 6 || mfaState.loading}
                      onClick={handleOtpVerify}
                      sx={{ bgcolor: GREEN, fontWeight: 700, '&:hover': { bgcolor: GREEN_DARK } }}
                    >
                      {mfaState.loading ? <CircularProgress size={22} color="inherit" /> : 'Verify & Sign In'}
                    </Button>
                    <Button
                      fullWidth size="small" sx={{ mt: 1, color: GRAY }}
                      onClick={() => { setMfaState({ open: false, token: '', loading: false, error: '' }); setOtpValue(''); }}
                    >
                      Back to Login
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
                    <CheckCircleIcon sx={{ fontSize: 64, color: GREEN, mb: 2 }} />
                    <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                      {t('pt.form.success.title')}
                    </Typography>
                    <Typography variant="body1" sx={{ color: GRAY, mb: 3 }}>
                      {t('pt.form.success.sub')}
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={() => navigate('/login')}
                      sx={{ bgcolor: GREEN, mr: 1, '&:hover': { bgcolor: GREEN_DARK } }}
                    >
                      {t('pt.form.signinBtn')}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => navigate('/')}
                      sx={{ borderColor: GREEN, color: GREEN }}
                    >
                      {t('pt.form.backHome')}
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
                            label={t('pt.form.firstName')} name="first_name"
                            value={regForm.first_name} onChange={handleRegChange}
                            error={!!regErrors.first_name} helperText={regErrors.first_name}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            fullWidth required
                            label={t('pt.form.lastName')} name="last_name"
                            value={regForm.last_name} onChange={handleRegChange}
                            error={!!regErrors.last_name} helperText={regErrors.last_name}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('pt.form.email')} name="email" type="email"
                            value={regForm.email} onChange={handleRegChange}
                            error={!!regErrors.email} helperText={regErrors.email}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('pt.form.phone')} name="phone"
                            value={regForm.phone} onChange={handleRegChange}
                            error={!!regErrors.phone} helperText={regErrors.phone}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            label={t('pt.form.dob')} name="date_of_birth"
                            type="date"
                            value={regForm.date_of_birth} onChange={handleRegChange}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            select fullWidth
                            label={t('pt.form.gender')} name="gender"
                            value={regForm.gender} onChange={handleRegChange}
                          >
                            {GENDERS.map((g) => (
                              <MenuItem key={g} value={g}>{g}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            fullWidth required
                            label={t('pt.form.password')} name="password"
                            type={showPassword ? 'text' : 'password'}
                            value={regForm.password} onChange={handleRegChange}
                            error={!!regErrors.password}
                            helperText={regErrors.password || t('pt.form.passwordHint')}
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
                            label={t('pt.form.confirm')} name="confirmPassword"
                            type="password"
                            value={regForm.confirmPassword} onChange={handleRegChange}
                            error={!!regErrors.confirmPassword} helperText={regErrors.confirmPassword}
                          />
                        </Grid>
                      </Grid>
                      <Button
                        type="submit" fullWidth variant="contained" size="large"
                        disabled={regLoading}
                        sx={{ mt: 3, mb: 2, bgcolor: GREEN, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: GREEN_DARK } }}
                      >
                        {regLoading ? <CircularProgress size={22} color="inherit" /> : t('pt.form.submit')}
                      </Button>
                      <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                        {t('pt.form.alreadyReg')}{' '}
                        <Box component="span" onClick={() => setTab(0)} sx={{ color: GREEN, fontWeight: 600, cursor: 'pointer' }}>
                          {t('pt.form.signinLink')}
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
