import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
  Chip,
} from '@mui/material';
import GroupIcon from '@mui/icons-material/Group';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import InventoryIcon from '@mui/icons-material/Inventory';
import ScienceIcon from '@mui/icons-material/Science';
import HomeIcon from '@mui/icons-material/Home';
import VideocamIcon from '@mui/icons-material/Videocam';
import SecurityIcon from '@mui/icons-material/Security';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AccessibilityNewIcon from '@mui/icons-material/AccessibilityNew';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import PersonaRouterBot from '../components/PersonaRouterBot';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const Landing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();

  const userImages = [
    'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1200&q=80', // patient
    'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&w=1200&q=80', // doctor
    'https://images.unsplash.com/photo-1550831107-1553da8c8464?auto=format&fit=crop&w=1200&q=80', // nurse
  ];

  // AI-driven pharmacy consultation visual
  const pharmacyImage =
    'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=1600&q=80';

  const [userImageIndex, setUserImageIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setUserImageIndex((prev) => (prev + 1) % userImages.length);
    }, 2800);
    return () => clearInterval(id);
  }, [userImages.length]);


  const quickStart = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const userChips = t('landing.sections.user.chips', { returnObjects: true }) || [];
  const hospitalChips = t('landing.sections.hospital.chips', { returnObjects: true }) || [];
  const pharmacyChips = t('landing.sections.pharmacy.chips', { returnObjects: true }) || [];
  const labChips = t('landing.sections.lab.chips', { returnObjects: true }) || [];
  const homeCareChips = t('landing.sections.homeCare.chips', { returnObjects: true }) || [];
  const virtualCareChips = t('landing.sections.virtualCare.chips', { returnObjects: true }) || [];
  const insuranceChips = t('landing.sections.insurance.chips', { returnObjects: true }) || [];
  const ambulanceChips = t('landing.sections.ambulance.chips', { returnObjects: true }) || [];
  const urgentCareChips = t('landing.sections.urgentCare.chips', { returnObjects: true }) || [];
  const rehabChips = t('landing.sections.rehab.chips', { returnObjects: true }) || [];

  const sections = [
    {
      key: 'user',
      title: t('landing.sections.user.title'),
      subtitle: t('landing.sections.user.subtitle'),
      description: t('landing.sections.user.desc'),
      icon: <GroupIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'patient', label: userChips[0] || t('roles.patient'), persona: 'patient' },
        { id: 'doctor', label: userChips[1] || t('roles.doctor'), persona: 'doctor' },
        { id: 'nurse', label: userChips[2] || t('roles.nurse'), persona: 'nurse' },
      ],
      image: userImages[userImageIndex],
    },
    {
      key: 'hospital',
      title: t('landing.sections.hospital.title'),
      subtitle: t('landing.sections.hospital.subtitle'),
      description: t('landing.sections.hospital.desc'),
      icon: <LocalHospitalIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'hospital', label: hospitalChips[0] || t('roles.hospital'), persona: 'hospital' },
        { id: 'department', label: hospitalChips[1] || 'Departments' },
        { id: 'roster', label: hospitalChips[2] || 'Rosters' },
      ],
      image:
        'https://images.unsplash.com/photo-1504439468489-c8920d796a29?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'pharmacy',
      title: t('landing.sections.pharmacy.title'),
      subtitle: t('landing.sections.pharmacy.subtitle'),
      description: t('landing.sections.pharmacy.desc'),
      icon: <InventoryIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'inventory', label: pharmacyChips[0] || 'Inventory' },
        { id: 'purchase', label: pharmacyChips[1] || 'Purchasing' },
        { id: 'shipment', label: pharmacyChips[2] || 'Shipments' },
      ],
      image: pharmacyImage,
    },
    {
      key: 'lab',
      title: t('landing.sections.lab.title'),
      subtitle: t('landing.sections.lab.subtitle'),
      description: t('landing.sections.lab.desc'),
      icon: <ScienceIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'tests', label: labChips[0] || 'Tests' },
        { id: 'samples', label: labChips[1] || 'Samples' },
        { id: 'reports', label: labChips[2] || 'Reports' },
      ],
      image:
        'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'homeCare',
      title: t('landing.sections.homeCare.title'),
      subtitle: t('landing.sections.homeCare.subtitle'),
      description: t('landing.sections.homeCare.desc'),
      icon: <HomeIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'visits', label: homeCareChips[0] || 'Home Visits' },
        { id: 'careplans', label: homeCareChips[1] || 'Care Plans' },
        { id: 'monitoring', label: homeCareChips[2] || 'Monitoring' },
      ],
      image:
        'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'virtualCare',
      title: t('landing.sections.virtualCare.title'),
      subtitle: t('landing.sections.virtualCare.subtitle'),
      description: t('landing.sections.virtualCare.desc'),
      icon: <VideocamIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'video', label: virtualCareChips[0] || 'Video Consults' },
        { id: 'triage', label: virtualCareChips[1] || 'Remote Triage' },
        { id: 'followup', label: virtualCareChips[2] || 'Follow-ups' },
      ],
      image:
        'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'insurance',
      title: t('landing.sections.insurance.title'),
      subtitle: t('landing.sections.insurance.subtitle'),
      description: t('landing.sections.insurance.desc'),
      icon: <SecurityIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'claims', label: insuranceChips[0] || 'Claims' },
        { id: 'preauth', label: insuranceChips[1] || 'Pre-Auth' },
        { id: 'settlement', label: insuranceChips[2] || 'Settlement' },
      ],
      image:
        'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'ambulance',
      title: t('landing.sections.ambulance.title'),
      subtitle: t('landing.sections.ambulance.subtitle'),
      description: t('landing.sections.ambulance.desc'),
      icon: <LocalShippingIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'dispatch', label: ambulanceChips[0] || 'Dispatch' },
        { id: 'tracking', label: ambulanceChips[1] || 'Live Tracking' },
        { id: 'handoff', label: ambulanceChips[2] || 'ER Handoff' },
      ],
      image:
        'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'urgentCare',
      title: t('landing.sections.urgentCare.title'),
      subtitle: t('landing.sections.urgentCare.subtitle'),
      description: t('landing.sections.urgentCare.desc'),
      icon: <LocalHospitalIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'triageDesk', label: urgentCareChips[0] || 'Fast Triage' },
        { id: 'queue', label: urgentCareChips[1] || 'Queue Board' },
        { id: 'stabilization', label: urgentCareChips[2] || 'Stabilization' },
      ],
      image:
        'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'rehab',
      title: t('landing.sections.rehab.title'),
      subtitle: t('landing.sections.rehab.subtitle'),
      description: t('landing.sections.rehab.desc'),
      icon: <AccessibilityNewIcon sx={{ fontSize: 36 }} />,
      chips: [
        { id: 'transport', label: rehabChips[0] || 'Transport' },
        { id: 'therapy', label: rehabChips[1] || 'Therapy Plans' },
        { id: 'recovery', label: rehabChips[2] || 'Recovery Tracking' },
      ],
      image:
        'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  const handleChipClick = (sectionKey, chip) => {
    if (!chip.persona) return;
    if (sectionKey === 'user') {
      navigate(`/login?persona=${chip.persona}`);
    } else if (sectionKey === 'hospital' && chip.persona === 'hospital') {
      navigate('/register?role=hospital');
    }
  };

  return (
    <Box sx={{ bgcolor: '#f7f9fc', minHeight: '100vh', pb: 10 }}>
      <Container maxWidth="lg" sx={{ pt: 8 }}>
        <Paper elevation={3} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, mb: 4, position: 'relative', overflow: 'hidden' }}>
          <Box
            sx={{
              position: 'absolute',
              top: -40,
              right: -40,
              width: 200,
              height: 200,
              bgcolor: 'primary.main',
              opacity: 0.06,
              borderRadius: '50%',
            }}
          />
          <Stack spacing={2} sx={{ position: 'relative' }}>
            <Chip label={t('landing.badge')} color="primary" variant="outlined" sx={{ alignSelf: 'flex-start' }} />
            <Typography variant="h3" fontWeight={700} gutterBottom>
              {t('landing.title')}
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 720 }}>
              {t('landing.subtitle')}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button variant="contained" size="large" startIcon={<RocketLaunchIcon />} onClick={quickStart}>
                {user ? t('landing.cta.primary') : t('landing.cta.primary.anon')}
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate('/register')}>
                {t('landing.cta.register')}
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate('/department/access')}>
                {t('landing.cta.department')}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* Persona cards row */}

        <Grid container spacing={3}>
          {sections.map((section) => (
            <Grid item xs={12} md={6} lg={3} key={section.key}>
              <Paper elevation={1} sx={{ height: '100%', borderRadius: 2, overflow: 'hidden' }}>
                {section.image && (
                  <Box
                    sx={{
                      height: 140,
                      backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0.45)), url(${section.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundRepeat: 'no-repeat',
                    }}
                  />
                )}
                <Box sx={{ p: 3 }}>
                  <Stack spacing={1.5}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {section.icon}
                      <Box>
                        <Typography variant="h6" fontWeight={700}>
                          {section.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {section.subtitle}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" color="text.secondary">{section.description}</Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      {section.chips.map((c) => (
                          <Chip
                            key={c.id}
                            label={c.label}
                            size="small"
                            clickable
                            onClick={() => handleChipClick(section.key, c)}
                          />
                      ))}
                    </Stack>
                  </Stack>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      <PersonaRouterBot />
    </Box>
  );
};

export default Landing;
