import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Divider, Avatar, Alert, CircularProgress,
  Tabs, Tab, InputAdornment, IconButton, List, ListItem,
  ListItemIcon, ListItemText,
} from '@mui/material';
import {
  AirportShuttle as AirportShuttleIcon,
  LocalHospital as LocalHospitalIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  MyLocation as MyLocationIcon,
  Speed as SpeedIcon,
  Notifications as NotificationsIcon,
  Timeline as TimelineIcon,
  Group as GroupIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
  DirectionsCar as DirectionsCarIcon,
  Map as MapIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ── colour palette ────────────────────────────────────────────────────────
const RED        = '#C62828';
const RED_DARK   = '#B71C1C';
const RED_LIGHT  = '#FFF8F8';
const RED_BORDER = '#FFCDD2';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#FFF8F8';
const GREEN      = '#2E7D32';
const TEAL       = '#00796B';

// ── vehicle type options ──────────────────────────────────────────────────
const VEHICLE_TYPES = [
  { value: 'ambulance',      label: 'Ambulance (ALS/BLS)' },
  { value: 'critical_care',  label: 'Critical Care Unit' },
  { value: 'transport_van',  label: 'Patient Transport Van' },
  { value: 'wheelchair_van', label: 'Wheelchair-Accessible Van' },
  { value: 'motorbike',      label: 'Emergency Motorbike' },
];

// ── testimonials ──────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Arjun Kumar',
    role: 'Senior Ambulance Driver, Mumbai',
    avatar: 'AK',
    color: RED,
    quote: 'The live dispatch system cut our response time by 35%. I get turn-by-turn navigation and real-time patient details before I even reach the pickup point.',
  },
  {
    name: 'Priya Singh',
    role: 'Paramedic, City Emergency Services',
    avatar: 'PS',
    color: TEAL,
    quote: 'Patient vitals come through on my tablet the moment the hospital uploads them. No more paper forms — everything is digital and instant.',
  },
  {
    name: 'Suresh Sharma',
    role: 'Fleet Manager, Rapid Response Ambulance',
    avatar: 'SS',
    color: GREEN,
    quote: 'Managing 40 vehicles from one dashboard was a dream. Maintenance alerts, driver availability, and live GPS — all in one place.',
  },
];

// ── features ──────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: <MyLocationIcon sx={{ fontSize: 36, color: RED }} />,
    title: 'Real-Time GPS Dispatch',
    desc: 'Nearest available unit is auto-assigned using live location data. Dispatch with one click.',
  },
  {
    icon: <MapIcon sx={{ fontSize: 36, color: TEAL }} />,
    title: 'Live Fleet Tracking',
    desc: 'Monitor every vehicle on a live map. See speed, status, and ETA for all active units.',
  },
  {
    icon: <NotificationsIcon sx={{ fontSize: 36, color: '#E65100' }} />,
    title: 'Instant Alerts',
    desc: 'Critical job notifications via push, SMS, and in-app. Drivers never miss an assignment.',
  },
  {
    icon: <TimelineIcon sx={{ fontSize: 36, color: '#6A1B9A' }} />,
    title: 'Trip History & Analytics',
    desc: 'Full audit trail for every trip. Response time reports, driver performance, and fleet utilisation.',
  },
  {
    icon: <DirectionsCarIcon sx={{ fontSize: 36, color: GREEN }} />,
    title: 'Fleet Maintenance Scheduler',
    desc: 'Track insurance, fitness certificate, and permit expiry. Get alerts before deadlines.',
  },
  {
    icon: <LocalHospitalIcon sx={{ fontSize: 36, color: '#1565C0' }} />,
    title: 'Hospital Integration',
    desc: 'Seamless handoff with GeoMedico hospitals. Patient data flows from ambulance to ER automatically.',
  },
];

