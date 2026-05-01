import React, { useState, useMemo } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Box, Button, Chip, CircularProgress, Container, Divider,
  Grid, InputAdornment, IconButton, Paper, Step, StepContent,
  StepLabel, Stepper, Tab, Tabs, Typography, Avatar, Alert,
} from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import {
  ArrowForward as ArrowForwardIcon,
  Apartment as ApartmentIcon,
  Biotech as BiotechIcon,
  CalendarMonth as CalendarIcon,
  CheckCircle as CheckCircleIcon,
  Dashboard as DashboardIcon,
  Groups as GroupsIcon,
  LocalHospital as LocalHospitalIcon,
  MedicalServices as MedicalServicesIcon,
  Person as PersonIcon,
  Science as ScienceIcon,
  Security as SecurityIcon,
  Translate as TranslateIcon,
  VideoCall as VideoCallIcon,
  Visibility,
  VisibilityOff,
  AirportShuttle as AirportShuttleIcon,
} from '@mui/icons-material';
import { TextField as MuiTextField } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import PersonaRouterBot from '../components/PersonaRouterBot';
import { useTranslation } from 'react-i18next';
import DoctorPartner from './DoctorPartner';
import PatientPartner from './PatientPartner';
import LabPartner from './LabPartner';
import TransportationPartner from './TransportationPartner';

// ── colour palette ───────────────────────────────────────────────────────
const TEAL       = '#0D6E7A';
const TEAL_DARK  = '#094F58';
const TEAL_LIGHT = '#E0F4F6';
const BLUE       = '#1E4D8C';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';
const CORAL      = '#4A4FA8';
const PURPLE     = '#1E7A4A';
const AMBER      = '#5C5EA6';
const GREEN      = '#3B6EA5';

