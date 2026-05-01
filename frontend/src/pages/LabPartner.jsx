import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Accordion, AccordionSummary, AccordionDetails, Divider, Avatar,
  List, ListItem, ListItemIcon, ListItemText,
  Alert, CircularProgress, InputAdornment, IconButton,
} from '@mui/material';
import {
  Science as ScienceIcon,
  CheckCircle as CheckCircleIcon,
  ExpandMore as ExpandMoreIcon,
  ArrowForward as ArrowForwardIcon,
  Assignment as AssignmentIcon,
  PersonSearch as PersonSearchIcon,
  Biotech as BiotechIcon,
  Notifications as NotificationsIcon,
  IntegrationInstructions as IntegrationIcon,
  BarChart as BarChartIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon,
  CloudUpload as CloudUploadIcon,
  LocalHospital as LocalHospitalIcon,
  Person as PersonIcon,
  MedicalServices as MedicalServicesIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

// ── colour palette (matches Landing.jsx) ───────────────────────────────────
const TEAL       = '#1E7A4A';
const TEAL_DARK  = '#145C35';
const TEAL_LIGHT = '#E8F5EE';
const PURPLE     = '#1E7A4A';
const PURPLE_DARK= '#145C35';
const PURPLE_LIGHT='#E8F5EE';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';
const CORAL      = '#1E7A4A';

// ── registration form fields ───────────────────────────────────────────────
const SPECIALIZATIONS = [
  'Clinical Pathology',
  'Microbiology',
  'Biochemistry',
  'Haematology',
  'Radiology & Imaging',
  'Molecular Diagnostics',
  'Cytology',
  'Immunology',
  'Toxicology',
  'Other',
];

// ── testimonials ──────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Dr. Rania Hassan',
    role: 'Lab Director, Cairo Diagnostics',
    avatar: 'RH',
    quote: 'We cut our paper-based request backlog from 3 days to 4 hours. Integration with hospital orders was live in a single afternoon.',
  },
  {
    name: 'James Mutuku',
    role: 'COO, Nairobi PathLabs',
    avatar: 'JM',
    quote: 'Our technicians previously juggled three systems. Now everything — requests, results, notifications — lives in one place.',
  },
];