// ── workflow steps ─────────────────────────────────────────────────────────
const WORKFLOW_STEPS = [
  {
    label: 'Emergency Call Received',
    icon: <NotificationsIcon sx={{ color: RED }} />,
    description: 'Dispatch centre receives emergency request. System immediately identifies nearest available unit.',
  },
  {
    label: 'Driver Notified',
    icon: <AirportShuttleIcon sx={{ color: RED }} />,
    description: 'Driver gets instant push notification with patient details, pickup address, and navigation.',
  },
  {
    label: 'Live Tracking Active',
    icon: <MyLocationIcon sx={{ color: TEAL }} />,
    description: 'Dispatcher and hospital track the ambulance in real time. ETA shown on hospital dashboard.',
  },
  {
    label: 'Handoff & Record',
    icon: <LocalHospitalIcon sx={{ color: '#1565C0' }} />,
    description: 'Patient delivered. Trip data, vitals, and timestamps auto-logged for compliance and billing.',
  },
];

// ── role descriptions ─────────────────────────────────────────────────────
const USER_TYPES = [
  {
    label: 'Super Admin / Org Admin',
    icon: <AdminPanelSettingsIcon />,
    color: RED,
    desc: 'Full platform control — manage fleet, drivers, dispatchers, and analytics.',
  },
  {
    label: 'Dispatcher / Fleet Manager',
    icon: <MapIcon />,
    color: TEAL,
    desc: 'Assign jobs, track vehicles live, manage duty rosters and maintenance.',
  },
  {
    label: 'Driver / Paramedic / EMT',
    icon: <AirportShuttleIcon />,
    color: GREEN,
    desc: 'Receive job alerts, navigate to patients, and log trip outcomes on the go.',
  },
];