const Login = () => {
  const [botOpen, setBotOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaState, setMfaState] = useState({ open: false, mfaToken: '', maskedPhone: null, error: '', loading: false });
  const [otpValue, setOtpValue] = useState('');
  const { login, verifyOtp, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const persona = useMemo(() => searchParams.get('persona') || '', [searchParams]);
  const { t } = useTranslation();

  // ── translated static data ──────────────────────────────────────────────────
  const PERSONAS = [
    {
      label: t('login.persona.patient.label'),
      icon: <PersonIcon sx={{ fontSize: 32 }} />,
      color: GREEN,
      desc: t('login.persona.patient.desc'),
      href: '/login?persona=patient',
      cta: t('login.persona.patient.cta'),
    },
    {
      label: t('login.persona.doctor.label'),
      icon: <MedicalServicesIcon sx={{ fontSize: 32 }} />,
      color: BLUE,
      desc: t('login.persona.doctor.desc'),
      href: '/login?persona=doctor',
      cta: t('login.persona.doctor.cta'),
    },
    {
      label: t('login.persona.hospital.label'),
      icon: <LocalHospitalIcon sx={{ fontSize: 32 }} />,
      color: TEAL,
      desc: t('login.persona.hospital.desc'),
      href: '/hospital-partner',
      cta: t('login.persona.hospital.cta'),
    },
    {
      label: t('login.persona.lab.label'),
      icon: <BiotechIcon sx={{ fontSize: 32 }} />,
      color: PURPLE,
      desc: t('login.persona.lab.desc'),
      href: '/lab-partner',
      cta: t('login.persona.lab.cta'),
    },
    {
      label: t('login.persona.dept.label'),
      icon: <GroupsIcon sx={{ fontSize: 32 }} />,
      color: AMBER,
      desc: t('login.persona.dept.desc'),
      href: '/department/access',
      cta: t('login.persona.dept.cta'),
    },
    {
      label: 'Transportation',
      icon: <AirportShuttleIcon sx={{ fontSize: 32 }} />,
      color: '#C62828',
      desc: 'Ambulance dispatch, live fleet tracking, and driver management for medical transport teams.',
      href: '/transportation-partner',
      cta: 'Access Transport Portal →',
    },
  ];

  const WORKFLOW_STEPS = [
    {
      label: t('login.step.role.label'),
      icon: <PersonIcon sx={{ color: TEAL }} />,
      description: t('login.step.role.desc'),
    },
    {
      label: t('login.step.connect.label'),
      icon: <LocalHospitalIcon sx={{ color: TEAL }} />,
      description: t('login.step.connect.desc'),
    },
    {
      label: t('login.step.flow.label'),
      icon: <ArrowForwardIcon sx={{ color: BLUE }} />,
      description: t('login.step.flow.desc'),
    },
    {
      label: t('login.step.track.label'),
      icon: <DashboardIcon sx={{ color: TEAL }} />,
      description: t('login.step.track.desc'),
    },
  ];

  const FEATURES = [
    { icon: <CalendarIcon sx={{ fontSize: 36, color: TEAL }} />,       title: t('login.feature.0.title'), desc: t('login.feature.0.desc') },
    { icon: <MedicalServicesIcon sx={{ fontSize: 36, color: BLUE }} />, title: t('login.feature.1.title'), desc: t('login.feature.1.desc') },
    { icon: <BiotechIcon sx={{ fontSize: 36, color: PURPLE }} />,       title: t('login.feature.2.title'), desc: t('login.feature.2.desc') },
    { icon: <VideoCallIcon sx={{ fontSize: 36, color: CORAL }} />,      title: t('login.feature.3.title'), desc: t('login.feature.3.desc') },
    { icon: <TranslateIcon sx={{ fontSize: 36, color: AMBER }} />,      title: t('login.feature.4.title'), desc: t('login.feature.4.desc') },
    { icon: <SecurityIcon sx={{ fontSize: 36, color: GREEN }} />,       title: t('login.feature.5.title'), desc: t('login.feature.5.desc') },
  ];

  const TESTIMONIALS = [
    {
      name: t('login.testimonial.0.name'),
      role: t('login.testimonial.0.role'),
      avatar: 'PS',
      color: BLUE,
      quote: t('login.testimonial.0.quote'),
    },
    {
      name: t('login.testimonial.1.name'),
      role: t('login.testimonial.1.role'),
      avatar: 'RM',
      color: GREEN,
      quote: t('login.testimonial.1.quote'),
    },
    {
      name: t('login.testimonial.2.name'),
      role: t('login.testimonial.2.role'),
      avatar: 'MP',
      color: TEAL,
      quote: t('login.testimonial.2.quote'),
    },
  ];

  // persona-specific pages
  if (persona === 'doctor') return <DoctorPartner />;
  if (persona === 'patient') return <PatientPartner />;
  if (persona === 'lab') return <LabPartner />;
  if (persona === 'transport') return <TransportationPartner />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else if (result.mfaRequired) {
      setMfaState({ open: true, mfaToken: result.mfaToken, maskedPhone: result.maskedPhone || null, error: '', loading: false });
    } else {
      setError(result.error || 'Login failed');
    }
  };

  const handleOtpSubmit = async () => {
    setMfaState(s => ({ ...s, loading: true, error: '' }));
    const result = await verifyOtp(mfaState.mfaToken, otpValue);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setMfaState(s => ({ ...s, loading: false, error: result.error || 'Invalid code' }));
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setLoading(true);
    const result = await googleLogin(credentialResponse.credential);
    setLoading(false);
    if (result.success) {
      if (result.user?.role === 'patient') {
        navigate(`/patient/${result.user.id}/dashboard`);
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(result.error || 'Google sign-in failed.');
    }
  };

  const scrollToForm = () =>
    document.getElementById('geo-login-form')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${TEAL_DARK} 0%, ${TEAL} 50%, ${BLUE} 100%)`,
          color: '#fff',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label={t('login.hero.badge')}
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                {t('login.hero.title')}
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                {t('login.hero.subtitle')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained" size="large"
                  onClick={scrollToForm}
                  sx={{ bgcolor: '#fff', color: TEAL_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: TEAL_LIGHT } }}
                >
                  {t('login.hero.signIn')}
                </Button>
                <Button
                  variant="outlined" size="large"
                  component={Link} to="/register"
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('login.hero.createAccount')}
                </Button>
              </Box>
            </Grid>

            {/* stats */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '12',     label: t('login.stats.languages') },
                  { value: 'FHIR',   label: t('login.stats.fhir') },
                  { value: '5',      label: t('login.stats.stakeholders') },
                  { value: '24/7',   label: t('login.stats.telemedicine') },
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

      {/* ── WHO IS GEO FOR ───────────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('login.portal.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('login.portal.subtitle')}
        </Typography>
        <Grid container spacing={3} justifyContent="center">
          {PERSONAS.map((p) => (
            <Grid item xs={12} sm={6} md={4} key={p.label}>
              <Paper
                elevation={0}
                component="a"
                href={p.href}
                sx={{
                  display: 'block', p: 3, borderRadius: 3, height: '100%',
                  border: `2px solid ${p.color}22`,
                  textDecoration: 'none', cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': {
                    borderColor: p.color,
                    boxShadow: `0 4px 20px ${p.color}33`,
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <Box sx={{ color: p.color, mb: 1.5 }}>{p.icon}</Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 0.5 }}>{p.label}</Typography>
                <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.6, mb: 2 }}>{p.desc}</Typography>
                <Typography variant="body2" sx={{ color: p.color, fontWeight: 700 }}>{p.cta}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Divider />

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 10 } }}>
        <Container maxWidth="md">
          <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('login.howItWorks.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('login.howItWorks.subtitle')}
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
                            bgcolor: TEAL_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: `2px solid ${TEAL}`,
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

            {/* network overview card */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${TEAL_LIGHT}`, bgcolor: '#fff' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                  {t('login.network.title')}
                </Typography>
                {[
                  { label: t('login.network.0.label'), detail: t('login.network.0.detail'), color: GREEN },
                  { label: t('login.network.1.label'), detail: t('login.network.1.detail'), color: BLUE },
                  { label: t('login.network.2.label'), detail: t('login.network.2.detail'), color: PURPLE },
                  { label: t('login.network.3.label'), detail: t('login.network.3.detail'), color: TEAL },
                  { label: t('login.network.4.label'), detail: t('login.network.4.detail'), color: AMBER },
                ].map((item) => (
                  <Box key={item.label} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'flex-start' }}>
                    <Box
                      sx={{
                        width: 10, height: 10, borderRadius: '50%', flexShrink: 0, mt: 0.7,
                        bgcolor: item.color,
                      }}
                    />
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{item.label}</Typography>
                      <Typography variant="caption" sx={{ color: GRAY }}>{item.detail}</Typography>
                    </Box>
                  </Box>
                ))}
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Divider />

      {/* ── FEATURES ─────────────────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('login.features.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('login.features.subtitle')}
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

      <Divider />

      {/* ── TESTIMONIALS ─────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
            {t('login.testimonials.title')}
          </Typography>
          <Grid container spacing={3}>
            {TESTIMONIALS.map((tm) => (
              <Grid item xs={12} md={4} key={tm.name}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                  <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                    "{tm.quote}"
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: tm.color, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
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
      </Box>

      <Divider />

      {/* ── LOGIN FORM ───────────────────────────────────────────────────── */}
      <Box id="geo-login-form" sx={{ bgcolor: TEAL_LIGHT, py: { xs: 6, md: 10 } }}>
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <MedicalServicesIcon sx={{ fontSize: 48, color: TEAL, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              {t('login.form.title')}
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              {t('login.form.subtitle')}
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${TEAL}33`, bgcolor: '#fff' }}>
            <Box sx={{ p: 4 }}>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

              {mfaState.open ? (
                <Box sx={{ py: 1 }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Typography variant="h6" fontWeight={700} color={TEAL}>{t('login.form.mfa.title')}</Typography>
                    <Typography variant="body2" color="text.secondary" mt={0.5}>
                      {t('login.form.mfa.sent', { email })}
                    </Typography>
                    {mfaState.maskedPhone && (
                      <Typography variant="body2" color="text.secondary" mt={0.3}>
                        Also sent to mobile: {mfaState.maskedPhone}
                      </Typography>
                    )}
                  </Box>
                  {mfaState.error && <Alert severity="error" sx={{ mb: 2 }}>{mfaState.error}</Alert>}
                  <MuiTextField
                    fullWidth autoFocus
                    label={t('login.form.mfa.code')}
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputProps={{ maxLength: 6, inputMode: 'numeric', style: { fontSize: 32, letterSpacing: 12, textAlign: 'center' } }}
                    sx={{ mb: 2 }}
                  />
                  <Button
                    fullWidth variant="contained" size="large"
                    disabled={otpValue.length !== 6 || mfaState.loading}
                    onClick={handleOtpSubmit}
                    sx={{ mb: 1.5, bgcolor: TEAL, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: TEAL_DARK } }}
                  >
                    {mfaState.loading ? <CircularProgress size={22} color="inherit" /> : t('login.form.mfa.verify')}
                  </Button>
                  <Button
                    fullWidth variant="text" size="small"
                    onClick={() => { setMfaState({ open: false, mfaToken: '', error: '', loading: false }); setOtpValue(''); }}
                    sx={{ color: GRAY }}
                  >
                    {t('login.form.mfa.back')}
                  </Button>
                </Box>
              ) : (
              <Box component="form" onSubmit={handleSubmit}>
                  <MuiTextField
                    fullWidth margin="normal" required
                    label={t('login.form.email')} type="email"
                    autoComplete="email" autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <MuiTextField
                    fullWidth margin="normal" required
                    label={t('login.form.password')}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                    disabled={loading}
                    sx={{ mt: 3, mb: 2, bgcolor: TEAL, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: TEAL_DARK } }}
                  >
                    {loading ? <CircularProgress size={22} color="inherit" /> : t('login.form.submit')}
                  </Button>

                  {/* Google SSO */}
                  {import.meta.env.VITE_GOOGLE_CLIENT_ID && import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'REPLACE_WITH_YOUR_GOOGLE_CLIENT_ID' && (
                    <Box sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                        <Box sx={{ flex: 1, height: 1, bgcolor: '#e0e0e0' }} />
                        <Typography variant="caption" color="text.secondary">OR</Typography>
                        <Box sx={{ flex: 1, height: 1, bgcolor: '#e0e0e0' }} />
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <GoogleLogin
                          onSuccess={handleGoogleSuccess}
                          onError={() => setError('Google sign-in failed. Please try again.')}
                          text="signin_with"
                          shape="rectangular"
                          width="400"
                        />
                      </Box>
                    </Box>
                  )}

                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                    {t('login.form.noAccount')}{' '}
                    <Box component={Link} to="/register" sx={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>
                      {t('login.form.createFree')}
                    </Box>
                  </Typography>
                </Box>
              )}
            </Box>

            {/* quick-access persona links */}
            <Box sx={{ px: 4, pb: 3, borderTop: '1px solid #E8EDF2', pt: 2.5 }}>
              <Typography variant="caption" sx={{ color: GRAY, display: 'block', textAlign: 'center', mb: 1.5 }}>
                {t('login.form.orPortal')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
                {PERSONAS.map((p) => (
                  <Chip
                    key={p.label}
                    component="a"
                    href={p.href}
                    label={p.label.split(' ')[0]}
                    clickable
                    size="small"
                    sx={{ bgcolor: p.color + '18', color: p.color, fontWeight: 700, border: `1px solid ${p.color}44`, textDecoration: 'none' }}
                  />
                ))}
              </Box>
            </Box>
          </Paper>
        </Container>
      </Box>

      <PersonaRouterBot open={botOpen} onToggle={() => setBotOpen((v) => !v)} />
    </Box>
  );
};

export default Login;

