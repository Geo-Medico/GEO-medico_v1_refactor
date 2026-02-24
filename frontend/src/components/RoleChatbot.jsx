import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, IconButton, Button, Divider, Stack } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';

const roleResponses = {
  patient: 'Great. Sign up as a patient to manage appointments, billing, and records. If you already have an account, just sign in.',
  doctor: 'Welcome, doctor. Use provider login to review schedules, patients, and records. If you need an invite, contact an admin.',
  admin: 'Admins manage users, providers, and billing. Sign in with your admin account. Need access? Ask an existing admin.',
  staff: 'Staff can help schedule and coordinate care. Sign in with your staff account or request access from an admin.',
  other: 'Pick the option that matches you best. If you are unsure, sign up as a patient or reach out to support.',
};

const RoleChatbot = () => {
  const [open, setOpen] = useState(true);
  const [selection, setSelection] = useState('');
  const navigate = useNavigate();

  const initialMessages = useMemo(
    () => [
      {
        from: 'bot',
        text: 'Hi! Before we start, which describes you best?',
      },
    ],
    []
  );

  const messages = useMemo(() => {
    if (!selection) return initialMessages;
    return [
      ...initialMessages,
      { from: 'user', text: selection },
      { from: 'bot', text: roleResponses[selection] || roleResponses.other },
    ];
  }, [initialMessages, selection]);

  const handleSelect = (role) => {
    setSelection(role);
  };

  const handleExisting = () => {
    // Keep user on login and close helper
    setOpen(false);
  };

  const handleNew = () => {
    setOpen(false);
    navigate('/register');
  };

  if (!open) {
    return (
      <IconButton
        color="primary"
        onClick={() => setOpen(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, boxShadow: 3, bgcolor: 'white' }}
        aria-label="Open helper"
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
        width: 320,
        maxWidth: '90vw',
        borderRadius: 2,
        overflow: 'hidden',
        zIndex: 1300,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Welcome to GEO
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close helper" sx={{ color: 'white' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Stack spacing={1} sx={{ maxHeight: 220, overflowY: 'auto' }}>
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
          {['patient', 'doctor', 'admin', 'staff', 'other'].map((role) => (
            <Button
              key={role}
              size="small"
              variant={selection === role ? 'contained' : 'outlined'}
              onClick={() => handleSelect(role)}
            >
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </Button>
          ))}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
          <Button fullWidth variant="outlined" onClick={handleExisting}>
            I have an account
          </Button>
          <Button fullWidth variant="contained" onClick={handleNew}>
            I'm new — register
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
};

export default RoleChatbot;