export default function TransportationPartner() {
  const navigate = useNavigate();
  const { login, register, user } = useAuth();

  // tab: 0 = Sign In, 1 = Register as Driver
  const [tab, setTab] = useState(0);

  // login form
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // register form
  const [regForm, setRegForm] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    driverLicenseNumber: '', driverLicenseExpiry: '',
    driverVehicleType: '', driverVehicleReg: '', city: '',
    password: '', confirmPassword: '',
  });
  const [regErrors, setRegErrors]   = useState({});
  const [regError, setRegError]     = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regDone, setRegDone]       = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  // ── handlers ──────────────────────────────────────────────────────────────
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      // Try admin login first (SUPER_ADMIN, ORG_ADMIN, DISPATCHER, FLEET_MANAGER)
      let resp = null;
      let entityType = 'admin';
      try {
        resp = await fetch('/ambulance/api/v1/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: loginForm.email, password: loginForm.password }),
        });
        if (!resp.ok) {
          // If admin login fails, try staff (DRIVER, EMT, PARAMEDIC)
          resp = await fetch('/ambulance/api/v1/staff/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: loginForm.email, password: loginForm.password }),
          });
          entityType = 'staff';
        }
      } catch {
        resp = null;
      }

      if (!resp || !resp.ok) {
        const errData = resp ? await resp.json() : {};
        setLoginError(errData.message || 'Login failed. Check your credentials and try again.');
        setLoginLoading(false);
        return;
      }

      const data = await resp.json();
      if (data.success) {
        // Store token for ambulance app and redirect
        localStorage.setItem('ambulance_token', data.data.token);
        localStorage.setItem('ambulance_user', JSON.stringify({
          ...(entityType === 'admin' ? data.data.admin : data.data.staff),
          token: data.data.token,
          entityType,
        }));
        // Redirect to ambulance portal (admin dashboard or driver view)
        window.location.href = entityType === 'staff' ? '/ambulance/driver' : '/ambulance/admin';
      } else {
        setLoginError(data.message || 'Login failed.');
      }
    } catch {
      setLoginError('Unable to connect. Please try again.');
    }
    setLoginLoading(false);
  };

  const validateReg = () => {
    const errs = {};
    if (!regForm.first_name.trim())          errs.first_name          = 'First name is required.';
    if (!regForm.last_name.trim())           errs.last_name           = 'Last name is required.';
    if (!regForm.email.trim())               errs.email               = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email)) errs.email = 'Enter a valid email.';
    if (!regForm.phone.trim())               errs.phone               = 'Phone is required.';
    if (!regForm.driverLicenseNumber.trim()) errs.driverLicenseNumber = 'Driving licence number is required.';
    if (!regForm.driverVehicleType)          errs.driverVehicleType   = 'Vehicle type is required.';
    if (!regForm.password)                   errs.password            = 'Password is required.';
    else if (regForm.password.length < 8)    errs.password            = 'Minimum 8 characters.';
    if (regForm.password !== regForm.confirmPassword) errs.confirmPassword = 'Passwords do not match.';
    return errs;
  };

  const handleRegSubmit = async (e) => {
    e.preventDefault();
    const v = validateReg();
    if (Object.keys(v).length) { setRegErrors(v); return; }
    setRegLoading(true);
    setRegError('');
    try {
      const driverInfo = [
        regForm.driverLicenseNumber ? `License: ${regForm.driverLicenseNumber}` : '',
        regForm.driverVehicleType   ? `Vehicle: ${regForm.driverVehicleType}`   : '',
        regForm.driverVehicleReg    ? `Reg: ${regForm.driverVehicleReg}`         : '',
        regForm.city                ? `City: ${regForm.city}`                    : '',
        regForm.driverLicenseExpiry ? `Expiry: ${regForm.driverLicenseExpiry}`   : '',
      ].filter(Boolean).join(' | ');

      const result = await register({
        role: 'driver',
        firstName: regForm.first_name,
        lastName:  regForm.last_name,
        email:     regForm.email,
        password:  regForm.password,
        phone:     regForm.phone,
        address:   driverInfo,
      });
      if (result.success) {
        setRegDone(true);
      } else {
        setRegError(result.error || 'Registration failed. Please try again.');
      }
    } catch {
      setRegError('Registration failed. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  const scrollToForm = () =>
    document.getElementById('transport-auth-form')?.scrollIntoView({ behavior: 'smooth' });

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${RED_DARK} 0%, ${RED} 55%, #E53935 100%)`,
          color: '#fff',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label="GEO-Transport — Emergency Dispatch Platform"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700, mb: 2 }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.2 }}
              >
                Medical Transportation Portal
              </Typography>
              <Typography
                variant="h6"
                sx={{ color: 'rgba(255,255,255,0.85)', mb: 4, fontWeight: 400, lineHeight: 1.7, maxWidth: 560 }}
              >
                Real-time ambulance dispatch, live fleet tracking, and seamless hospital handoff — all in one platform for drivers, dispatchers, and fleet managers.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained" size="large"
                  onClick={scrollToForm}
                  sx={{ bgcolor: '#fff', color: RED_DARK, fontWeight: 700, borderRadius: 2, px: 4, '&:hover': { bgcolor: RED_LIGHT } }}
                >
                  Sign In
                </Button>
                <Button
                  variant="outlined" size="large"
                  onClick={() => { setTab(1); setTimeout(scrollToForm, 100); }}
                  sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#fff', fontWeight: 600, borderRadius: 2, px: 4, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Register as Driver
                </Button>
              </Box>
            </Grid>

            {/* stats */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '< 3 min', label: 'Average dispatch time' },
                  { value: 'Live',    label: 'GPS fleet tracking' },
                  { value: '24/7',    label: 'Emergency availability' },
                  { value: '100%',    label: 'Digital trip records' },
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

      {/* ── WHO CAN USE THIS PORTAL ────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          Who Uses GEO-Transport?
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          One login portal for every role in medical transportation.
        </Typography>
        <Grid container spacing={3} justifyContent="center">
          {USER_TYPES.map((u) => (
            <Grid item xs={12} sm={6} md={4} key={u.label}>
              <Paper
                elevation={0}
                sx={{
                  p: 3, borderRadius: 3, height: '100%',
                  border: `2px solid ${u.color}22`,
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: u.color, boxShadow: `0 4px 20px ${u.color}33`, transform: 'translateY(-2px)' },
                }}
              >
                <Box sx={{ color: u.color, mb: 1.5 }}>{u.icon}</Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 0.5 }}>{u.label}</Typography>
                <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.6 }}>{u.desc}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Divider />

      {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1, textAlign: 'center' }}>
          How It Works
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          From emergency call to hospital handoff — fully automated.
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
                          bgcolor: RED_LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${RED}`,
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

          {/* shift timeline */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: `1.5px solid ${RED_BORDER}`, bgcolor: '#fff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY, mb: 2 }}>
                A Driver's Shift — Powered by GEO
              </Typography>
              {[
                { time: '06:00', action: 'Shift Start & Vehicle Check', detail: 'Log on to app, confirm vehicle status and equipment', color: RED },
                { time: '07:42', action: 'Emergency Dispatch Received', detail: 'Notification: patient at 14 Main St — cardiac emergency', color: '#E53935' },
                { time: '07:55', action: 'Arrived & Assessed', detail: 'Patient details, allergies, and vitals pulled automatically', color: TEAL },
                { time: '08:12', action: 'En Route to Hospital', detail: 'Live ETA sent to ER. Patient handoff notes prepared', color: '#1565C0' },
                { time: '08:28', action: 'Trip Completed & Logged', detail: 'Digital record signed, vehicle back to available status', color: GREEN },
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
            Platform Features
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            Everything your ambulance organisation needs — in one system.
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

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY, mb: 5, textAlign: 'center' }}>
          What Our Teams Say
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

      <Divider />

      {/* ── AUTH FORM ─────────────────────────────────────────────────────── */}
      <Box id="transport-auth-form" sx={{ bgcolor: RED_LIGHT, py: { xs: 6, md: 10 } }}>
        <Container maxWidth="sm">

          {/* ── LOGGED-IN STATE ───────────────────────────────────────── */}
          {user && ['driver', 'staff', 'admin', 'superadmin'].includes(user.role) && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${RED_BORDER}`, bgcolor: '#fff', p: 4, textAlign: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                Logged in to GeoMedico as {user.firstName || user.first_name} ({user.role})
              </Typography>
              <Button variant="contained" sx={{ bgcolor: RED, '&:hover': { bgcolor: RED_DARK }, mr: 1 }} onClick={() => { window.location.href = '/ambulance/admin'; }}>
                Open Ambulance Portal
              </Button>
            </Paper>
          )}

          {/* ── NOT LOGGED IN: SIGN IN / REGISTER FORM ───────────────── */}
          {(!user || !['driver', 'staff', 'admin', 'superadmin'].includes(user.role)) && (
            <>

          {/* header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Box
              sx={{
                width: 72, height: 72, borderRadius: '50%', mx: 'auto', mb: 2,
                background: `linear-gradient(135deg, ${RED_DARK}, ${RED})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <AirportShuttleIcon sx={{ fontSize: 36, color: '#fff' }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              GEO-Transport Portal
            </Typography>
            <Typography variant="body1" sx={{ color: GRAY }}>
              Sign in to your transport account or register as a new driver.
            </Typography>
          </Box>

          <Paper elevation={0} sx={{ borderRadius: 3, border: `1.5px solid ${RED_BORDER}`, bgcolor: '#fff', overflow: 'hidden' }}>

            {/* tabs */}
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="fullWidth"
              sx={{
                borderBottom: `1px solid ${RED_BORDER}`,
                '& .MuiTab-root': { fontWeight: 700, fontSize: '0.9rem', py: 2 },
                '& .MuiTabs-indicator': { bgcolor: RED },
                '& .Mui-selected': { color: `${RED} !important` },
              }}
            >
              <Tab label="Sign In" />
              <Tab label="Register as Driver" />
            </Tabs>

            <Box sx={{ p: 4 }}>

              {/* ── SIGN IN TAB ───────────────────────────────────────────── */}
              {tab === 0 && (
                <Box component="form" onSubmit={handleLoginSubmit}>
                  {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}

                  <Alert severity="info" icon={<AdminPanelSettingsIcon fontSize="inherit" />} sx={{ mb: 3, bgcolor: RED_LIGHT, color: RED_DARK, border: `1px solid ${RED_BORDER}` }}>
                    <Typography variant="caption" fontWeight={600}>
                      Admin, Dispatcher, Fleet Manager, Driver, Paramedic &amp; EMT — all use this form.
                    </Typography>
                  </Alert>

                  <TextField
                    fullWidth margin="normal" required
                    label="Email Address" type="email"
                    autoComplete="email" autoFocus
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  />
                  <TextField
                    fullWidth margin="normal" required
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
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
                    sx={{
                      mt: 3, mb: 2, fontWeight: 700, borderRadius: 2, py: 1.5,
                      bgcolor: RED, '&:hover': { bgcolor: RED_DARK },
                    }}
                  >
                    {loginLoading ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
                  </Button>

                  <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY, mt: 2 }}>
                    New driver?{' '}
                    <Box component="span"
                      onClick={() => setTab(1)}
                      sx={{ color: RED, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Register here
                    </Box>
                  </Typography>
                </Box>
              )}

              {/* ── REGISTER TAB ──────────────────────────────────────────── */}
              {tab === 1 && (
                regDone ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <CheckCircleIcon sx={{ fontSize: 64, color: GREEN, mb: 2 }} />
                    <Typography variant="h5" fontWeight={700} color={NAVY} mb={1}>
                      Registration Submitted!
                    </Typography>
                    <Typography variant="body1" color={GRAY} mb={3}>
                      Your account is pending admin approval. You'll receive an email once your account is activated.
                    </Typography>
                    <Button
                      variant="contained" size="large"
                      onClick={() => { setRegDone(false); setTab(0); }}
                      sx={{ bgcolor: RED, fontWeight: 700, borderRadius: 2, '&:hover': { bgcolor: RED_DARK } }}
                    >
                      Back to Sign In
                    </Button>
                  </Box>
                ) : (
                  <Box component="form" onSubmit={handleRegSubmit}>
                    {regError && <Alert severity="error" sx={{ mb: 2 }}>{regError}</Alert>}
                    <Typography variant="subtitle2" sx={{ color: GRAY, mb: 2 }}>
                      Fill in your details below. Your account will be reviewed by a fleet administrator.
                    </Typography>

                    {/* Personal Info */}
                    <Typography variant="caption" sx={{ color: RED, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Personal Information
                    </Typography>
                    <Grid container spacing={2} sx={{ mt: 0.5, mb: 2 }}>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth required size="small" label="First Name" name="first_name"
                          value={regForm.first_name}
                          onChange={(e) => { setRegForm((p) => ({ ...p, first_name: e.target.value })); setRegErrors((p) => ({ ...p, first_name: '' })); }}
                          error={!!regErrors.first_name} helperText={regErrors.first_name}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth required size="small" label="Last Name" name="last_name"
                          value={regForm.last_name}
                          onChange={(e) => { setRegForm((p) => ({ ...p, last_name: e.target.value })); setRegErrors((p) => ({ ...p, last_name: '' })); }}
                          error={!!regErrors.last_name} helperText={regErrors.last_name}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth required size="small" label="Email Address" type="email" name="email"
                          value={regForm.email}
                          onChange={(e) => { setRegForm((p) => ({ ...p, email: e.target.value })); setRegErrors((p) => ({ ...p, email: '' })); }}
                          error={!!regErrors.email} helperText={regErrors.email}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth required size="small" label="Phone Number" name="phone"
                          value={regForm.phone}
                          onChange={(e) => { setRegForm((p) => ({ ...p, phone: e.target.value })); setRegErrors((p) => ({ ...p, phone: '' })); }}
                          error={!!regErrors.phone} helperText={regErrors.phone}
                        />
                      </Grid>
                    </Grid>

                    {/* Driver / Vehicle Info */}
                    <Typography variant="caption" sx={{ color: RED, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Driver &amp; Vehicle Details
                    </Typography>
                    <Grid container spacing={2} sx={{ mt: 0.5, mb: 2 }}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth required size="small" label="Driving Licence Number" name="driverLicenseNumber"
                          value={regForm.driverLicenseNumber}
                          onChange={(e) => { setRegForm((p) => ({ ...p, driverLicenseNumber: e.target.value })); setRegErrors((p) => ({ ...p, driverLicenseNumber: '' })); }}
                          error={!!regErrors.driverLicenseNumber} helperText={regErrors.driverLicenseNumber}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth size="small" label="Licence Expiry Date" type="date" name="driverLicenseExpiry"
                          value={regForm.driverLicenseExpiry}
                          onChange={(e) => setRegForm((p) => ({ ...p, driverLicenseExpiry: e.target.value }))}
                          InputLabelProps={{ shrink: true }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth required size="small" select label="Vehicle Type" name="driverVehicleType"
                          value={regForm.driverVehicleType}
                          onChange={(e) => { setRegForm((p) => ({ ...p, driverVehicleType: e.target.value })); setRegErrors((p) => ({ ...p, driverVehicleType: '' })); }}
                          error={!!regErrors.driverVehicleType} helperText={regErrors.driverVehicleType}
                        >
                          {VEHICLE_TYPES.map((vt) => (
                            <MenuItem key={vt.value} value={vt.value}>{vt.label}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth size="small" label="Vehicle Registration No." name="driverVehicleReg"
                          value={regForm.driverVehicleReg}
                          onChange={(e) => setRegForm((p) => ({ ...p, driverVehicleReg: e.target.value }))}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth size="small" label="City / Base Location" name="city"
                          value={regForm.city}
                          onChange={(e) => setRegForm((p) => ({ ...p, city: e.target.value }))}
                        />
                      </Grid>
                    </Grid>

                    {/* Password */}
                    <Typography variant="caption" sx={{ color: RED, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Set Password
                    </Typography>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth required size="small" label="Password"
                          type={showRegPass ? 'text' : 'password'}
                          value={regForm.password}
                          onChange={(e) => { setRegForm((p) => ({ ...p, password: e.target.value })); setRegErrors((p) => ({ ...p, password: '' })); }}
                          error={!!regErrors.password} helperText={regErrors.password}
                          InputProps={{
                            endAdornment: (
                              <InputAdornment position="end">
                                <IconButton onClick={() => setShowRegPass((v) => !v)} edge="end" size="small">
                                  {showRegPass ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                                </IconButton>
                              </InputAdornment>
                            ),
                          }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth required size="small" label="Confirm Password"
                          type="password"
                          value={regForm.confirmPassword}
                          onChange={(e) => { setRegForm((p) => ({ ...p, confirmPassword: e.target.value })); setRegErrors((p) => ({ ...p, confirmPassword: '' })); }}
                          error={!!regErrors.confirmPassword} helperText={regErrors.confirmPassword}
                        />
                      </Grid>
                    </Grid>

                    <Button
                      type="submit" fullWidth variant="contained" size="large"
                      disabled={regLoading}
                      sx={{ mt: 3, mb: 2, fontWeight: 700, borderRadius: 2, py: 1.5, bgcolor: RED, '&:hover': { bgcolor: RED_DARK } }}
                    >
                      {regLoading ? <CircularProgress size={22} color="inherit" /> : 'Submit Registration'}
                    </Button>

                    <Typography variant="body2" sx={{ textAlign: 'center', color: GRAY }}>
                      Already have an account?{' '}
                      <Box component="span"
                        onClick={() => setTab(0)}
                        sx={{ color: RED, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        Sign in
                      </Box>
                    </Typography>
                  </Box>
                )
              )}
            </Box>
          </Paper>

          {/* back link */}
          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Button
              component={Link} to="/login"
              variant="text"
              sx={{ color: GRAY, fontWeight: 600 }}
              startIcon={<ArrowForwardIcon sx={{ transform: 'rotate(180deg)' }} />}
            >
              Back to main login
            </Button>
          </Box>
          </>
          )}
        </Container>
      </Box>

    </Box>
  );
}
