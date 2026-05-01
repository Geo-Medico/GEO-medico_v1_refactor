import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Alert, Avatar, Box, Button, Chip, CircularProgress, Divider, Grid, IconButton,
  InputAdornment, LinearProgress, List, ListItem, ListItemAvatar, ListItemText,
  Paper, Slide, Stack, Step, StepLabel, Stepper, Tab, Tabs, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import PersonIcon from '@mui/icons-material/Person';
import ApartmentIcon from '@mui/icons-material/Apartment';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NavigationIcon from '@mui/icons-material/Navigation';
import ChatIcon from '@mui/icons-material/Chat';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SosIcon from '@mui/icons-material/Sos';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import TimerIcon from '@mui/icons-material/Timer';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import HealingIcon from '@mui/icons-material/Healing';
import InfoIcon from '@mui/icons-material/Info';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { io as socketIo } from 'socket.io-client';

const AMBULANCE_BASE = '/api/ambulance';
const STEP_LABELS = [
  'Emergency Type',
  'Book Appointment',
  'Book Ambulance',
  'Live Tracking',
  'Medical Chat',
];

const PROVIDER_TYPES = [
  { key: 'doctor',   label: 'Doctor',       icon: <PersonIcon />,           color: '#1565C0', bg: '#e3f2fd' },
  { key: 'hospital', label: 'Hospital',      icon: <LocalHospitalIcon />,    color: '#2E7D32', bg: '#e8f5e9' },
  { key: 'pod',      label: 'POD Model',     icon: <ApartmentIcon />,        color: '#6A1B9A', bg: '#f3e5f5' },
  { key: 'clinic',   label: 'Clinic',        icon: <MedicalServicesIcon />,  color: '#E64A19', bg: '#fbe9e7' },
];

const EMERGENCY_TYPES = [
  'CARDIAC', 'TRAUMA', 'RESPIRATORY', 'STROKE', 'OBSTETRIC',
  'PEDIATRIC', 'BURN', 'PSYCHIATRIC', 'POISONING', 'FRACTURE', 'GENERAL',
];
const SEVERITY_OPTS = [
  { key: 'P1_CRITICAL', label: 'Critical',  color: 'error' },
  { key: 'P2_HIGH',     label: 'High',      color: 'warning' },
  { key: 'P3_MEDIUM',   label: 'Medium',    color: 'info' },
  { key: 'P4_LOW',      label: 'Low',       color: 'success' },
];

// ── helpers ──────────────────────────────────────────────────────────────────
function distKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function etaMins(km) {
  return Math.max(3, Math.round((km / 40) * 60));
}

