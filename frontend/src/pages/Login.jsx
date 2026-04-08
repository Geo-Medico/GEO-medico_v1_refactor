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
} from '@mui/icons-material';
import { TextField as MuiTextField } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import PersonaRouterBot from '../components/PersonaRouterBot';
import { useTranslation } from 'react-i18next';
import DoctorPartner from './DoctorPartner';
import PatientPartner from './PatientPartner';
import LabPartner from './LabPartner';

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

// ── static data ──────────────────────────────────────────────────────────
const PERSONAS = [
  {
    label: 'Patients & Families',
    icon: <PersonIcon sx={{ fontSize: 32 }} />,
    color: GREEN,
    desc: 'Book appointments, get digital prescriptions, view lab results',
    href: '/login?persona=patient',
    cta: 'Patient Portal →',
  },
  {
    label: 'Doctors & Practitioners',
    icon: <MedicalServicesIcon sx={{ fontSize: 32 }} />,
    color: BLUE,
    desc: 'Manage your queue, write prescriptions, order labs, video consult',
    href: '/login?persona=doctor',
    cta: 'Doctor Portal →',
  },
  {
    label: 'Hospitals & Clinics',
    icon: <LocalHospitalIcon sx={{ fontSize: 32 }} />,
    color: TEAL,
    desc: 'Onboard your hospital, manage departments and provider networks',
    href: '/hospital-partner',
    cta: 'Hospital Portal →',
  },
  {
    label: 'Diagnostic Labs',
    icon: <BiotechIcon sx={{ fontSize: 32 }} />,
    color: PURPLE, // #1E7A4A — forest green (lab)
    desc: 'Receive test orders, upload results, connect with doctors',
    href: '/lab-partner',
    cta: 'Lab Portal →',
  },
  {
    label: 'Department Staff',
    icon: <GroupsIcon sx={{ fontSize: 32 }} />,
    color: AMBER,  // #5C5EA6 — muted indigo (dept)
    desc: 'Manage ward queues, bed assignments and shift handovers',
    href: '/department/access',
    cta: 'Department Portal →',
  },
];

const WORKFLOW_STEPS = [
  {
    label: 'Choose Your Role',
    icon: <PersonIcon sx={{ color: TEAL }} />,
    description: 'GEO serves patients, doctors, hospitals, diagnostic labs, and department staff — each with a tailored interface built for their specific workflow.',
  },
  {
    label: 'Connect to the Network',
    icon: <LocalHospitalIcon sx={{ color: TEAL }} />,
    description: 'Hospitals onboard departments and doctors. Labs connect to receive orders. Patients find and book any provider in the GEO network instantly.',
  },
  {
    label: 'Everything Flows Automatically',
    icon: <ArrowForwardIcon sx={{ color: BLUE }} />,
    description: 'Prescriptions reach patients digitally. Lab orders route to partner labs. Results return to the doctor and patient simultaneously — no calls, no paper.',
  },
  {
    label: 'Track, Improve & Scale',
    icon: <DashboardIcon sx={{ color: TEAL }} />,
    description: 'All stakeholders get analytics dashboards. Doctors see outcomes. Hospitals track throughput. Labs monitor turnaround. Patients own their full health timeline.',
  },
];

const FEATURES = [
  { icon: <CalendarIcon sx={{ fontSize: 36, color: TEAL }} />,       title: 'Appointment Management',   desc: 'Online booking, walk-in queue management, and real-time slot availability across every connected provider.' },
  { icon: <MedicalServicesIcon sx={{ fontSize: 36, color: BLUE }} />, title: 'Digital Prescriptions',    desc: 'Doctors issue, patients receive, pharmacies dispense — all digitally. No paper, no loss, zero friction.' },
  { icon: <BiotechIcon sx={{ fontSize: 36, color: PURPLE }} />,       title: 'Lab Order & Result System',desc: 'End-to-end lab workflow: order creation, status tracking, result upload, and instant patient notification.' },
  { icon: <VideoCallIcon sx={{ fontSize: 36, color: CORAL }} />,      title: 'Telemedicine Built-In',    desc: 'HIPAA-compliant video consultations accessible from any appointment — no third-party app required.' },
  { icon: <TranslateIcon sx={{ fontSize: 36, color: AMBER }} />,      title: '12 Indian Languages',      desc: 'GEO speaks Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Odia, Gujarati, Punjabi, Marathi, Urdu and English.' },
  { icon: <SecurityIcon sx={{ fontSize: 36, color: GREEN }} />,       title: 'FHIR R4 & ABDM Ready',     desc: 'Interoperable health records. Structured clinical data. Compliance-first architecture built for Indian healthcare regulations.' },
];

