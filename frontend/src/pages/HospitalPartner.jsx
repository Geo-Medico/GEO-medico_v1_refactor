import React, { useState, useEffect } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Accordion, AccordionSummary, AccordionDetails, Divider, Avatar,
  List, ListItem, ListItemIcon, ListItemText,
  Alert, CircularProgress, InputAdornment, IconButton,
  FormControl, InputLabel, Select, Tabs, Tab,
} from '@mui/material';
import {
  LocalHospital as LocalHospitalIcon,
  CheckCircle as CheckCircleIcon,
  ExpandMore as ExpandMoreIcon,
  ArrowForward as ArrowForwardIcon,
  PersonAdd as PersonAddIcon,
  MedicalServices as MedicalServicesIcon,
  EventAvailable as EventAvailableIcon,
  Assignment as AssignmentIcon,
  ExitToApp as DischargeIcon,
  Bed as BedIcon,
  People as PeopleIcon,
  Dashboard as DashboardIcon,
  BarChart as BarChartIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  Science as ScienceIcon,
  Person as PersonIcon,
  Visibility,
  VisibilityOff,
  Apartment as ApartmentIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// ── colour palette ──────────────────────────────────────────────────────────
const CORAL      = '#0D6E7A';
const CORAL_DARK = '#094F58';
const CORAL_LIGHT= '#E0F4F6';
const TEAL       = '#0D6E7A';
const TEAL_LIGHT = '#E0F4F6';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';

// ── testimonials ─────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Dr. Amara Osei',
    role: 'Medical Director, Accra General Hospital',
    avatar: 'AO',
    quote: 'Patient onboarding that used to take 20 minutes at the front desk now takes under 3. The bed management view alone saved us from double-admissions in the ICU.',
  },
  {
    name: 'Priya Sharma',
    role: 'COO, Apollo Multispeciality, Pune',
    avatar: 'PS',
    quote: 'All our departments, doctors, and lab integrations in one place — we went from 4 disconnected systems to a single source of truth.',
  },
];

// ── services offered options ──────────────────────────────────────────────
const SERVICES_OPTIONS = [
  'Cardiology', 'Orthopedics', 'OB/GYN', 'Pediatrics', 'Emergency',
  'Oncology', 'Radiology', 'Pathology', 'Pharmacy', 'Lab',
  'Neurology', 'Psychiatry', 'Ophthalmology', 'ENT', 'Urology',
];

