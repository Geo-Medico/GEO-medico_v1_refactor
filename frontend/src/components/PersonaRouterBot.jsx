import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, IconButton, Button, Divider, Stack, Chip } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const personaRoutes = {
  patient: '/dashboard',
  doctor: '/dashboard',
  nurse: '/appointments',
  admin: '/admin/users',
  pharmacy: '/billing',
};

const PersonaRouterBot = () => {
  const [open, setOpen] = useState(true);
  const [selection, setSelection] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const personaOptions = useMemo(
    () => [
      { id: 'patient', label: t('roles.patient') },
      { id: 'doctor', label: t('roles.doctor') },
      { id: 'nurse', label: t('roles.nurse') },
      { id: 'admin', label: t('roles.admin') },
      { id: 'pharmacy', label: t('roles.pharmacy') },
    ],
    [t]
  );

  const messages = useMemo(() => {
    const base = [{ from: 'bot', text: t('persona.bot.welcome') }];
    if (!selection) return base;
    const selectedPersona = personaOptions.find((p) => p.id === selection);
    const selectionCopy = t(`persona.bot.copy.${selection}`, {
      defaultValue: t('persona.bot.fallback'),
    });
    return [
      ...base,
      { from: 'user', text: selectedPersona?.label || selection },
      { from: 'bot', text: selectionCopy },
    ];
  }, [selection, personaOptions, t]);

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
          {t('persona.bot.title')}
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label={t('common.close')} sx={{ color: 'white' }}>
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
          {personaOptions.map((role) => (
            <Chip
              key={role.id}
              label={role.label}
              color={selection === role.id ? 'primary' : 'default'}
              variant={selection === role.id ? 'filled' : 'outlined'}
              onClick={() => setSelection(role.id)}
            />
          ))}
        </Stack>

        <Divider />

        {selection ? (
          <Stack spacing={1}>
            {user ? (
              <Button variant="contained" fullWidth onClick={goToPortal} endIcon={<ArrowForwardIcon />}>
                {t('persona.bot.cta.portal')}
              </Button>
            ) : (
              <>
                <Button variant="contained" fullWidth onClick={goToLogin} endIcon={<ArrowForwardIcon />}>
                  {t('persona.bot.cta.login')}
                </Button>
                <Button variant="outlined" fullWidth onClick={goToRegister}>
                  {t('persona.bot.cta.register')}
                </Button>
              </>
            )}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('persona.bot.prompt')}
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default PersonaRouterBot;
