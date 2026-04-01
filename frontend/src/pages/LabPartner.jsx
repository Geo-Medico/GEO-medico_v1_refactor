import React, { useState } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  TextField, MenuItem, Stepper, Step, StepLabel, StepContent,
  Accordion, AccordionSummary, AccordionDetails, Divider, Avatar,
  List, ListItem, ListItemIcon, ListItemText,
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
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// ── colour palette (matches Landing.jsx) ───────────────────────────────────
const TEAL       = '#00796B';
const TEAL_DARK  = '#004D40';
const TEAL_LIGHT = '#E0F2F1';
const PURPLE     = '#6A1B9A';
const PURPLE_DARK= '#4A148C';
const PURPLE_LIGHT='#F3E5F5';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';
const CORAL      = '#FF6B6B';

// ── workflow steps ─────────────────────────────────────────────────────────
const WORKFLOW_STEPS = [
  {
    label: 'Test Request Received',
    icon: <AssignmentIcon sx={{ color: PURPLE }} />,
    description:
      'Doctors and hospitals transmit diagnostic test orders directly into your lab queue via our integration layer — zero phone calls, zero faxes.',
  },
  {
    label: 'Assign & Schedule',
    icon: <PersonSearchIcon sx={{ color: PURPLE }} />,
    description:
      'Lab staff review the queue, assign tests to technicians, and confirm turnaround estimates. Patients receive automated SMS/email notifications.',
  },
  {
    label: 'Perform & Upload Results',
    icon: <BiotechIcon sx={{ color: PURPLE }} />,
    description:
      'Technicians log result values or attach PDF/image reports. AI-assisted normal-range flagging highlights critical values instantly.',
  },
  {
    label: 'Doctor & Patient Notified',
    icon: <NotificationsIcon sx={{ color: PURPLE }} />,
    description:
      "Results are pushed to the requesting doctor's dashboard and patient portal in real time. Doctors can act on findings and update medications without leaving the platform.",
  },
];

// ── feature cards ──────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: <AssignmentIcon sx={{ fontSize: 36, color: PURPLE }} />,
    title: 'Unified Test Queue',
    desc: 'Receive test requests from hospitals, clinics, virtual care centres, and individual doctors in a single organised queue.',
  },
  {
    icon: <BiotechIcon sx={{ fontSize: 36, color: TEAL }} />,
    title: 'Result Entry & Attachments',
    desc: 'Enter structured result values with units and normal ranges, or upload scanned reports — all version-controlled.',
  },
  {
    icon: <IntegrationIcon sx={{ fontSize: 36, color: CORAL }} />,
    title: 'Multi-Source Integration',
    desc: 'Connects seamlessly with appointment data, virtual-care sessions, and home-care workflows via REST & HL7-compatible APIs.',
  },
  {
    icon: <BarChartIcon sx={{ fontSize: 36, color: '#1565C0' }} />,
    title: 'Analytics Dashboard',
    desc: 'Track test volumes, turnaround time, pending requests, and technician workload with built-in charts and exports.',
  },
  {
    icon: <SecurityIcon sx={{ fontSize: 36, color: '#2E7D32' }} />,
    title: 'Compliance & Audit Trail',
    desc: 'Every action is timestamped and attributed, satisfying HIPAA, ISO 15189, and local regulatory requirements.',
  },
  {
    icon: <SpeedIcon sx={{ fontSize: 36, color: '#E65100' }} />,
    title: 'Faster TAT',
    desc: 'Digital handoffs eliminate manual transcription errors and cut average turnaround time by up to 40%.',
  },
];

// ── integration ecosystem ──────────────────────────────────────────────────
const ECOSYSTEM = [
  { label: 'Hospital / Clinic', icon: <LocalHospitalIcon />, color: CORAL },
  { label: 'Virtual Care', icon: <MedicalServicesIcon />, color: '#00838F' },
  { label: 'Individual Doctor', icon: <PersonIcon />, color: '#1565C0' },
];