// ── main component ───────────────────────────────────────────────────────────
export default function EmergencyFlow() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // ── Step 0 – Emergency details ────────────────────────────────────────────
  const [emergencyType, setEmergencyType] = useState('GENERAL');
  const [severity, setSeverity] = useState('P2_HIGH');
  const [complaint, setComplaint] = useState('');
  const [isConscious, setIsConscious] = useState(true);
  const [requiresOxygen, setRequiresOxygen] = useState(false);

  // ── Step 1 – Provider search & appointment ────────────────────────────────
  const [providerType, setProviderType] = useState('hospital');
  const [nearbyProviders, setNearbyProviders] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [apptBooked, setApptBooked] = useState(null); // { id, doctorName, address, lat, lng }
  const [apptLoading, setApptLoading] = useState(false);
  const [apptError, setApptError] = useState('');

  // ── Step 2 – Ambulance booking ────────────────────────────────────────────
  const [userLocation, setUserLocation] = useState(null); // { lat, lng, address }
  const [locationLoading, setLocationLoading] = useState(false);
  const [nearbyAmbs, setNearbyAmbs] = useState([]);
  const [ambsLoading, setAmbsLoading] = useState(false);
  const [selectedAmb, setSelectedAmb] = useState(null);
  const [emergencyRequest, setEmergencyRequest] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // ── Step 3 – Live tracking ────────────────────────────────────────────────
  const [trackData, setTrackData] = useState(null);
  const [tripId, setTripId] = useState(null);
  const socketRef = useRef(null);
  const trackIntervalRef = useRef(null);

  // ── Step 4 – Chat ─────────────────────────────────────────────────────────
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatBottomRef = useRef(null);

  // ── geolocation ───────────────────────────────────────────────────────────
  const getLocation = useCallback(() => {
    setLocationLoading(true);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        // reverse-geocode using a simple free API
        let address = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        try {
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
          );
          const d = await r.json();
          address = d.display_name || address;
        } catch (_) { /* ignore */ }
        setUserLocation({ lat, lng, address });
        setLocationLoading(false);
      },
      () => setLocationLoading(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  // ── fetch nearby providers ─────────────────────────────────────────────────
  const fetchNearbyProviders = useCallback(async () => {
    if (!userLocation) return;
    setProvidersLoading(true);
    setNearbyProviders([]);
    try {
      const res = await api.get('/providers/nearby', {
        params: {
          latitude: userLocation.lat,
          longitude: userLocation.lng,
          radius: 30,
          type: providerType !== 'pod' ? providerType : undefined,
        },
      });
      let providers = res.data?.providers || [];
      if (providerType === 'pod') {
        providers = providers.filter((p) =>
          (p.type || '').toLowerCase().includes('pod') ||
          (p.name || '').toLowerCase().includes('pod')
        );
      }
      // Sort by distance
      providers.sort((a, b) => {
        const da = a.latitude ? distKm(userLocation.lat, userLocation.lng, a.latitude, a.longitude) : 999;
        const db = b.latitude ? distKm(userLocation.lat, userLocation.lng, b.latitude, b.longitude) : 999;
        return da - db;
      });
      setNearbyProviders(providers.slice(0, 10));
    } catch (e) {
      console.error('Provider fetch failed', e);
    } finally {
      setProvidersLoading(false);
    }
  }, [userLocation, providerType]);

  // ── fetch nearby ambulances ────────────────────────────────────────────────
  const fetchNearbyAmbs = useCallback(async () => {
    if (!userLocation) return;
    setAmbsLoading(true);
    try {
      const res = await fetch(
        `${AMBULANCE_BASE}/emergency/nearby-ambulances?latitude=${userLocation.lat}&longitude=${userLocation.lng}`
      );
      const d = await res.json();
      setNearbyAmbs(d.data || []);
    } catch (e) {
      console.error('Ambulance fetch failed', e);
    } finally {
      setAmbsLoading(false);
    }
  }, [userLocation]);

  // Auto-fetch location on mount
  useEffect(() => { getLocation(); }, [getLocation]);

  // Auto-fetch providers when step=1 or type changes
  useEffect(() => {
    if (step === 1 && userLocation) fetchNearbyProviders();
  }, [step, userLocation, providerType, fetchNearbyProviders]);

  // Auto-fetch ambulances on step=2
  useEffect(() => {
    if (step === 2 && userLocation) fetchNearbyAmbs();
  }, [step, userLocation, fetchNearbyAmbs]);

  // ── Live tracking polling ──────────────────────────────────────────────────
  useEffect(() => {
    if (step !== 3 || !emergencyRequest) return;

    const poll = async () => {
      try {
        const res = await fetch(`${AMBULANCE_BASE}/emergency/${emergencyRequest.id}`);
        const d = await res.json();
        if (d.success && d.data) {
          setTrackData(d.data);
          if (d.data.trip) setTripId(d.data.trip.id);
        }
      } catch (_) { /* ignore */ }
    };

    poll();
    trackIntervalRef.current = setInterval(poll, 5000);
    return () => clearInterval(trackIntervalRef.current);
  }, [step, emergencyRequest]);

  // ── Socket for live location ───────────────────────────────────────────────
  useEffect(() => {
    if (step !== 3 || !tripId) return;

    const ambBase = window.location.origin.replace(':3000', ':4000');
    const sock = socketIo(ambBase, { transports: ['websocket'], path: '/socket.io' });
    socketRef.current = sock;

    sock.on('connect', () => {
      sock.emit('track:join', { tripId });
    });
    sock.on('location:update', (data) => {
      setTrackData((prev) => prev ? { ...prev, _live: data } : prev);
    });
    sock.on('trip:status', (data) => {
      setTrackData((prev) => prev ? { ...prev, tripStatus: data.status } : prev);
    });

    return () => { sock.disconnect(); };
  }, [step, tripId]);

  // ── Chat history ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== 4 || !tripId) return;
    const load = async () => {
      try {
        const res = await fetch(`${AMBULANCE_BASE}/chat/trip/${tripId}`);
        const d = await res.json();
        setMessages(d.data || []);
      } catch (_) { /* ignore */ }
    };
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, [step, tripId]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Book emergency appointment ────────────────────────────────────────────
  const bookEmergencyAppt = async () => {
    if (!selectedProvider) return;
    setApptLoading(true);
    setApptError('');
    try {
      const payload = {
        patientId: user?.id,
        providerId: selectedProvider.id,
        hospitalId: selectedProvider.id,
        type: 'emergency',
        reason: complaint || emergencyType,
        appointmentDate: new Date().toISOString(),
        slot: 'EMERGENCY',
        ...(selectedProvider.type === 'doctor' ? { doctorId: selectedProvider.id } : {}),
      };
      const res = await api.post('/appointments', payload);
      const appt = res.data?.appointment || res.data;
      setApptBooked({
        id: appt?.id,
        doctorName: selectedProvider.name,
        address: selectedProvider.address || selectedProvider.city || 'Address on file',
        lat: selectedProvider.latitude,
        lng: selectedProvider.longitude,
        hospitalId: selectedProvider.id,
        hospitalName: selectedProvider.name,
      });
      setStep(2);
    } catch (e) {
      const msg = e.response?.data?.error || e.response?.data?.message || 'Appointment booking failed';
      // Still allow moving forward even if appointment booking has issues
      setApptBooked({
        id: null,
        doctorName: selectedProvider.name,
        address: selectedProvider.address || selectedProvider.city || 'Address on file',
        lat: selectedProvider.latitude,
        lng: selectedProvider.longitude,
        hospitalId: selectedProvider.id,
        hospitalName: selectedProvider.name,
      });
      setApptError(`Note: ${msg} — proceeding with ambulance booking.`);
      setStep(2);
    } finally {
      setApptLoading(false);
    }
  };

  // ── Book ambulance ────────────────────────────────────────────────────────
  const bookAmbulance = async () => {
    if (!userLocation) return;
    setBookingLoading(true);
    setBookingError('');
    try {
      const payload = {
        patientId: String(user?.id || ''),
        patientName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Patient',
        patientPhone: user?.phone || '0000000000',
        emergencyType,
        severity,
        chiefComplaint: complaint || emergencyType,
        isConscious,
        requiresOxygen,
        pickupLatitude: userLocation.lat,
        pickupLongitude: userLocation.lng,
        pickupAddress: userLocation.address,
        preferredHospitalId: apptBooked?.hospitalId ? String(apptBooked.hospitalId) : undefined,
        preferredHospitalName: apptBooked?.hospitalName,
        requestedBy: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Self',
      };
      const res = await fetch(`${AMBULANCE_BASE}/emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || 'Booking failed');
      setEmergencyRequest(d.data);
      setStep(3);
    } catch (e) {
      setBookingError(e.message || 'Ambulance booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  // ── Send chat message ─────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!chatInput.trim() || !tripId) return;
    setChatSending(true);
    try {
      const token = localStorage.getItem('token');
      await fetch(`${AMBULANCE_BASE}/chat/trip/${tripId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          senderRole: 'NURSE',
          senderName: `${user?.firstName || 'Nurse'} ${user?.lastName || ''}`.trim(),
          body: chatInput.trim(),
          messageType: 'TEXT',
        }),
      });
      setChatInput('');
      // Reload messages
      const res = await fetch(`${AMBULANCE_BASE}/chat/trip/${tripId}`);
      const d = await res.json();
      setMessages(d.data || []);
    } catch (_) { /* ignore */ } finally {
      setChatSending(false);
    }
  };

  // ── Ambulance status badge ────────────────────────────────────────────────
  const ambStatusColor = (s) => ({
    REQUESTED: 'warning',
    DISPATCHED: 'info',
    EN_ROUTE: 'primary',
    ARRIVED: 'success',
    COMPLETED: 'default',
  }[s] || 'default');

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#fafafa', pb: 6 }}>
      {/* Header */}
      <Box sx={{ bgcolor: '#B71C1C', color: 'white', py: 1.5, px: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <IconButton size="small" sx={{ color: 'white' }} onClick={() => navigate('/dashboard')}>
          <ArrowBackIcon />
        </IconButton>
        <SosIcon sx={{ fontSize: 28 }} />
        <Box>
          <Typography variant="h6" fontWeight={700} lineHeight={1.1}>Emergency Services</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>GeoMedico · Fast-track emergency response</Typography>
        </Box>
      </Box>

      <Box sx={{ maxWidth: 780, mx: 'auto', px: 2, pt: 2 }}>
        {/* Stepper */}
        <Stepper activeStep={step} alternativeLabel sx={{ mb: 3 }}>
          {STEP_LABELS.map((label, i) => (
            <Step key={label} completed={i < step}>
              <StepLabel
                StepIconProps={{ sx: { color: i < step ? '#4CAF50 !important' : undefined } }}
                sx={{ '& .MuiStepLabel-label': { fontSize: '0.68rem' } }}
              >
                {label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* ── STEP 0: Emergency Details ──────────────────────────────────��── */}
        {step === 0 && (
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={2}>
              <WarningAmberIcon sx={{ color: '#B71C1C' }} />
              <Typography variant="h6" fontWeight={700}>Describe the Emergency</Typography>
            </Stack>

            <Typography variant="subtitle2" color="text.secondary" mb={1}>Emergency Type</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 2.5 }}>
              {EMERGENCY_TYPES.map((t) => (
                <Chip
                  key={t}
                  label={t.charAt(0) + t.slice(1).toLowerCase()}
                  onClick={() => setEmergencyType(t)}
                  variant={emergencyType === t ? 'filled' : 'outlined'}
                  color={emergencyType === t ? 'error' : 'default'}
                  sx={{ cursor: 'pointer' }}
                />
              ))}
            </Box>

            <Typography variant="subtitle2" color="text.secondary" mb={1}>Severity</Typography>
            <ToggleButtonGroup
              exclusive
              value={severity}
              onChange={(_, v) => v && setSeverity(v)}
              sx={{ mb: 2.5, flexWrap: 'wrap', gap: 0.5 }}
            >
              {SEVERITY_OPTS.map((s) => (
                <ToggleButton key={s.key} value={s.key}
                  sx={{ textTransform: 'none', px: 2, py: 0.5, fontSize: '0.8rem' }}
                  color={s.color}>
                  {s.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            <TextField
              label="Chief Complaint / Symptoms"
              fullWidth
              multiline
              rows={3}
              value={complaint}
              onChange={(e) => setComplaint(e.target.value)}
              placeholder="Describe symptoms, pain, condition…"
              sx={{ mb: 2 }}
            />

            <Stack direction="row" spacing={2} mb={3}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary" mb={0.5}>Conscious?</Typography>
                <ToggleButtonGroup exclusive value={isConscious} onChange={(_, v) => v !== null && setIsConscious(v)} size="small">
                  <ToggleButton value={true} color="success" sx={{ textTransform: 'none' }}>Yes</ToggleButton>
                  <ToggleButton value={false} color="error" sx={{ textTransform: 'none' }}>No</ToggleButton>
                </ToggleButtonGroup>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary" mb={0.5}>Needs Oxygen?</Typography>
                <ToggleButtonGroup exclusive value={requiresOxygen} onChange={(_, v) => v !== null && setRequiresOxygen(v)} size="small">
                  <ToggleButton value={true} color="warning" sx={{ textTransform: 'none' }}>Yes</ToggleButton>
                  <ToggleButton value={false} color="success" sx={{ textTransform: 'none' }}>No</ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Stack>

            {/* Location pill */}
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fff8e1', border: '1px solid #ffe082', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOnIcon sx={{ color: '#f57f17', flexShrink: 0 }} />
              {locationLoading ? (
                <Typography variant="body2" color="text.secondary">Detecting your location…</Typography>
              ) : userLocation ? (
                <Typography variant="body2" noWrap sx={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {userLocation.address}
                </Typography>
              ) : (
                <Button size="small" startIcon={<MyLocationIcon />} onClick={getLocation}>
                  Detect Location
                </Button>
              )}
            </Box>

            <Button
              variant="contained"
              color="error"
              fullWidth
              size="large"
              disabled={!complaint.trim() || !userLocation}
              startIcon={<LocalHospitalIcon />}
              onClick={() => setStep(1)}
              sx={{ borderRadius: 2.5, fontWeight: 700, py: 1.25, textTransform: 'none', fontSize: '1rem' }}
            >
              Find Providers Near Me →
            </Button>
          </Paper>
        )}

        {/* ── STEP 1: Book Emergency Appointment ──────────────────────────── */}
        {step === 1 && (
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={2}>
              <LocalHospitalIcon sx={{ color: '#1565C0' }} />
              <Typography variant="h6" fontWeight={700}>Find a Provider &amp; Book Appointment</Typography>
            </Stack>

            {/* Provider type selector */}
            <Box sx={{ display: 'flex', gap: 1, mb: 2.5, flexWrap: 'wrap' }}>
              {PROVIDER_TYPES.map((pt) => (
                <Chip
                  key={pt.key}
                  icon={pt.icon}
                  label={pt.label}
                  onClick={() => setProviderType(pt.key)}
                  sx={{
                    cursor: 'pointer',
                    bgcolor: providerType === pt.key ? pt.bg : undefined,
                    color: providerType === pt.key ? pt.color : undefined,
                    borderColor: providerType === pt.key ? pt.color : undefined,
                    border: '1px solid',
                    fontWeight: providerType === pt.key ? 700 : 400,
                  }}
                />
              ))}
            </Box>

            {/* Location pill */}
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#e8f5e9', border: '1px solid #a5d6a7', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <MyLocationIcon sx={{ color: '#2E7D32', flexShrink: 0 }} fontSize="small" />
              <Typography variant="body2" noWrap sx={{ flex: 1 }}>
                Searching near: {userLocation?.address || '…'}
              </Typography>
              <Button size="small" onClick={fetchNearbyProviders} disabled={providersLoading} sx={{ textTransform: 'none', flexShrink: 0 }}>
                Refresh
              </Button>
            </Box>

            {providersLoading ? (
              <Box sx={{ py: 4, textAlign: 'center' }}><CircularProgress size={32} /></Box>
            ) : nearbyProviders.length === 0 ? (
              <Box sx={{ py: 3, textAlign: 'center' }}>
                <Typography color="text.secondary">No {providerType} providers found nearby.</Typography>
                <Button size="small" sx={{ mt: 1, textTransform: 'none' }} onClick={fetchNearbyProviders}>
                  Try Again
                </Button>
              </Box>
            ) : (
              <List disablePadding sx={{ maxHeight: 340, overflowY: 'auto' }}>
                {nearbyProviders.map((p) => {
                  const dist = p.latitude && userLocation
                    ? distKm(userLocation.lat, userLocation.lng, p.latitude, p.longitude).toFixed(1)
                    : null;
                  const isSelected = selectedProvider?.id === p.id;
                  return (
                    <ListItem
                      key={p.id}
                      onClick={() => setSelectedProvider(p)}
                      sx={{
                        mb: 1, borderRadius: 2, border: '1px solid',
                        borderColor: isSelected ? '#1565C0' : 'grey.200',
                        bgcolor: isSelected ? '#e3f2fd' : 'white',
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#f5f5f5' },
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: isSelected ? '#1565C0' : '#e3f2fd', color: isSelected ? 'white' : '#1565C0' }}>
                          <LocalHospitalIcon fontSize="small" />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Typography variant="subtitle2" fontWeight={700}>{p.name}</Typography>
                            {isSelected && <CheckCircleIcon sx={{ color: '#1565C0', fontSize: 16 }} />}
                          </Stack>
                        }
                        secondary={
                          <Stack direction="row" spacing={1} flexWrap="wrap">
                            <Chip label={p.type || providerType} size="small" sx={{ height: 18, fontSize: '0.65rem' }} />
                            {p.city && <Typography variant="caption" color="text.secondary">{p.city}</Typography>}
                            {dist && (
                              <Typography variant="caption" color="primary" fontWeight={600}>{dist} km away</Typography>
                            )}
                            {dist && (
                              <Typography variant="caption" color="text.secondary">~{etaMins(parseFloat(dist))} min ETA</Typography>
                            )}
                          </Stack>
                        }
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}

            {apptError && <Alert severity="warning" sx={{ mt: 1, mb: 1 }}>{apptError}</Alert>}

            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setStep(0)} sx={{ textTransform: 'none' }}>← Back</Button>
              <Button
                variant="contained"
                color="error"
                fullWidth
                disabled={!selectedProvider || apptLoading}
                startIcon={apptLoading ? <CircularProgress size={16} color="inherit" /> : <CheckCircleIcon />}
                onClick={bookEmergencyAppt}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
              >
                {apptLoading ? 'Booking…' : 'Book Emergency Appointment & Next →'}
              </Button>
            </Stack>
          </Paper>
        )}

        {/* ── STEP 2: Book Ambulance ──────────────────────────────────────── */}
        {step === 2 && (
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={2}>
              <DirectionsCarIcon sx={{ color: '#B71C1C' }} />
              <Typography variant="h6" fontWeight={700}>Book an Ambulance</Typography>
            </Stack>

            {/* Route info */}
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#fff8e1', border: '1px solid #ffe082', mb: 2.5 }}>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <Box sx={{ mt: 0.3, width: 10, height: 10, borderRadius: '50%', bgcolor: '#4CAF50', flexShrink: 0 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>PICKUP</Typography>
                    <Typography variant="body2">{userLocation?.address || '—'}</Typography>
                  </Box>
                </Stack>
                <Box sx={{ ml: '4px', width: 2, height: 16, bgcolor: '#ccc' }} />
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <Box sx={{ mt: 0.3, width: 10, height: 10, borderRadius: '50%', bgcolor: '#B71C1C', flexShrink: 0 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>DESTINATION (Auto-filled)</Typography>
                    <Typography variant="body2" fontWeight={600} color="error.main">
                      {apptBooked?.hospitalName || apptBooked?.doctorName || 'Selected provider'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">{apptBooked?.address || ''}</Typography>
                    {apptBooked?.id && (
                      <Typography variant="caption" color="success.main" fontWeight={600} display="block">
                        ✓ Appointment #{apptBooked.id} confirmed
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </Stack>
            </Box>

            {/* Available ambulances */}
            <Typography variant="subtitle2" fontWeight={700} mb={1}>
              Available Ambulances Near You
            </Typography>
            {ambsLoading ? (
              <Box sx={{ py: 3, textAlign: 'center' }}><CircularProgress size={28} /></Box>
            ) : nearbyAmbs.length === 0 ? (
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#e3f2fd', mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  No ambulances currently listed — GeoMedico dispatch will assign the nearest available unit automatically.
                </Typography>
              </Box>
            ) : (
              <List disablePadding sx={{ mb: 2 }}>
                {nearbyAmbs.slice(0, 4).map((amb) => {
                  const dist = amb.currentLatitude && userLocation
                    ? distKm(userLocation.lat, userLocation.lng, amb.currentLatitude, amb.currentLongitude).toFixed(1)
                    : null;
                  return (
                    <ListItem
                      key={amb.id}
                      onClick={() => setSelectedAmb(amb)}
                      sx={{
                        mb: 0.75, borderRadius: 2, border: '1px solid',
                        borderColor: selectedAmb?.id === amb.id ? '#B71C1C' : 'grey.200',
                        bgcolor: selectedAmb?.id === amb.id ? '#ffebee' : 'white',
                        cursor: 'pointer',
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: '#ffebee', color: '#B71C1C' }}>
                          <DirectionsCarIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="subtitle2" fontWeight={700}>{amb.vehicleNumber || amb.callSign}</Typography>
                            {selectedAmb?.id === amb.id && <CheckCircleIcon sx={{ color: '#B71C1C', fontSize: 16 }} />}
                          </Stack>
                        }
                        secondary={
                          <Stack direction="row" spacing={1}>
                            <Chip label={amb.vehicleType || 'BLS'} size="small" sx={{ height: 18, fontSize: '0.65rem' }} />
                            {dist && <Typography variant="caption" color="error" fontWeight={600}>{dist} km · ~{etaMins(parseFloat(dist))} min</Typography>}
                          </Stack>
                        }
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}

            {bookingError && <Alert severity="error" sx={{ mb: 1.5 }}>{bookingError}</Alert>}

            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setStep(1)} sx={{ textTransform: 'none' }}>← Back</Button>
              <Button
                variant="contained"
                color="error"
                fullWidth
                disabled={!userLocation || bookingLoading}
                startIcon={bookingLoading ? <CircularProgress size={16} color="inherit" /> : <DirectionsCarIcon />}
                onClick={bookAmbulance}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
              >
                {bookingLoading ? 'Requesting…' : 'Request Ambulance →'}
              </Button>
            </Stack>
          </Paper>
        )}

        {/* ── STEP 3: Live Tracking ───────────────────────────────────────── */}
        {step === 3 && (
          <Box>
            {/* Status card */}
            <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2, bgcolor: '#fff', border: '2px solid #B71C1C' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <SosIcon sx={{ color: '#B71C1C', fontSize: 28 }} />
                  <Box>
                    <Typography variant="h6" fontWeight={700}>Emergency Active</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Request #{emergencyRequest?.id?.slice(-6).toUpperCase() || '…'}
                    </Typography>
                  </Box>
                </Stack>
                <Chip
                  label={trackData?.status || emergencyRequest?.status || 'REQUESTED'}
                  color={ambStatusColor(trackData?.status || emergencyRequest?.status)}
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
              {!trackData?.trip && (
                <Box>
                  <LinearProgress color="error" sx={{ borderRadius: 1, mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Broadcasting to nearby ambulances… waiting for driver to accept
                  </Typography>
                </Box>
              )}
              {trackData?.trip && (
                <Box sx={{ mt: 1 }}>
                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>DRIVER</Typography>
                      <Typography variant="body2" fontWeight={600}>{trackData.trip.driver?.firstName || '—'} {trackData.trip.driver?.lastName || ''}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>VEHICLE</Typography>
                      <Typography variant="body2" fontWeight={600}>{trackData.trip.ambulance?.vehicleNumber || '—'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>STATUS</Typography>
                      <Typography variant="body2" fontWeight={600}>{trackData.trip.status || '—'}</Typography>
                    </Box>
                  </Stack>
                </Box>
              )}
            </Paper>

            {/* Live map placeholder (deep-links to ambulance tracking page) */}
            <Paper
              sx={{
                borderRadius: 3, mb: 2, overflow: 'hidden', cursor: 'pointer',
                border: '1px solid #e0e0e0',
                '&:hover': { border: '1px solid #B71C1C' },
              }}
              onClick={() => window.open(`/ambulance/patient/tracking/${emergencyRequest?.id}`, '_blank')}
            >
              <Box
                sx={{
                  height: 200, bgcolor: '#e8f5e9',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  gap: 1,
                }}
              >
                <NavigationIcon sx={{ fontSize: 48, color: '#2E7D32' }} />
                <Typography variant="subtitle1" fontWeight={700} color="#2E7D32">Open Live Map</Typography>
                <Typography variant="caption" color="text.secondary">Tap to open full-screen tracking</Typography>
                {trackData?._live && (
                  <Typography variant="caption" fontWeight={600} color="primary">
                    Ambulance at {trackData._live.latitude?.toFixed(4)}, {trackData._live.longitude?.toFixed(4)}
                  </Typography>
                )}
              </Box>
            </Paper>

            {/* Destination */}
            <Paper sx={{ p: 2, borderRadius: 3, mb: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} mb={1}>Route</Typography>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#4CAF50', flexShrink: 0 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Pickup</Typography>
                    <Typography variant="body2">{userLocation?.address}</Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#B71C1C', flexShrink: 0 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Destination</Typography>
                    <Typography variant="body2" fontWeight={600}>{apptBooked?.hospitalName || apptBooked?.doctorName}</Typography>
                    <Typography variant="caption" color="text.secondary">{apptBooked?.address}</Typography>
                  </Box>
                </Stack>
              </Stack>
            </Paper>

            {/* Notification to hospital */}
            <Paper sx={{ p: 2, borderRadius: 3, mb: 2, bgcolor: '#e8f5e9' }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <CheckCircleIcon sx={{ color: '#2E7D32' }} />
                <Box>
                  <Typography variant="body2" fontWeight={700} color="#2E7D32">
                    {apptBooked?.hospitalName || 'Healthcare Provider'} has been notified
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Doctors and nurses are being prepared for your arrival
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<ChatIcon />}
                onClick={() => setStep(4)}
                disabled={!tripId}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Chat with Medical Staff →
              </Button>
            </Stack>

            {!tripId && (
              <Typography variant="caption" color="text.secondary" display="block" textAlign="center" mt={1}>
                Chat will be available once a driver accepts
              </Typography>
            )}
          </Box>
        )}

        {/* ── STEP 4: Nurse-Doctor Chat ───────────────────────────────────── */}
        {step === 4 && (
          <Paper sx={{ p: 0, borderRadius: 3, overflow: 'hidden' }}>
            {/* Chat header */}
            <Box sx={{ bgcolor: '#1565C0', color: 'white', px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <IconButton size="small" sx={{ color: 'white' }} onClick={() => setStep(3)}>
                <ArrowBackIcon />
              </IconButton>
              <ChatIcon />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Medical Team Chat</Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>
                  Nurse ↔ Doctor / Hospital Staff | Trip #{tripId?.slice(-6).toUpperCase() || '…'}
                </Typography>
              </Box>
            </Box>

            {/* Message types legend */}
            <Box sx={{ px: 2, py: 1, bgcolor: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
              <Typography variant="caption" color="text.secondary">
                Messages are structured for quick medical action. Use the type selector when updating vitals or conditions.
              </Typography>
            </Box>

            {/* Messages */}
            <Box sx={{ height: 360, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {messages.length === 0 ? (
                <Box sx={{ textAlign: 'center', mt: 4 }}>
                  <ChatIcon sx={{ fontSize: 40, color: '#bdbdbd', mb: 1 }} />
                  <Typography color="text.secondary" variant="body2">No messages yet</Typography>
                  <Typography color="text.secondary" variant="caption">Start communicating with medical staff</Typography>
                </Box>
              ) : (
                messages.map((msg, i) => {
                  const isNurse = msg.senderRole === 'NURSE';
                  const isVitals = msg.messageType === 'VITALS_UPDATE';
                  const isCondition = msg.messageType === 'CONDITION_UPDATE';
                  const isInstruction = msg.messageType === 'HOSPITAL_INSTRUCTION';
                  return (
                    <Box
                      key={msg.id || i}
                      sx={{ display: 'flex', flexDirection: isNurse ? 'row-reverse' : 'row', gap: 1 }}
                    >
                      <Avatar
                        sx={{ width: 30, height: 30, fontSize: 12, bgcolor: isNurse ? '#1565C0' : '#2E7D32' }}
                      >
                        {isNurse ? 'N' : 'D'}
                      </Avatar>
                      <Box
                        sx={{
                          maxWidth: '70%',
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor:
                            isVitals ? '#fff8e1' :
                            isCondition ? '#fce4ec' :
                            isInstruction ? '#e8f5e9' :
                            isNurse ? '#e3f2fd' : '#f5f5f5',
                          border:
                            isVitals ? '1px solid #ffe082' :
                            isCondition ? '1px solid #f48fb1' :
                            isInstruction ? '1px solid #a5d6a7' : 'none',
                        }}
                      >
                        {(isVitals || isCondition || isInstruction) && (
                          <Chip
                            size="small"
                            label={msg.messageType.replace(/_/g, ' ')}
                            sx={{
                              height: 16, fontSize: '0.6rem', fontWeight: 700, mb: 0.5,
                              bgcolor: isVitals ? '#fff176' : isCondition ? '#f48fb1' : '#81c784',
                              color: '#333',
                            }}
                          />
                        )}
                        <Typography variant="body2">{msg.body}</Typography>
                        <Stack direction="row" justifyContent="space-between" mt={0.5}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>{msg.senderName}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </Typography>
                        </Stack>
                      </Box>
                    </Box>
                  );
                })
              )}
              <div ref={chatBottomRef} />
            </Box>

            {/* Message input */}
            <Box sx={{ p: 1.5, borderTop: '1px solid #e0e0e0', bgcolor: '#fafafa' }}>
              <Stack direction="row" spacing={1}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Type a message… (e.g. BP 130/90, Patient conscious)"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  multiline
                  maxRows={3}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                />
                <IconButton
                  onClick={sendMessage}
                  disabled={!chatInput.trim() || chatSending}
                  sx={{ bgcolor: '#1565C0', color: 'white', borderRadius: 2, '&:hover': { bgcolor: '#0d47a1' }, '&:disabled': { bgcolor: '#e0e0e0' } }}
                >
                  {chatSending ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
                </IconButton>
              </Stack>
              <Typography variant="caption" color="text.secondary" mt={0.5} display="block">
                Press Enter to send · Shift+Enter for new line
              </Typography>
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
