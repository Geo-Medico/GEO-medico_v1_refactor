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
            <Grid item xs={12} md={4} key={section.key}>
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
