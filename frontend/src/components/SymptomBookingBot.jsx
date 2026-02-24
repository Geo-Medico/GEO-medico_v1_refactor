import React, { useEffect, useMemo, useState } from 'react';
import { Box, Paper, Typography, IconButton, Button, Divider, Stack, TextField, Chip, CircularProgress } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// Simple mapping from symptoms to visit type
const symptomToType = (text) => {
  const lower = text.toLowerCase();
  if (lower.includes('fever') || lower.includes('flu') || lower.includes('cough')) return 'primary-care';
  if (lower.includes('pain') || lower.includes('injury')) return 'urgent consult';
  if (lower.includes('skin') || lower.includes('rash')) return 'dermatology';
  if (lower.includes('heart') || lower.includes('cardio')) return 'cardiology';
  if (lower.includes('diabetes') || lower.includes('sugar')) return 'endocrinology';
  return 'consult';
};

// Generate next three 30-minute slots starting one hour from now
const generateSlots = () => {
  const slots = [];
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  for (let i = 0; i < 3; i++) {
    const slot = new Date(start.getTime() + i * 30 * 60000);
    slots.push(slot.toISOString());
  }
  return slots;
};

const SymptomBookingBot = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(true);
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [symptom, setSymptom] = useState('');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');
  const slots = useMemo(() => generateSlots(), []);

  useEffect(() => {
    if (!open) return;
    const fetchProviders = async () => {
      try {
        setLoadingProviders(true);
        const res = await api.get('/providers');
        const doctors = (res.data?.providers || []).filter((p) => (p.type || '').toLowerCase() === 'doctor');
        setProviders(doctors);
      } catch (err) {
        console.warn('Failed to load providers', err?.response?.status);
      } finally {
        setLoadingProviders(false);
      }
    };
    fetchProviders();
  }, [open]);

  const primaryDoctor = useMemo(() => providers[0] || null, [providers]);

  const handleSelectProvider = (p) => {
    setSelectedProvider(p);
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
  };

  const reset = () => {
    setSymptom('');
    setSelectedProvider(null);
    setSelectedSlot('');
    setMessage('');
  };

  const createAppointment = async () => {
    if (!selectedProvider || !selectedSlot || !symptom) return;
    try {
      setCreating(true);
      setMessage('');
      const type = symptomToType(symptom);
      const payload = {
        patientId: user?.id,
        providerId: selectedProvider.id,
        appointmentDate: selectedSlot,
        durationMinutes: 30,
        type,
        reason: symptom,
        notes: `Auto-created from symptom bot: ${symptom}`,
      };
      const res = await api.post('/appointments', payload);
      if (res.data?.appointment) {
        setMessage('Appointment booked. It will appear in your schedule and your doctor portal now.');
        setCreating(false);
        return;
      }
      setMessage('Could not create appointment. Please try another slot.');
    } catch (err) {
      console.error('Appointment create failed', err);
      setMessage('Time slot unavailable. Pick another.');
    } finally {
      setCreating(false);
    }
  };

  if (!open) {
    return (
      <IconButton
        color="primary"
        onClick={() => setOpen(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300, boxShadow: 3, bgcolor: 'white' }}
        aria-label="Open appointment helper"
      >
        <ChatIcon />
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
        width: 360,
        maxWidth: '92vw',
        borderRadius: 2,
        overflow: 'hidden',
        zIndex: 1400,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Quick Triage
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close helper" sx={{ color: 'white' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography variant="body2">What symptom are you experiencing?</Typography>
        <TextField
          size="small"
          placeholder="e.g., fever, cough, chest pain"
          value={symptom}
          onChange={(e) => setSymptom(e.target.value)}
          fullWidth
        />

        <Divider />

        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LocalHospitalIcon fontSize="small" /> Suggested doctor
        </Typography>
        {loadingProviders ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
            <CircularProgress size={20} />
          </Box>
        ) : providers.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No providers available.
          </Typography>
        ) : (
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {providers.map((p) => (
              <Chip
                key={p.id}
                label={p.name || p.full_name || `Dr. ${p.id}`}
                color={selectedProvider?.id === p.id ? 'primary' : 'default'}
                onClick={() => handleSelectProvider(p)}
              />
            ))}
          </Stack>
        )}

        <Divider />

        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AccessTimeIcon fontSize="small" /> Pick a time
        </Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {slots.map((slot) => (
            <Chip
              key={slot}
              label={new Date(slot).toLocaleString()}
              variant={selectedSlot === slot ? 'filled' : 'outlined'}
              color={selectedSlot === slot ? 'primary' : 'default'}
              onClick={() => handleSelectSlot(slot)}
            />
          ))}
        </Stack>

        <Button
          variant="contained"
          fullWidth
          disabled={!symptom || !selectedProvider || !selectedSlot || creating}
          onClick={createAppointment}
          startIcon={<CheckCircleIcon />}
        >
          {creating ? 'Booking...' : 'Book this appointment'}
        </Button>
        <Button variant="text" fullWidth onClick={reset} sx={{ color: 'text.secondary' }}>
          Reset
        </Button>
        {message && (
          <Typography variant="body2" color="success.main">
            {message}
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default SymptomBookingBot;