export default function HospitalPartner() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { register, login } = useAuth();

  // ── Sign In state ──────────────────────────────────────────────────────
  const [formTab, setFormTab] = useState(0); // 0=Sign In, 1=Register
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const handleLoginChange = (e) => setLoginForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const result = await login(loginForm.email, loginForm.password, 'hospital');
    setLoginLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setLoginError(result.error || 'Login failed. Please check your credentials.');
    }
  };

  // ── translated static data (inside component so they re-render on lang change)
  const WORKFLOW_STEPS = [
    { label: t('hosp.step0.label'), icon: <LocalHospitalIcon sx={{ color: CORAL }} />, description: t('hosp.step0.desc') },
    { label: t('hosp.step1.label'), icon: <PersonAddIcon sx={{ color: CORAL }} />, description: t('hosp.step1.desc') },
    { label: t('hosp.step2.label'), icon: <MedicalServicesIcon sx={{ color: CORAL }} />, description: t('hosp.step2.desc') },
    { label: t('hosp.step3.label'), icon: <EventAvailableIcon sx={{ color: CORAL }} />, description: t('hosp.step3.desc') },
    { label: t('hosp.step4.label'), icon: <DischargeIcon sx={{ color: CORAL }} />, description: t('hosp.step4.desc') },
  ];
  const FEATURES = [
    { icon: <BedIcon sx={{ fontSize: 36, color: CORAL }} />, title: t('hosp.feat0.title'), desc: t('hosp.feat0.desc') },
    { icon: <PeopleIcon sx={{ fontSize: 36, color: TEAL }} />, title: t('hosp.feat1.title'), desc: t('hosp.feat1.desc') },
    { icon: <AssignmentIcon sx={{ fontSize: 36, color: '#1E4D8C' }} />, title: t('hosp.feat2.title'), desc: t('hosp.feat2.desc') },
    { icon: <ScienceIcon sx={{ fontSize: 36, color: '#1E7A4A' }} />, title: t('hosp.feat3.title'), desc: t('hosp.feat3.desc') },
    { icon: <BarChartIcon sx={{ fontSize: 36, color: '#3B6EA5' }} />, title: t('hosp.feat4.title'), desc: t('hosp.feat4.desc') },
    { icon: <SecurityIcon sx={{ fontSize: 36, color: '#4A4FA8' }} />, title: t('hosp.feat5.title'), desc: t('hosp.feat5.desc') },
  ];
  const DEPT_LIFECYCLE = [
    { label: t('hosp.dept0.label'), color: '#1E4D8C', desc: t('hosp.dept0.desc') },
    { label: t('hosp.dept1.label'), color: CORAL,     desc: t('hosp.dept1.desc') },
    { label: t('hosp.dept2.label'), color: '#4A4FA8', desc: t('hosp.dept2.desc') },
    { label: t('hosp.dept3.label'), color: '#3B6EA5', desc: t('hosp.dept3.desc') },
    { label: t('hosp.dept4.label'), color: '#1E7A4A', desc: t('hosp.dept4.desc') },
    { label: t('hosp.dept5.label'), color: TEAL,      desc: t('hosp.dept5.desc') },
  ];
  const ECOSYSTEM_LEFT = [
    { label: t('hosp.eco.patients'),  icon: <PersonIcon />,          color: TEAL },
    { label: t('hosp.eco.referring'), icon: <MedicalServicesIcon />, color: '#1E4D8C' },
  ];
  const ECOSYSTEM_RIGHT = [
    { label: t('hosp.eco.labs'),      icon: <ScienceIcon />,    color: '#1E7A4A' },
    { label: t('hosp.eco.insurance'), icon: <AssignmentIcon />, color: '#3B6EA5' },
  ];

  const [form, setForm] = useState({
    hospital_name: '',
    contact_name: '',
    email: '',
    phone: '',
    address: '',
    registration_number: '',
    hfr_id: '',
    years_of_service: '',
    services: [],
    password: '',
    confirmPassword: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [loadingDepts, setLoadingDepts] = useState(false);

  useEffect(() => {
    api.get('/providers', { params: { type: 'hospital' } })
      .then((r) => setHospitals(r.data?.providers || []))
      .catch((err) => { if (import.meta.env.DEV) console.warn('Failed to load hospitals:', err); });
  }, []);

  useEffect(() => {
    if (!selectedHospital) { setDepartments([]); setSelectedDept(''); return; }
    setLoadingDepts(true);
    api.get(`/providers/${selectedHospital}/departments`)
      .then((r) => {
        const depts = r.data?.departments || [];
        if (depts.length) { setDepartments(depts); setLoadingDepts(false); }
        else {
          api.get('/departments')
            .then((r2) => setDepartments(r2.data?.departments || []))
            .catch((err) => { if (import.meta.env.DEV) console.warn('Failed to load departments (fallback):', err); })
            .finally(() => setLoadingDepts(false));
        }
      })
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('Failed to load hospital departments:', err);
        api.get('/departments').then((r2) => setDepartments(r2.data?.departments || [])).catch((err2) => { if (import.meta.env.DEV) console.warn('Failed to load departments (fallback):', err2); });
        setLoadingDepts(false);
      });
  }, [selectedHospital]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleServicesChange = (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const validate = () => {
    const next = {};
    if (!form.hospital_name.trim())   next.hospital_name   = 'Hospital name is required.';
    if (!form.contact_name.trim())    next.contact_name    = 'Contact person name is required.';
    if (!form.email.trim())           next.email           = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email.';
    if (!form.phone.trim())           next.phone           = 'Phone is required.';
    if (!form.password)               next.password        = 'Password is required.';
    else if (form.password.length < 8) next.password       = 'Password must be at least 8 characters.';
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
        role: 'hospital',
        firstName: form.hospital_name,
        lastName: '',
        name: form.hospital_name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        address: form.address,
        registrationNumber: form.registration_number,
        hfrId: form.hfr_id || undefined,
        yearsOfService: form.years_of_service,
        services: form.services,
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
          background: `linear-gradient(135deg, ${CORAL_DARK} 0%, ${CORAL} 50%, #FF7043 100%)`,
          color: '#fff',
          py: { xs: 8, md: 12 },
          px: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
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
                label={t('hosp.hero.tag')}
                sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', mb: 2, fontWeight: 600 }}
              />
              <Typography variant="h2" sx={{ fontWeight: 800, lineHeight: 1.15, mb: 2, fontSize: { xs: '2rem', md: '3rem' } }}>
                {t('hosp.hero.title')}
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.88, mb: 4, fontWeight: 400, lineHeight: 1.6 }}>
                {t('hosp.hero.sub')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => document.getElementById('hospital-register-form')?.scrollIntoView({ behavior: 'smooth' })}
                  sx={{ bgcolor: '#fff', color: CORAL_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: '#FFE0D4' } }}
                >
                  {t('hosp.hero.cta')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => { setFormTab(0); document.getElementById('hospital-register-form')?.scrollIntoView({ behavior: 'smooth' }); }}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  {t('hosp.hero.signin')}
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '5 min',      label: t('hosp.hero.stat0') },
                  { value: '100%',       label: t('hosp.hero.stat1') },
                  { value: 'Real-time',  label: t('hosp.hero.stat2') },
                  { value: 'Zero',       label: t('hosp.hero.stat3') },
                ].map((stat) => (
                  <Grid item xs={6} key={stat.label}>
                    <Paper
                      elevation={0}
                      sx={{ p: 3, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.12)', textAlign: 'center', backdropFilter: 'blur(8px)' }}
                    >
                      <Typography variant="h4" sx={{ fontWeight: 800, color: '#fff', mb: 0.5 }}>{stat.value}</Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>{stat.label}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ── WORKFLOW STEPS ────────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('hosp.workflow.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          {t('hosp.workflow.sub')}
        </Typography>

        <Grid container spacing={4} alignItems="flex-start">
          <Grid item xs={12} md={5}>
            <Stepper orientation="vertical" nonLinear>
              {WORKFLOW_STEPS.map((step, i) => (
                <Step key={step.label} active>
                  <StepLabel
                    StepIconComponent={() => (
                      <Box
                        sx={{
                          width: 36, height: 36, borderRadius: '50%',
                          bgcolor: CORAL_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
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

          <Grid item xs={12} md={7}>
            {/* Visual patient journey card */}
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${CORAL_LIGHT}`, bgcolor: '#fff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                {t('hosp.journey.title')}
              </Typography>
              {[
                { step: '1', action: t('hosp.journey.step1.action'), detail: t('hosp.journey.step1.detail'), color: '#1565C0' },
                { step: '2', action: t('hosp.journey.step2.action'), detail: t('hosp.journey.step2.detail'), color: CORAL },
                { step: '3', action: t('hosp.journey.step3.action'), detail: t('hosp.journey.step3.detail'), color: '#6A1B9A' },
                { step: '4', action: t('hosp.journey.step4.action'), detail: t('hosp.journey.step4.detail'), color: '#C62828' },
                { step: '5', action: t('hosp.journey.step5.action'), detail: t('hosp.journey.step5.detail'), color: TEAL },
              ].map((item) => (
                <Box
                  key={item.step}
                  sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'flex-start' }}
                >
                  <Box
                    sx={{
                      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      bgcolor: item.color + '22', color: item.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '0.8rem',
                    }}
                  >
                    {item.step}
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

      {/* ── FEATURES ─────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 10 } }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('hosp.features.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('hosp.features.sub')}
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

      {/* ── DEPARTMENT LIFECYCLE ─────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          {t('hosp.dept.title')}
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 4 }}>
          {t('hosp.dept.sub')}
        </Typography>
        {DEPT_LIFECYCLE.map((d) => (
          <Accordion
            key={d.label}
            elevation={0}
            disableGutters
            sx={{ border: '1px solid #E8EDF2', mb: 1, borderRadius: '8px !important', '&:before': { display: 'none' } }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Chip
                  label={d.label}
                  size="small"
                  sx={{ bgcolor: d.color + '22', color: d.color, fontWeight: 700, fontSize: '0.72rem' }}
                />
                <Typography variant="body2" sx={{ color: NAVY, fontWeight: 500 }}>{d.desc}</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <List dense disablePadding>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: d.color }} /></ListItemIcon>
                  <ListItemText primary={t('hosp.dept.detail0')} />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: d.color }} /></ListItemIcon>
                  <ListItemText primary={t('hosp.dept.detail1')} />
                </ListItem>
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: d.color }} /></ListItemIcon>
                  <ListItemText primary={t('hosp.dept.detail2')} />
                </ListItem>
              </List>
            </AccordionDetails>
          </Accordion>
        ))}
      </Container>

      <Divider />

      {/* ── ECOSYSTEM ─────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('hosp.eco.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            {t('hosp.eco.sub')}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
            {/* left sources */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
              {ECOSYSTEM_LEFT.map((e) => (
                <Paper key={e.label} elevation={0}
                  sx={{ p: 2, borderRadius: 2, border: `2px solid ${e.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 170 }, width: { xs: '100%', sm: 'auto' } }}
                >
                  <Box sx={{ color: e.color }}>{e.icon}</Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
                </Paper>
              ))}
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
              <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
              <Typography variant="caption" sx={{ color: GRAY }}>{t('hosp.eco.connects')}</Typography>
            </Box>

            {/* hospital hub */}
            <Paper elevation={0}
              sx={{
                p: 3, borderRadius: 3,
                background: `linear-gradient(135deg, ${CORAL_LIGHT}, #FFD0BC)`,
                border: `2px solid ${CORAL}`,
                textAlign: 'center', minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' },
              }}
            >
              <LocalHospitalIcon sx={{ fontSize: 40, color: CORAL, mb: 0.5 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: CORAL_DARK }}>
                {t('hosp.eco.yourHospital')}
              </Typography>
            </Paper>

            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: { xs: 0, sm: 1 } }}>
              <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32, transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
              <Typography variant="caption" sx={{ color: GRAY }}>{t('hosp.eco.feeds')}</Typography>
            </Box>

            {/* right outputs */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
              {ECOSYSTEM_RIGHT.map((e) => (
                <Paper key={e.label} elevation={0}
                  sx={{ p: 2, borderRadius: 2, border: `2px solid ${e.color}`, display: 'flex', alignItems: 'center', gap: 1, minWidth: { xs: 'unset', sm: 170 }, width: { xs: '100%', sm: 'auto' } }}
                >
                  <Box sx={{ color: e.color }}>{e.icon}</Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
                </Paper>
              ))}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, flexWrap: 'wrap', mt: 4 }}>
            {['HL7 Compatible', 'FHIR R4', 'REST API', 'Real-time Notifications', 'CSV / PDF Export'].map((tag) => (
              <Chip key={tag} label={tag} size="small" sx={{ bgcolor: TEAL_LIGHT, color: TEAL, fontWeight: 600 }} />
            ))}
          </Box>
        </Container>
      </Box>

      <Divider />

      {/* ── TESTIMONIALS ──────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          {t('hosp.trusted')}
        </Typography>
        <Grid container spacing={3}>
          {TESTIMONIALS.map((t) => (
            <Grid item xs={12} sm={6} key={t.name}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                <Typography variant="body1" sx={{ color: GRAY, fontStyle: 'italic', mb: 2, lineHeight: 1.7 }}>
                  "{t.quote}"
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: CORAL, width: 40, height: 40, fontWeight: 700, fontSize: '0.85rem' }}>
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

      {/* ── PORTAL ACCESS ─────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: '#fff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="md">
          <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
            {t('hosp.portal.title')}
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 4 }}>
            {t('hosp.portal.sub')}
          </Typography>
          <Grid container spacing={3}>

            {/* Hospital Admin Login */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: `2px solid ${CORAL_LIGHT}`, height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: CORAL_LIGHT }}>
                    <LocalHospitalIcon sx={{ color: CORAL, fontSize: 28 }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY }}>{t('hosp.portal.adminTitle')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.7, flexGrow: 1 }}>
                  {t('hosp.portal.adminDesc')}
                </Typography>
                <Button
                  variant="contained" fullWidth
                  onClick={() => navigate('/login')}
                  sx={{ bgcolor: CORAL, fontWeight: 700, borderRadius: 2, py: 1.2, '&:hover': { bgcolor: CORAL_DARK } }}
                >
                  {t('hosp.portal.adminBtn')}
                </Button>
              </Paper>
            </Grid>

            {/* Department Login */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '2px solid #E8EDF2', height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#EDE7F6' }}>
                    <ApartmentIcon sx={{ color: '#6A1B9A', fontSize: 28 }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY }}>{t('hosp.portal.deptTitle')}</Typography>
                </Box>
                <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.7 }}>
                  {t('hosp.portal.deptDesc')}
                </Typography>
                <FormControl size="small" fullWidth>
                  <InputLabel>{t('hosp.portal.selectHosp')}</InputLabel>
                  <Select
                    value={selectedHospital}
                    label={t('hosp.portal.selectHosp')}
                    onChange={(e) => { setSelectedHospital(e.target.value); setSelectedDept(''); }}
                  >
                    {hospitals.map((h) => (
                      <MenuItem key={h.id} value={h.id}>
                        {h.name || h.firstName || h.first_name || h.email}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth disabled={!selectedHospital || loadingDepts}>
                  <InputLabel>{loadingDepts ? t('hosp.portal.loading') : t('hosp.portal.selectDept')}</InputLabel>
                  <Select
                    value={selectedDept}
                    label={loadingDepts ? t('hosp.portal.loading') : t('hosp.portal.selectDept')}
                    onChange={(e) => setSelectedDept(e.target.value)}
                  >
                    {departments.map((d) => (
                      <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="outlined" fullWidth
                  disabled={!selectedDept}
                  onClick={() => navigate(`/department/${selectedDept}/login`)}
                  sx={{ borderColor: '#6A1B9A', color: '#6A1B9A', fontWeight: 700, borderRadius: 2, py: 1.2, '&:hover': { bgcolor: '#EDE7F6', borderColor: '#6A1B9A' } }}
                >
                  {t('hosp.portal.gotoBtn')}
                </Button>
                <Typography variant="caption" sx={{ color: GRAY, textAlign: 'center' }}>
                  {t('hosp.portal.newDept')}{' '}
                  <Box component="span" onClick={() => navigate('/department/access')}
                    sx={{ color: CORAL, cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                  >
                    {t('hosp.portal.regHere')}
                  </Box>
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Divider />

      {/* ── SIGN IN / REGISTER FORM ──────────────────────────────────── */}
      <Box
        id="hospital-register-form"
        sx={{ bgcolor: CORAL_LIGHT, py: { xs: 6, md: 10 } }}
      >
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <LocalHospitalIcon sx={{ fontSize: 48, color: CORAL, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              Hospital Admin Portal
            </Typography>
            <Typography sx={{ color: GRAY }}>
              Sign in to manage your hospital, or register a new hospital.
            </Typography>
          </Box>

          {/* Tab switcher */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: `1px solid #FFCCBC`, mb: 3, overflow: 'hidden' }}>
            <Tabs
              value={formTab}
              onChange={(_, v) => setFormTab(v)}
              variant="fullWidth"
              sx={{ bgcolor: '#fff', borderBottom: `1px solid #FFCCBC` }}
              TabIndicatorProps={{ style: { backgroundColor: CORAL } }}
            >
              <Tab label="Sign In" sx={{ fontWeight: 600, color: formTab === 0 ? CORAL : GRAY }} />
              <Tab label="Register Hospital" sx={{ fontWeight: 600, color: formTab === 1 ? CORAL : GRAY }} />
            </Tabs>

            {/* ── SIGN IN PANEL ── */}
            {formTab === 0 && (
              <Box sx={{ p: { xs: 3, sm: 4 } }}>
                <Box component="form" onSubmit={handleLoginSubmit} noValidate>
                  {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}
                  <TextField
                    fullWidth required
                    label="Hospital Admin Email"
                    name="email"
                    type="email"
                    value={loginForm.email}
                    onChange={handleLoginChange}
                    size="small"
                    sx={{ mb: 2 }}
                    autoComplete="email"
                  />
                  <TextField
                    fullWidth required
                    label="Password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginForm.password}
                    onChange={handleLoginChange}
                    size="small"
                    sx={{ mb: 3 }}
                    autoComplete="current-password"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowLoginPassword((s) => !s)} edge="end" size="small">
                            {showLoginPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    disabled={loginLoading}
                    sx={{ bgcolor: CORAL, '&:hover': { bgcolor: CORAL_DARK }, fontWeight: 700, py: 1.2, borderRadius: 2 }}
                  >
                    {loginLoading ? <CircularProgress size={22} color="inherit" /> : 'Sign In to Hospital Portal'}
                  </Button>
                  <Typography variant="body2" sx={{ mt: 2, textAlign: 'center', color: GRAY }}>
                    Don't have an account?{' '}
                    <Button size="small" onClick={() => setFormTab(1)} sx={{ color: CORAL, p: 0, minWidth: 0, fontWeight: 600, textTransform: 'none' }}>
                      Register your hospital
                    </Button>
                  </Typography>
                </Box>
              </Box>
            )}

            {/* ── REGISTER PANEL ── */}
            {formTab === 1 && (
          <Box sx={{ p: { xs: 3, sm: 4 } }}>
          {submitted ? (
            <Paper elevation={0} sx={{ p: 4, borderRadius: 3, textAlign: 'center' }}>
              <CheckCircleIcon sx={{ fontSize: 56, color: TEAL, mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                {t('hosp.form.success.title')}
              </Typography>
              <Typography sx={{ color: GRAY, mb: 3 }}>
                {t('hosp.form.success.sub')}
              </Typography>
              <Button variant="outlined" onClick={() => navigate('/')} sx={{ borderColor: CORAL, color: CORAL }}>
                {t('hosp.form.backHome')}
              </Button>
            </Paper>
          ) : (
            <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3, border: `1px solid #FFCCBC` }}>
              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Grid container spacing={2}>
                  {/* Hospital name */}
                  <Grid item xs={12}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.name')}
                      name="hospital_name"
                      value={form.hospital_name}
                      onChange={handleChange}
                      error={!!errors.hospital_name}
                      helperText={errors.hospital_name}
                      size="small"
                      placeholder="e.g. Apollo Multispeciality Hospital"
                    />
                  </Grid>

                  {/* Contact person */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.contact')}
                      name="contact_name"
                      value={form.contact_name}
                      onChange={handleChange}
                      error={!!errors.contact_name}
                      helperText={errors.contact_name}
                      size="small"
                    />
                  </Grid>

                  {/* Email */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.email')}
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      error={!!errors.email}
                      helperText={errors.email}
                      size="small"
                    />
                  </Grid>

                  {/* Phone */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.phone')}
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      error={!!errors.phone}
                      helperText={errors.phone}
                      size="small"
                    />
                  </Grid>

                  {/* Registration number */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label={t('hosp.form.regNo')}
                      name="registration_number"
                      value={form.registration_number}
                      onChange={handleChange}
                      size="small"
                      placeholder="e.g. NABH-2021-XXXX"
                    />
                  </Grid>

                  {/* HFR ID (ABDM Health Facility Registry) */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="HFR ID (ABDM Health Facility Registry)"
                      name="hfr_id"
                      value={form.hfr_id}
                      onChange={handleChange}
                      size="small"
                      placeholder="e.g. HFR-IN-MH-12345"
                      helperText="Register at facility.abdm.gov.in — required for ABDM M1 certification"
                    />
                  </Grid>

                  {/* Address */}
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label={t('hosp.form.address')}
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      size="small"
                    />
                  </Grid>

                  {/* Years of service */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label={t('hosp.form.years')}
                      name="years_of_service"
                      type="number"
                      value={form.years_of_service}
                      onChange={handleChange}
                      size="small"
                      inputProps={{ min: 0 }}
                    />
                  </Grid>

                  {/* Services */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth select
                      label={t('hosp.form.services')}
                      name="services"
                      SelectProps={{ multiple: true, value: form.services, onChange: handleServicesChange }}
                      size="small"
                      helperText="Select all that apply"
                    >
                      {SERVICES_OPTIONS.map((svc) => (
                        <MenuItem key={svc} value={svc}>{svc}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  {/* Password */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.password')}
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={handleChange}
                      error={!!errors.password}
                      helperText={errors.password || t('hosp.form.passwordHint')}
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

                  {/* Confirm password */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth required
                      label={t('hosp.form.confirm')}
                      name="confirmPassword"
                      type="password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      error={!!errors.confirmPassword}
                      helperText={errors.confirmPassword}
                      size="small"
                    />
                  </Grid>

                  {/* Error */}
                  {formError && (
                    <Grid item xs={12}>
                      <Alert severity="error">{formError}</Alert>
                    </Grid>
                  )}

                  {/* Submit */}
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      fullWidth variant="contained" size="large"
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : null}
                      sx={{
                        bgcolor: CORAL, fontWeight: 700, borderRadius: 2, py: 1.5,
                        '&:hover': { bgcolor: CORAL_DARK },
                      }}
                    >
                      {loading ? t('hosp.form.creating') : t('hosp.form.submit')}
                    </Button>
                  </Grid>

                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: GRAY, display: 'block', textAlign: 'center' }}>
                      {t('hosp.form.alreadyReg')}{' '}
                      <Box
                        component="span"
                        onClick={() => setFormTab(0)}
                        sx={{ color: CORAL, cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                      >
                        {t('hosp.form.signinLink')}
                      </Box>
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          )}
          </Box>
        )}
          </Paper>
        </Container>
      </Box>

      {/* ── BOTTOM CTA ────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: NAVY, color: '#fff', py: { xs: 6, md: 8 }, textAlign: 'center', px: 2 }}>
        <DashboardIcon sx={{ fontSize: 48, color: CORAL_LIGHT, mb: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
          Start Transforming Patient Care Today
        </Typography>
        <Typography sx={{ opacity: 0.8, mb: 4, maxWidth: 520, mx: 'auto' }}>
          Join hospitals already delivering faster, smarter, and more connected care on GeoMedico.
          Setup takes less than a day — no infrastructure changes required.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained" size="large"
            onClick={() => document.getElementById('hospital-register-form')?.scrollIntoView({ behavior: 'smooth' })}
            sx={{ bgcolor: CORAL, fontWeight: 700, px: 5, borderRadius: 2, '&:hover': { bgcolor: CORAL_DARK } }}
          >
            Get Started
          </Button>
          <Button
            variant="outlined" size="large"
            onClick={() => navigate('/request-demo')}
            sx={{ borderColor: 'rgba(255,255,255,0.5)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}
          >
            Request a Demo
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
