import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, IconButton, Button, Divider, Stack, Chip } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../context/AuthContext';

const personaRoutes = {
  patient: '/dashboard',
  doctor: '/dashboard',
  nurse: '/appointments',
  admin: '/admin/users',
  pharmacy: '/billing',
};

const personaCopy = {
  patient: 'Access appointments, records, and billing.',
  doctor: 'Review schedules, patients, and records.',
  nurse: 'Manage patient scheduling and coordination.',
  admin: 'Oversee hospitals, departments, and users.',
  pharmacy: 'Manage inventory, purchase orders, and shipments.',
};

const PersonaRouterBot = () => {
  const [open, setOpen] = useState(true);
  const [selection, setSelection] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const messages = useMemo(() => {
    const base = [{ from: 'bot', text: 'Welcome! Which best describes you?' }];
    if (!selection) return base;
    return [
      ...base,
      { from: 'user', text: selection },
      { from: 'bot', text: personaCopy[selection] || 'Choose the portal that fits your role.' },
    ];
  }, [selection]);

  const goToPortal = () => {
    const target = personaRoutes[selection] || '/login';
    navigate(target);
    setOpen(false);
  };

  const goToLogin = () => {
    navigate(`/login?persona=${selection || 'patient'}`);
    setOpen(false);
  };

  const goToRegister = () => {
    navigate(`/register?persona=${selection || 'patient'}`);
    setOpen(false);
  };

  if (!open) {
    return (
      <IconButton
        color="primary"
        onClick={() => setOpen(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, boxShadow: 3, bgcolor: 'white' }}
        aria-label="Open persona router"
      >
        <ChatBubbleOutlineIcon />
      </IconButton>
    );
  }

  return (
    <Paper
      elevation={6}
      sx={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        width: 340,
        maxWidth: '90vw',
        borderRadius: 2,
        overflow: 'hidden',
        zIndex: 1300,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Abhi
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close helper" sx={{ color: 'white' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Stack spacing={1} sx={{ maxHeight: 180, overflowY: 'auto' }}>
          {messages.map((msg, idx) => (
            <Box
              key={`${msg.from}-${idx}`}
              sx={{
                alignSelf: msg.from === 'bot' ? 'flex-start' : 'flex-end',
                bgcolor: msg.from === 'bot' ? 'grey.100' : 'primary.light',
                color: msg.from === 'bot' ? 'text.primary' : 'white',
                px: 1.5,
                py: 1,
                borderRadius: 1.5,
                boxShadow: 1,
              }}
            >
              <Typography variant="body2">{msg.text}</Typography>
            </Box>
          ))}
        </Stack>

        <Divider />

        <Stack direction="row" flexWrap="wrap" gap={1}>
          {['patient', 'doctor', 'nurse', 'admin', 'pharmacy'].map((role) => (
            <Chip
              key={role}
              label={role.charAt(0).toUpperCase() + role.slice(1)}
              color={selection === role ? 'primary' : 'default'}
              variant={selection === role ? 'filled' : 'outlined'}
              onClick={() => setSelection(role)}
            />
          ))}
        </Stack>

        <Divider />

        {selection ? (
          <Stack spacing={1}>
            {user ? (
              <Button variant="contained" fullWidth onClick={goToPortal} endIcon={<ArrowForwardIcon />}>
                Go to my portal
              </Button>
            ) : (
              <>
                <Button variant="contained" fullWidth onClick={goToLogin} endIcon={<ArrowForwardIcon />}>
                  Login to continue
                </Button>
                <Button variant="outlined" fullWidth onClick={goToRegister}>
                  New here? Register
                </Button>
              </>
            )}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Pick a persona to continue.
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default PersonaRouterBot;