const TESTIMONIALS = [
  {
    name: 'Dr. Priya Sharma',
    role: 'Cardiologist, Apollo Hospital Delhi',
    avatar: 'PS',
    color: BLUE,
    quote: 'GEO replaced my paper prescription pad overnight. My patients get digital records instantly and lab results arrive right on my dashboard.',
  },
  {
    name: 'Ritu Mehta',
    role: 'Patient, Bangalore',
    avatar: 'RM',
    color: GREEN,
    quote: 'I used to lose my paper prescriptions constantly. Now everything is in the app — consultations, reports, follow-up reminders. Life-changing.',
  },
  {
    name: 'Sr. Meena Pillai',
    role: 'Head Nurse, Cardiology — Amrita Hospital Kochi',
    avatar: 'MP',
    color: TEAL,
    quote: 'Shift handovers used to take 20 minutes of paper registers. Now I brief the new shift in 3 minutes from the department portal.',
  },
];

const Login = () => {
  const [botOpen, setBotOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaState, setMfaState] = useState({ open: false, mfaToken: '', error: '', loading: false });
  const [otpValue, setOtpValue] = useState('');
  const { login, verifyOtp, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const persona = useMemo(() => searchParams.get('persona') || '', [searchParams]);
  const { t } = useTranslation();

  // persona-specific pages
  if (persona === 'doctor') return <DoctorPartner />;
  if (persona === 'patient') return <PatientPartner />;
  if (persona === 'lab') return <LabPartner />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else if (result.mfaRequired) {
      setMfaState({ open: true, mfaToken: result.mfaToken, error: '', loading: false });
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
      navigate('/dashboard');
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
                label="India's Connected Healthcare Platform"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                One Platform. Every Healthcare Stakeholder.
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                GEO connects patients, doctors, hospitals, diagnostic labs, and department staff into a single intelligent healthcare network — built for India, available in 12 languages.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained" size="large"
                  onClick={scrollToForm}
                  sx={{ bgcolor: '#fff', color: TEAL_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: TEAL_LIGHT } }}
                >
                  Sign In to GEO
                </Button>
                <Button
                  variant="outlined" size="large"
                  component={Link} to="/register"
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Create Account
                </Button>
              </Box>
            </Grid>

            {/* stats */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '12',     label: 'Indian languages supported' },
                  { value: 'FHIR',   label: 'R4 interoperable records' },
                  { value: '5',      label: 'Stakeholder types on one platform' },
                  { value: '24/7',   label: 'Telemedicine & portal access' },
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
          Choose Your Portal
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          Each role has its own purpose-built experience. Click to go directly to your portal.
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
            How GEO Works
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            From registration to care — every stakeholder connected, every workflow automated.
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
                  The GEO Network at a Glance
                </Typography>
                {[
                  { label: 'Patient books appointment', detail: 'Slot confirmed, doctor notified', color: GREEN },
                  { label: 'Doctor issues prescription', detail: 'Patient receives digitally — instantly', color: BLUE },
                  { label: 'Lab order placed in-consult', detail: 'Lab queue updated in real-time', color: PURPLE },
                  { label: 'Lab uploads results', detail: 'Doctor + patient notified simultaneously', color: TEAL },
                  { label: 'Department updates bed status', detail: 'Nurse staff alerted, admin dashboard updated', color: AMBER },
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
          Everything Healthcare Needs
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          A single platform replacing dozens of disconnected tools.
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
            Trusted Across the Care Continuum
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
              Sign In to GEO
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              Access your dashboard — patient, doctor, hospital, lab, or admin.
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${TEAL}33`, bgcolor: '#fff' }}>
            <Box sx={{ p: 4 }}>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

              {mfaState.open ? (
                <Box sx={{ py: 1 }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Typography variant="h6" fontWeight={700} color={TEAL}>Check your email</Typography>
                    <Typography variant="body2" color="text.secondary" mt={0.5}>
                      A 6-digit code was sent to <strong>{email}</strong>. Enter it below.
                    </Typography>
                  </Box>
                  {mfaState.error && <Alert severity="error" sx={{ mb: 2 }}>{mfaState.error}</Alert>}
                  <MuiTextField
                    fullWidth autoFocus
                    label="6-digit verification code"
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
                    {mfaState.loading ? <CircularProgress size={22} color="inherit" /> : 'Verify & Sign In'}
                  </Button>
                  <Button
                    fullWidth variant="text" size="small"
                    onClick={() => { setMfaState({ open: false, mfaToken: '', error: '', loading: false }); setOtpValue(''); }}
                    sx={{ color: GRAY }}
                  >
                    ← Back to login
                  </Button>
                </Box>
              ) : (
              <Box component="form" onSubmit={handleSubmit}>
                  <MuiTextField
                    fullWidth margin="normal" required
                    label="Email Address" type="email"
                    autoComplete="email" autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <MuiTextField
                    fullWidth margin="normal" required
                    label="Password"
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
                    {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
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
                    Don't have an account?{' '}
                    <Box component={Link} to="/register" sx={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>
                      Create one free
                    </Box>
                  </Typography>
                </Box>
              )}
            </Box>

            {/* quick-access persona links */}
            <Box sx={{ px: 4, pb: 3, borderTop: '1px solid #E8EDF2', pt: 2.5 }}>
              <Typography variant="caption" sx={{ color: GRAY, display: 'block', textAlign: 'center', mb: 1.5 }}>
                Or go directly to your portal:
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