// ── status lifecycle ───────────────────────────────────────────────────────
const STATUS_LIFECYCLE = [
  { label: 'pending',     color: '#FF8F00', desc: 'Test request created by doctor.' },
  { label: 'assigned',    color: '#1565C0', desc: 'Technician assigned; sample collection scheduled.' },
  { label: 'in_progress', color: '#6A1B9A', desc: 'Sample analysis underway in the lab.' },
  { label: 'completed',   color: '#2E7D32', desc: 'Results entered and verified.' },
  { label: 'delivered',   color: '#00796B', desc: 'Doctor and patient notified; record updated.' },
];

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

  const [form, setForm] = useState({
    lab_name: '',
    contact_name: '',
    email: '',
    phone: '',
    license_number: '',
    address: '',
    specialization: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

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
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const v = validate();
    if (Object.keys(v).length) { setErrors(v); return; }
    // Navigate to /request-demo with prefilled state so RequestDemo can pick it up
    navigate('/request-demo', {
      state: {
        prefill: {
          name:    form.contact_name,
          email:   form.email,
          phone:   form.phone,
          message: `Lab: ${form.lab_name} | License: ${form.license_number} | Specialization: ${form.specialization}\n\n${form.message}`,
        },
      },
    });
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
                label="Lab & Diagnostics Partner Programme"
                sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', mb: 2, fontWeight: 600 }}
              />
              <Typography variant="h2" sx={{ fontWeight: 800, lineHeight: 1.15, mb: 2, fontSize: { xs: '2rem', md: '3rem' } }}>
                Power Your Lab with Smart Diagnostics
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.88, mb: 4, fontWeight: 400, lineHeight: 1.6 }}>
                Connect your laboratory to hospitals, doctors, and patients on a single platform.
                Receive digital test orders, deliver results instantly, and grow your referral network — all without extra paperwork.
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
                  Join as Lab Partner
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => navigate('/request-demo')}
                  sx={{ borderColor: 'rgba(255,255,255,0.7)', color: '#fff', fontWeight: 600, px: 4, borderRadius: 2, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Request a Demo
                </Button>
              </Box>
            </Grid>

            {/* ── stats panel ── */}
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {[
                  { value: '40%', label: 'Faster turnaround time' },
                  { value: '0',   label: 'Paper forms required' },
                  { value: '24/7', label: 'Real-time result push' },
                  { value: '100%', label: 'Audit-trail compliance' },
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
          How It Works
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          From test order to result delivery in four seamless steps.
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
            Everything Your Lab Needs
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
            Purpose-built tools for modern diagnostic laboratories.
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
          Integration Ecosystem
        </Typography>
        <Typography sx={{ color: GRAY, textAlign: 'center', mb: 6 }}>
          Your lab sits at the centre of the clinical workflow.
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 2 }}>
          {/* sources */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {ECOSYSTEM.map((e) => (
              <Paper
                key={e.label}
                elevation={0}
                sx={{
                  p: 2, borderRadius: 2, border: `2px solid ${e.color}`,
                  display: 'flex', alignItems: 'center', gap: 1, minWidth: 160,
                }}
              >
                <Box sx={{ color: e.color }}>{e.icon}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: NAVY }}>{e.label}</Typography>
              </Paper>
            ))}
          </Box>

          {/* arrow */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 1 }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32 }} />
            <Typography variant="caption" sx={{ color: GRAY }}>test orders</Typography>
          </Box>

          {/* lab hub */}
          <Paper
            elevation={0}
            sx={{
              p: 3, borderRadius: 3,
              background: `linear-gradient(135deg, ${PURPLE_LIGHT}, #EDE7F6)`,
              border: `2px solid ${PURPLE}`,
              textAlign: 'center', minWidth: 140,
            }}
          >
            <ScienceIcon sx={{ fontSize: 40, color: PURPLE, mb: 0.5 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: PURPLE_DARK }}>
              Your Lab
            </Typography>
          </Paper>

          {/* arrow */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 1 }}>
            <ArrowForwardIcon sx={{ color: GRAY, fontSize: 32 }} />
            <Typography variant="caption" sx={{ color: GRAY }}>results</Typography>
          </Box>

          {/* destinations */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { label: 'Patient Portal',  icon: <PersonIcon />,          color: TEAL   },
              { label: 'Doctor Dashboard',icon: <MedicalServicesIcon />,  color: '#1565C0' },
            ].map((d) => (
              <Paper
                key={d.label}
                elevation={0}
                sx={{
                  p: 2, borderRadius: 2, border: `2px solid ${d.color}`,
                  display: 'flex', alignItems: 'center', gap: 1, minWidth: 160,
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
            Test Lifecycle States
          </Typography>
          <Typography sx={{ color: GRAY, textAlign: 'center', mb: 4 }}>
            Full visibility at every stage — nothing falls through the cracks.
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
                    <ListItemText primary="Automated notification dispatched to relevant parties." />
                  </ListItem>
                  <ListItem disableGutters>
                    <ListItemIcon sx={{ minWidth: 28 }}><CheckCircleIcon sx={{ fontSize: 16, color: s.color }} /></ListItemIcon>
                    <ListItemText primary="State change recorded in immutable audit log." />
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
          Trusted by Lab Partners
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

      {/* ── REGISTRATION FORM ─────────────────────────────────────────── */}
      <Box
        id="lab-register-form"
        sx={{ bgcolor: PURPLE_LIGHT, py: { xs: 6, md: 10 } }}
      >
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <ScienceIcon sx={{ fontSize: 48, color: PURPLE, mb: 1 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
              Join the Lab Partner Network
            </Typography>
            <Typography sx={{ color: GRAY }}>
              Fill in the form and our team will get in touch within one business day.
            </Typography>
          </Box>

          {submitted ? (
            <Paper elevation={0} sx={{ p: 4, borderRadius: 3, textAlign: 'center' }}>
              <CheckCircleIcon sx={{ fontSize: 56, color: TEAL, mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 700, color: NAVY, mb: 1 }}>
                Application Received!
              </Typography>
              <Typography sx={{ color: GRAY, mb: 3 }}>
                We'll review your details and reach out within one business day.
              </Typography>
              <Button variant="outlined" onClick={() => navigate('/')} sx={{ borderColor: PURPLE, color: PURPLE }}>
                Back to Home
              </Button>
            </Paper>
          ) : (
            <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3, border: '1px solid #D1C4E9' }}>
              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth required
                      label="Lab / Organisation Name"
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
                      label="Contact Person Name"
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
                      label="Work Email"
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
                      label="Phone Number"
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
                      label="License / Registration No."
                      name="license_number"
                      value={form.license_number}
                      onChange={handleChange}
                      error={!!errors.license_number}
                      helperText={errors.license_number}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Lab Address"
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth select
                      label="Specialization"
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
                      label="Additional Notes (optional)"
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      size="small"
                      placeholder="Describe your lab's current test volume, integration needs, or any questions…"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      fullWidth variant="contained" size="large"
                      sx={{
                        bgcolor: PURPLE, fontWeight: 700, borderRadius: 2, py: 1.5,
                        '&:hover': { bgcolor: PURPLE_DARK },
                      }}
                    >
                      Submit Application
                    </Button>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: GRAY, display: 'block', textAlign: 'center' }}>
                      Already registered?{' '}
                      <Box
                        component="span"
                        onClick={() => navigate('/login')}
                        sx={{ color: PURPLE, cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                      >
                        Sign in here
                      </Box>
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          )}
        </Container>
      </Box>

      {/* ── BOTTOM CTA ────────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: NAVY, color: '#fff', py: { xs: 6, md: 8 }, textAlign: 'center', px: 2 }}>
        <CloudUploadIcon sx={{ fontSize: 48, color: PURPLE_LIGHT, mb: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
          Start Digitising Your Lab Today
        </Typography>
        <Typography sx={{ opacity: 0.8, mb: 4, maxWidth: 520, mx: 'auto' }}>
          Join hundreds of diagnostic labs already connected to GeoMedico's healthcare network.
          Setup takes less than a day — zero infrastructure changes required.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained" size="large"
            onClick={() => document.getElementById('lab-register-form')?.scrollIntoView({ behavior: 'smooth' })}
            sx={{ bgcolor: PURPLE, fontWeight: 700, px: 5, borderRadius: 2, '&:hover': { bgcolor: PURPLE_DARK } }}
          >
            Get Started
          </Button>
          <Button
            variant="outlined" size="large"
            onClick={() => navigate('/request-demo')}
            sx={{ borderColor: 'rgba(255,255,255,0.5)', color: '#fff', px: 5, borderRadius: 2, '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}
          >
            Book a Demo
          </Button>
        </Box>
      </Box>

    </Box>
  );
}
