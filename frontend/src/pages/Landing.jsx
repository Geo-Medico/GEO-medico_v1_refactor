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

const Landing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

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

  const sections = [
    {
      title: 'User Management',
      subtitle: 'Patients, Doctors, Nurses',
      description: 'Onboard and manage patients, doctors, nurses, and staff with secure access and role-aware workflows.',
      icon: <GroupIcon sx={{ fontSize: 36 }} />,
      chips: ['Patients', 'Doctors', 'Nurses'],
      image: userImages[userImageIndex],
    },
    {
      title: 'Hospital Management',
      subtitle: 'Hospitals & Departments',
      description: 'Manage hospitals, departments, and rosters. Admins oversee all onboarded locations in one place.',
      icon: <LocalHospitalIcon sx={{ fontSize: 36 }} />,
      chips: ['Hospitals', 'Departments', 'Rosters'],
      image:
        'https://images.unsplash.com/photo-1504439468489-c8920d796a29?auto=format&fit=crop&w=1200&q=80',
    },
    {
      title: 'Pharmacy Management',
      subtitle: 'Inventory, Purchase, Orders, Shipment',
      description: 'Track inventory, handle purchase orders, and manage fulfillment and shipments with audit trails.',
      icon: <InventoryIcon sx={{ fontSize: 36 }} />,
      chips: ['Inventory', 'Purchasing', 'Shipments'],
      image: pharmacyImage,
    },
  ];

  const roleFromChip = (chip) => {
    const lower = chip.toLowerCase();
    if (lower.startsWith('patient')) return 'patient';
    if (lower.startsWith('doctor')) return 'doctor';
    if (lower.startsWith('nurse')) return 'nurse';
    if (lower.startsWith('hospital')) return 'hospital';
    return '';
  };

  const handleChipClick = (sectionTitle, chip) => {
    const persona = roleFromChip(chip);
    if (!persona) return;
    if (sectionTitle === 'User Management') {
      navigate(`/login?persona=${persona}`);
    } else if (sectionTitle === 'Hospital Management' && persona === 'hospital') {
      navigate(`/register?role=hospital`);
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
            <Chip label="Healthcare Ecosystem" color="primary" variant="outlined" sx={{ alignSelf: 'flex-start' }} />
            <Typography variant="h3" fontWeight={700} gutterBottom>
              GEO-Medico Healthcare ERP
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 720 }}>
              Comprehensive healthcare management platform with AI-powered diagnosis, multi-role dashboards, and seamless integration across all healthcare providers.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Button variant="contained" size="large" startIcon={<RocketLaunchIcon />} onClick={quickStart}>
                {user ? 'Go to dashboard' : 'Login to continue'}
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate('/register')}>
                New user? Register
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate('/department/access')}>
                Department access
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* Persona cards row */}

        <Grid container spacing={3}>
          {sections.map((section) => (
            <Grid item xs={12} md={4} key={section.title}>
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
                            key={c}
                            label={c}
                            size="small"
                            clickable
                            onClick={() => handleChipClick(section.title, c)}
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