export default function LabPartner() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { register, login } = useAuth();

  // ── translated static data (inside component so they re-render on lang change)
  const WORKFLOW_STEPS = [
    { label: t('lab.step0.label'), icon: <AssignmentIcon sx={{ color: PURPLE }} />, description: t('lab.step0.desc') },
    { label: t('lab.step1.label'), icon: <PersonSearchIcon sx={{ color: PURPLE }} />, description: t('lab.step1.desc') },
    { label: t('lab.step2.label'), icon: <BiotechIcon sx={{ color: PURPLE }} />, description: t('lab.step2.desc') },
    { label: t('lab.step3.label'), icon: <NotificationsIcon sx={{ color: PURPLE }} />, description: t('lab.step3.desc') },
  ];
  const FEATURES = [
    { icon: <AssignmentIcon sx={{ fontSize: 36, color: PURPLE }} />, title: t('lab.feat0.title'), desc: t('lab.feat0.desc') },
    { icon: <BiotechIcon sx={{ fontSize: 36, color: TEAL }} />, title: t('lab.feat1.title'), desc: t('lab.feat1.desc') },
    { icon: <IntegrationIcon sx={{ fontSize: 36, color: '#3B6EA5' }} />, title: t('lab.feat2.title'), desc: t('lab.feat2.desc') },
    { icon: <BarChartIcon sx={{ fontSize: 36, color: '#1E4D8C' }} />, title: t('lab.feat3.title'), desc: t('lab.feat3.desc') },
    { icon: <SecurityIcon sx={{ fontSize: 36, color: '#0D6E7A' }} />, title: t('lab.feat4.title'), desc: t('lab.feat4.desc') },
    { icon: <SpeedIcon sx={{ fontSize: 36, color: '#4A4FA8' }} />, title: t('lab.feat5.title'), desc: t('lab.feat5.desc') },
  ];
  const ECOSYSTEM = [
    { label: t('lab.eco0'), icon: <LocalHospitalIcon />, color: '#0D6E7A' },
    { label: t('lab.eco1'), icon: <MedicalServicesIcon />, color: '#1E4D8C' },
    { label: t('lab.eco2'), icon: <PersonIcon />, color: '#3B6EA5' },
  ];
  const STATUS_LIFECYCLE = [
    { label: 'pending',     color: '#3B6EA5', desc: t('lab.status0.desc') },
    { label: 'assigned',    color: '#1E4D8C', desc: t('lab.status1.desc') },
    { label: 'in_progress', color: '#4A4FA8', desc: t('lab.status2.desc') },
    { label: 'completed',   color: '#1E7A4A', desc: t('lab.status3.desc') },
    { label: 'delivered',   color: '#0D6E7A', desc: t('lab.status4.desc') },
  ];

  const [form, setForm] = useState({
    lab_name: '',
    contact_name: '',
    email: '',
    phone: '',
    license_number: '',
    address: '',
    specialization: '',
    message: '',
    password: '',
    confirmPassword: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── sign-in tab state ────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState(0); // 0 = Sign In, 1 = Register
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const result = await login(loginEmail, loginPassword);
    setLoginLoading(false);
    if (result.success) {
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      navigate(`/lab/${stored.id}/portal`);
    } else {
      setLoginError(result.error || 'Invalid credentials.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.lab_name.trim())     next.lab_name     = 'Lab name is required.';
    if (!form.contact_name.trim()) next.contact_name = 'Contact name is required.';
    if (!form.email.trim())        next.email        = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email.';
    if (!form.phone.trim())        next.phone        = 'Phone is required.';
    if (!form.license_number.trim()) next.license_number = 'License / registration number is required.';
    if (!form.password)            next.password        = 'Password is required.';
    else if (form.password.length < 8) next.password   = 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validate();
    if (Object.keys(v).length) { setErrors(v); return; }
    setLoading(true);
    setFormError('');
    try {
      const payload = {
        role: 'lab',
        firstName: form.lab_name,
        lastName: '',
        email: form.email,
        password: form.password,
        phone: form.phone,
        labName: form.lab_name,
        registrationNumber: form.license_number,
        specialization: form.specialization,
        address: form.address,
        bio: form.contact_name ? `Contact: ${form.contact_name}` : undefined,
        subscriptionTier: 'silver',
      };
      const result = await register(payload);
      if (result.success) {
        setSubmitted(true);
      } else {
        setFormError(result.error || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setFormError('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 50%, ${TEAL_DARK} 100%)`,
          color: '#fff',
          py: { xs: 8, md: 12 },
          px: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* subtle decorative circles */}
        {[200, 350, 500].map((size, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: size, height: size,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.08)',
              top: i === 0 ? '-40px' : i === 1 ? '60px' : '-100px',
              right: i === 0 ? '-60px' : i === 1 ? '-120px' : '10%',
              pointerEvents: 'none',
            }}
          />
        ))}

        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label={t('lab.hero.tag')}
                sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', mb: 2, fontWeight: 600 }}
              />
              <Typography variant="h2" sx={{ fontWeight: 800, lineHeight: 1.15, mb: 2, fontSize: { xs: '2rem', md: '3rem' } }}>
                {t('lab.hero.title')}
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.88, mb: 4, fontWeight: 400, lineHeight: 1.6 }}>
                {t('lab.hero.sub')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => document.getElementById('lab-register-form')?.scrollIntoView({ behavior: 'smooth' })}
                  sx={{
                    bgcolor: '#fff', color: PURPLE_DARK, fontWeight: 700,
                    '&:hover': { bgcolor: PURPLE_LIGHT },
                    px: 4, borderRadius: 2,
                  }}
                >
                  {t('lab.hero.cta')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => navigate('/request-demo')}
                  sx={{ borderColor: 'rgba(255,255,255,0.7)', color: '#fff', fontWeight: 600, px: 4, borderRadius: 2, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('lab.hero.demo')}
                </Button>
              </Box>
            </Grid>

            {/* ── stats panel ── */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '40%',   label: t('lab.hero.stat0') },
                  { value: '0',     label: t('lab.hero.stat1') },
                  { value: '24/7',  label: t('lab.hero.stat2') },
                  { value: '100%',  label: t('lab.hero.stat3') },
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

      {/* ── HOW IT WORKS ───────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('lab.workflow.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('lab.workflow.sub')}
        </Typography>

        <Stepper orientation="vertical" nonLinear activeStep={-1}>
          {WORKFLOW_STEPS.map((step, i) => (
            <Step key={step.label} active>
              <StepLabel
                StepIconComponent={() => (
                  <Box
                    sx={{
                      width: 40, height: 40, borderRadius: '50%',
                      bgcolor: PURPLE_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: `2px solid ${PURPLE}`,
                    }}
                  >
                    {step.icon}
                  </Box>
                )}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY }}>{step.label}</Typography>
              </StepLabel>
              <StepContent>
                <Typography sx={{ color: GRAY, mb: 2 }}>{step.description}</Typography>
              </StepContent>
            </Step>
          ))}
        </Stepper>
      </Container>

      <Divider />

      {/* ── FEATURES ──────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 10 } }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('lab.features.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('lab.features.sub')}
          </Typography>
          <Grid container spacing={3}>
            {FEATURES.map((f) => (
              <Grid item xs={12} sm={6} md={4} key={f.title}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3, height: '100%', borderRadius: 3,
                    border: '1px solid #E8EDF2',
                    transition: 'box-shadow 0.2s, transform 0.2s',
                    '&:hover': { boxShadow: '0 8px 32px rgba(106,27,154,0.12)', transform: 'translateY(-4px)' },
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

      {/* ── INTEGRATION ECOSYSTEM ─────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('lab.ecosystem.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('lab.ecosystem.sub')}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
          {/* sources */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
            {ECOSYSTEM.map((e) => (
              <Paper
                key={e.label}
                elevation={0}
                sx={{
                  p: 2, borderRadius: 2, border: `2px solid ${e.color}`,
                  display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 160 }, width: { xs: '100%', sm: 'auto' },
                }}
              >
                <Box sx={{ color: e.color }}>{e.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
              </Paper>
            ))}
          </Box>

          {/* arrow */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('lab.ecosystem.orders')}</Typography>
          </Box>

          {/* lab hub */}
          <Paper
            elevation={0}
            sx={{
              p: 3, borderRadius: 3,
              background: `linear-gradient(135deg, ${PURPLE_LIGHT}, #EDE7F6)`,
              border: `2px solid ${PURPLE}`,
              textAlign: 'center', minWidth: { xs: 'unset', sm: 140 }, width: { xs: '100%', sm: 'auto' },
            }}
          >
            <ScienceIcon sx={{ fontSize: 40, color: PURPLE, mb: 0.5 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: PURPLE_DARK }}>
              {t('lab.ecosystem.yourLab')}
            </Typography>
          </Paper>

          {/* arrow */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            <Typography variant="caption" sx={{ color: GRAY }}>{t('lab.ecosystem.results')}</Typography>
          </Box>

          {/* destinations */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
            {[
              { label: t('lab.ecosystem.dest0'), icon: <PersonIcon />,          color: TEAL   },
              { label: t('lab.ecosystem.dest1'), icon: <MedicalServicesIcon />,  color: '#1565C0' },
            ].map((d) => (
              <Paper
                key={d.label}
                elevation={0}
                sx={{
                  p: 2, borderRadius: 2, border: `2px solid ${d.color}`,
                  display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 160 }, width: { xs: '100%', sm: 'auto' },
                }}
              >
                <Box sx={{ color: d.color }}>{d.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{d.label}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>

        {/* API badge row */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap', mt: 4 }}>
          {['REST API', 'HL7 Compatible', 'FHIR R4', 'Webhook Push', 'CSV Export'].map((tag) => (
            <Chip key={tag} label={tag} size="small" sx={{ bgcolor: TEAL_LIGHT, color: TEAL_DARK, fontWeight: 600 }} />
          ))}
        </Box>
      </Container>

      <Divider />

      {/* ── STATUS LIFECYCLE ──────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="md">
          <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('lab.status.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 4 }}>
            {t('lab.status.sub')}
          </Typography>
          {STATUS_LIFECYCLE.map((s) => (
            <Accordion
              key={s.label}
              elevation={0}
              disableGutters
              sx={{ border: '1px solid #E8EDF2', mb: 1, borderRadius: '8px !important', '&:before': { display: 'none' } }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Chip
                    label={s.label.replace('_', ' ')}
                    size="small"
                    sx={{ bgcolor: s.color + '22', color: s.color, fontWeight: 700, textTransform: 'uppercase', fontSize: '0.7rem' }}
                  />
                  <Typography variant="body2" sx={{ color: NAVY, fontWeight: 500 }}>{s.desc}</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <List dense disablePadding>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: s.color }} /></ListItemIcon>
                    <ListItemText primary={t('lab.status.detail0')} />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: s.color }} /></ListItemIcon>
                    <ListItemText primary={t('lab.status.detail1')} />
                  </ListItem>
                </List>
              </AccordionDetails>
            </Accordion>
          ))}
        </Container>
      </Box>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          {t('lab.trusted')}
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS.map((t) => (
            <Grid item xs={12} sm={6} key={t.name}>
              <Paper
                elevation={0}
                sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}
              >
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{t.quote}"
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: PURPLE, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
                    {t.avatar}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY }}>{t.name}</Typography>
                    <Typography variant="caption" sx={{ color: GRAY }}>{t.role}</Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Divider />

      {/* ── AUTH FORM (Sign In + Register tabs) ──────────────────────── */}
      <Box
        id="lab-register-form"
        sx={{ bgcolor: PURPLE_LIGHT, py: { xs: 6, md: 10 } }}
      >
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <ScienceIcon sx={{ fontSize: 48, color: PURPLE, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              {t('lab.portal.title')}
            </Typography>
            <Typography sx={{ color: GRAY }}>
              {t('lab.portal.sub')}
            </Typography>
          </Box>

          {/* tab switcher */}
          <Box sx={{ mb: 3 }}>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              variant="fullWidth"
              sx={{
                bgcolor: '#fff',
                borderRadius: 2,
                '& .MuiTab-root': { fontWeight: 700, py: 1.5 },
                '& .Mui-selected': { color: PURPLE },
                '& .MuiTabs-indicator': { bgcolor: PURPLE, height: 3 },
              }}
            >
              <Tab label={t('lab.portal.tabSignin')} />
              <Tab label={t('lab.portal.tabRegister')} />
            </Tabs>
          </Box>

          {/* ── SIGN IN PANEL ── */}
          {activeTab === 0 && (
            <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3, border: `1.5px solid ${PURPLE}33` }}>
              {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}
              <Box component="form" onSubmit={handleLogin}>
                <TextField
                  fullWidth required margin="normal"
                  label={t('lab.portal.email')} type="email"
                  autoComplete="email" autoFocus
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
                <TextField
                  fullWidth required margin="normal"
                  label={t('lab.portal.password')}
                  type={showLoginPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={() => setShowLoginPwd((v) => !v)} edge="end">
                          {showLoginPwd ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <Button
                  type="submit" fullWidth variant="contained" size="large"
                  disabled={loginLoading}
                  sx={{ mt: 3, mb: 2, bgcolor: PURPLE, fontWeight: 700, borderRadius: 2, py: 1.5, '&:hover': { bgcolor: PURPLE_DARK } }}
                >
                  {loginLoading ? <CircularProgress size={22} color="inherit" /> : t('lab.portal.signinBtn')}
                </Button>
                <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                  {t('lab.portal.noAccount')}{' '}
                  <Box component="span" onClick={() => setActiveTab(1)}
                    sx={{ color: PURPLE, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                  >
                    {t('lab.portal.registerLink')}
                  </Box>
                </Typography>
              </Box>
            </Paper>
          )}

          {/* ── REGISTER PANEL ── */}
          {activeTab === 1 && (
          <>{submitted ? (
            <Paper elevation={0} sx={{ p: 4, borderRadius: 3, textAlign: 'center' }}>
              <CheckCircleIcon sx={{ fontSize: 56, color: TEAL, mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                {t('lab.form.success.title')}
              </Typography>
              <Typography sx={{ color: GRAY, mb: 3 }}>
                {t('lab.form.success.sub')}
              </Typography>
              <Button variant="outlined" onClick={() => navigate('/')} sx={{ borderColor: PURPLE, color: PURPLE }}>
                {t('lab.form.backHome')}
              </Button>
            </Paper>
          ) : (
            <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3, border: '1px solid #D1C4E9' }}>
              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.name')}
                      name="lab_name"
                      value={form.lab_name}
                      onChange={handleChange}
                      error={!!errors.lab_name}
                      helperText={errors.lab_name}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.contact')}
                      name="contact_name"
                      value={form.contact_name}
                      onChange={handleChange}
                      error={!!errors.contact_name}
                      helperText={errors.contact_name}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.email')}
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      error={!!errors.email}
                      helperText={errors.email}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.phone')}
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      error={!!errors.phone}
                      helperText={errors.phone}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.license')}
                      name="license_number"
                      value={form.license_number}
                      onChange={handleChange}
                      error={!!errors.license_number}
                      helperText={errors.license_number}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.password')}
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={handleChange}
                      error={!!errors.password}
                      helperText={errors.password || t('lab.form.passwordHint')}
                      size="small"
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowPassword((v) => !v)} edge="end">
                              {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('lab.form.confirm')}
                      name="confirmPassword"
                      type="password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      error={!!errors.confirmPassword}
                      helperText={errors.confirmPassword}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label={t('lab.form.address')}
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth select
                      label={t('lab.form.spec')}
                      name="specialization"
                      value={form.specialization}
                      onChange={handleChange}
                      size="small"
                    >
                      <MenuItem value=""><em>Select specialization (optional)</em></MenuItem>
                      {SPECIALIZATIONS.map((s) => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth multiline rows={3}
                      label={t('lab.form.notes')}
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      size="small"
                      placeholder={t('lab.form.notesPh')}
                    />
                  </Grid>
                  {formError && (
                    <Grid item xs={12}>
                      <Alert severity="error">{formError}</Alert>
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      fullWidth variant="contained" size="large"
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : null}
                      sx={{
                        bgcolor: PURPLE, fontWeight: 700, borderRadius: 2, py: 1.5,
                        '&:hover': { bgcolor: PURPLE_DARK },
                      }}
                    >
                      {loading ? t('lab.form.creating') : t('lab.form.submit')}
                    </Button>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: GRAY, display: 'block', textAlign: 'center' }}>
                      {t('lab.form.alreadyReg')}{' '}
                      <Box
                        component="span"
                        onClick={() => setActiveTab(0)}
                        sx={{ color: PURPLE, cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                      >
                        {t('lab.form.signinLink')}
                      </Box>
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          )}</>
          )}
        </Container>
      </Box>

      {/* ── BOTTOM CTA ────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: NAVY, color: '#fff', py: { xs: 6, md: 8 }, textAlign: 'center', px: 2 }}>
        <CloudUploadIcon sx={{ fontSize: 48, color: PURPLE_LIGHT, mb: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
          {t('lab.cta.title')}
        </Typography>
        <Typography sx={{ opacity: 0.8, mb: 4, maxWidth: 520, mx: 'auto' }}>
          {t('lab.cta.sub')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained" size="large"
            onClick={() => document.getElementById('lab-register-form')?.scrollIntoView({ behavior: 'smooth' })}
            sx={{ bgcolor: PURPLE, fontWeight: 700, px: 5, borderRadius: 2, '&:hover': { bgcolor: PURPLE_DARK } }}
          >
            {t('lab.cta.getStarted')}
          </Button>
          <Button
            variant="outlined" size="large"
            onClick={() => navigate('/request-demo')}
            sx={{ borderColor: 'rgba(255,255,255,0.5)', color: '#fff', px: 5, borderRadius: 2, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}
          >
            {t('lab.cta.bookDemo')}
          </Button>
        </Box>
      </Box>

    </Box>
  );
}
