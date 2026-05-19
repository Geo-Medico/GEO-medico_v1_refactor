import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Paper, Button, Stepper, Step, StepLabel,
  Grid, TextField, MenuItem, Card, CardContent, CardActionArea, Chip,
  Stack, CircularProgress, Alert, Divider, Avatar, IconButton,
  InputAdornment, Radio, RadioGroup, FormControlLabel, FormControl,
  FormLabel, LinearProgress,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import AirportShuttleIcon from '@mui/icons-material/AirportShuttle';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import PersonIcon from '@mui/icons-material/Person';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import ApartmentIcon from '@mui/icons-material/Apartment';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NavigationIcon from '@mui/icons-material/Navigation';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PhoneIcon from '@mui/icons-material/Phone';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SearchIcon from '@mui/icons-material/Search';

const STEPS = [
  'Patient Info',
  'Find Provider',
  'Book Appointment',
  'Book Ambulance',
  'Live Tracking',
];

const PROVIDER_TYPES = [
  { key: 'doctor',   label: 'Doctor',         icon: <PersonIcon />,           color: '#1565C0' },
  { key: 'hospital', label: 'Hospital',        icon: <LocalHospitalIcon />,    color: '#C62828' },
  { key: 'lab',      label: 'Lab / Diagnostic', icon: <HealthAndSafetyIcon />,  color: '#2E7D32' },
  { key: 'pharmacy', label: 'Pharmacy',         icon: <MedicalServicesIcon />,  color: '#6A1B9A' },
];

const EMERGENCY_TYPES = [
  { value: 'CARDIAC',     label: '❤️ Heart Attack' },
  { value: 'STROKE',      label: '🧠 Stroke' },
  { value: 'TRAUMA',      label: '🤕 Accident / Trauma' },
  { value: 'RESPIRATORY', label: '🫁 Breathing Issue' },
  { value: 'OBSTETRIC',   label: '🤰 Pregnancy' },
  { value: 'PEDIATRIC',   label: '👶 Child Emergency' },
  { value: 'DIABETIC',    label: '💉 Diabetic Crisis' },
  { value: 'BURN',        label: '🔥 Burns' },
  { value: 'FRACTURE',    label: '🦴 Fracture' },
  { value: 'POISONING',   label: '☠️ Poisoning' },
  { value: 'GENERAL',     label: '🚨 Other Emergency' },
];

const SEVERITY = [
  { value: 'P1_CRITICAL', label: 'Critical — Life threatening', color: '#C62828', bg: '#FFEBEE' },
  { value: 'P2_HIGH',     label: 'High — Urgent care needed',   color: '#E65100', bg: '#FFF3E0' },
  { value: 'P3_MEDIUM',   label: 'Medium — Needs attention',    color: '#F9A825', bg: '#FFFDE7' },
  { value: 'P4_LOW',      label: 'Low — Non-urgent',            color: '#2E7D32', bg: '#E8F5E9' },
];

export default function EmergencyFlow() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [locating, setLocating] = useState(false);
  const [searchingProviders, setSearchingProviders] = useState(false);
  const [bookingAppt, setBookingAppt] = useState(false);
  const [bookingAmbu, setBookingAmbu] = useState(false);

  // Patient info
  const [patientInfo, setPatientInfo] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    age: '',
    bloodGroup: '',
    allergies: '',
    emergencyType: 'GENERAL',
    severity: 'P1_CRITICAL',
    chiefComplaint: '',
    lat: 0,
    lng: 0,
    address: '',
    requestedByRelation: 'self',
    requestedBy: '',
    requestedByPhone: '',
  });

  // Provider search
  const [providerType, setProviderType] = useState('hospital');
  const [providers, setProviders] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [detectedCity, setDetectedCity] = useState('');

  // Appointment
  const [appointment, setAppointment] = useState(null);
  const [apptConfirmed, setApptConfirmed] = useState(false);
  const [apptSlot, setApptSlot] = useState('');
  const [apptNote, setApptNote] = useState('');

  // Ambulance
  const [nearbyAmbulances, setNearbyAmbulances] = useState([]);
  const [ambulanceRequest, setAmbulanceRequest] = useState(null);

  const [geocoding, setGeocoding] = useState(false);
  const [geocodeQuery, setGeocodeQuery] = useState('');

  const set = (k, v) => setPatientInfo(p => ({ ...p, [k]: v }));

  const geocodeAddress = async () => {
    const q = geocodeQuery.trim() || patientInfo.address.trim();
    if (!q) return;
    setGeocoding(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data[0]) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        set('lat', lat);
        set('lng', lng);
        set('address', data[0].display_name);
        const addr = data[0].address || {};
        const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
        if (city) { setDetectedCity(city); setSearchQuery(city); }
      }
    } catch {}
    finally { setGeocoding(false); }
  };

  // Auto-locate on mount
  useEffect(() => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => {
        set('lat', pos.coords.latitude);
        set('lng', pos.coords.longitude);
        // Reverse geocode with OSM Nominatim (no key needed)
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`)
          .then(r => r.json())
          .then(d => {
            set('address', d.display_name || '');
            // Extract city from structured Nominatim address
            const addr = d.address || {};
            const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
            if (city) {
              setDetectedCity(city);
              setSearchQuery(city);
            }
          })
          .catch(() => {})
          .finally(() => setLocating(false));
      },
      () => setLocating(false)
    );
  }, []);

  // Search providers
  const searchProviders = useCallback(async () => {
    setSearchingProviders(true);
    setProviders([]);
    try {
      const res = await api.get('/providers', {
        params: {
          type: providerType,
          city: searchQuery || undefined,
          limit: 30,
        },
      });
      const list = res.data?.providers || res.data?.data || [];
      setProviders(list.map(p => ({
        id: p._id || p.id,
        name: p.name || `Dr. ${p.firstName} ${p.lastName}`,
        address: [p.address, p.city, p.state].filter(Boolean).join(', '),
        phone: p.phone || p.mobile || '',
        type: providerType,
        lat: p.latitude || null,
        lng: p.longitude || null,
        specialty: p.specialization || '',
        city: p.city || '',
      })));
    } catch {
      setProviders([]);
    } finally {
      setSearchingProviders(false);
    }
  }, [providerType, searchQuery]);

  // When entering Step 2, pre-seed search with detected city if query is still blank
  useEffect(() => {
    if (activeStep === 1) {
      if (!searchQuery && detectedCity) setSearchQuery(detectedCity);
      searchProviders();
    }
  }, [activeStep, providerType]);

  // Book emergency appointment
  const bookAppointment = async () => {
    if (!selectedProvider) return;
    setBookingAppt(true);
    try {
      const payload = {
        patientId: Number(user?.id),
        providerId: Number(selectedProvider.id),
        appointmentDate: apptSlot || new Date().toISOString(),
        type: 'emergency',
        reason: patientInfo.chiefComplaint || 'Emergency',
        notes: [
          apptNote,
          `Patient: ${patientInfo.name}`,
          `Phone: ${patientInfo.phone}`,
        ].filter(Boolean).join(' | '),
        appointmentSource: 'emergency',
      };
      const res = await api.post('/appointments', payload);
      setAppointment(res.data?.appointment || res.data?.data || payload);
      setApptConfirmed(true);
      setActiveStep(3);
    } catch (e) {
      // Even if appointment API fails, allow ambulance booking
      setAppointment({ providerName: selectedProvider.name, providerAddress: selectedProvider.address });
      setApptConfirmed(false);
      setActiveStep(3);
    } finally {
      setBookingAppt(false);
    }
  };

  // Fetch nearby ambulances
  useEffect(() => {
    if (activeStep === 3 && patientInfo.lat && patientInfo.lng) {
      fetch(`/ambulance/api/v1/emergency/nearby-ambulances?latitude=${patientInfo.lat}&longitude=${patientInfo.lng}`)
        .then(r => r.json())
        .then(d => setNearbyAmbulances(d.data?.ambulances || d.data || []))
        .catch(() => {});
    }
  }, [activeStep, patientInfo.lat, patientInfo.lng]);

  // Submit ambulance request
  const bookAmbulance = async () => {
    setBookingAmbu(true);
    try {
      const payload = {
        patientId: user?.id ? String(user.id) : undefined,
        patientName: patientInfo.name,
        patientPhone: patientInfo.phone,
        patientAge: patientInfo.age ? parseInt(patientInfo.age) : undefined,
        patientBloodGroup: patientInfo.bloodGroup || undefined,
        patientAllergies: patientInfo.allergies || undefined,
        emergencyType: patientInfo.emergencyType,
        severity: patientInfo.severity,
        chiefComplaint: patientInfo.chiefComplaint || 'Emergency',
        pickupLatitude: patientInfo.lat,
        pickupLongitude: patientInfo.lng,
        pickupAddress: patientInfo.address,
        preferredHospitalId: selectedProvider?.type === 'hospital' ? String(selectedProvider.id) : undefined,
        preferredHospitalName: selectedProvider?.name,
        destinationAddress: selectedProvider?.address,
        destinationLatitude: selectedProvider?.lat || undefined,
        destinationLongitude: selectedProvider?.lng || undefined,
        requestedBy: patientInfo.requestedByRelation === 'self' ? patientInfo.name : patientInfo.requestedBy,
        requestedByPhone: patientInfo.requestedByRelation === 'self' ? patientInfo.phone : patientInfo.requestedByPhone,
        requestedByRelation: patientInfo.requestedByRelation,
        // Link to appointment
        appointmentRef: appointment?.id || appointment?.appointmentId || undefined,
      };

      const res = await fetch('/ambulance/api/v1/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setAmbulanceRequest(data.data);
      setActiveStep(4);
    } catch (e) {
      alert('Ambulance booking failed: ' + (e.message || 'Unknown error'));
    } finally {
      setBookingAmbu(false);
    }
  };

  const goToTracking = () => {
    if (ambulanceRequest?.requestId) {
      window.location.href = `/ambulance/track/${ambulanceRequest.requestId}`;
    }
  };

  const sev = SEVERITY.find(s => s.value === patientInfo.severity);

  return (
    <Box sx={{ bgcolor: '#F7F9FC', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="md">
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
          <IconButton onClick={() => navigate(-1)} size="small">
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ bgcolor: '#C62828', width: 36, height: 36 }}>
              <AirportShuttleIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight={700} sx={{ color: '#C62828', lineHeight: 1 }}>
                Emergency Care Flow
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Book provider + ambulance in one flow
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Stepper */}
        <Stepper activeStep={activeStep} sx={{ mb: 4 }} alternativeLabel>
          {STEPS.map(s => (
            <Step key={s}>
              <StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: '0.72rem' } }}>{s}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* ─── STEP 0: Patient Info ─── */}
        {activeStep === 0 && (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8ECF0' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Patient & Emergency Details
            </Typography>

            {locating && <LinearProgress sx={{ mb: 2 }} color="error" />}

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Patient Name" size="small"
                  value={patientInfo.name} onChange={e => set('name', e.target.value)} required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Patient Phone" size="small"
                  value={patientInfo.phone} onChange={e => set('phone', e.target.value)} required />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth label="Age" size="small" type="number"
                  value={patientInfo.age} onChange={e => set('age', e.target.value)} />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth select label="Blood Group" size="small"
                  value={patientInfo.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}>
                  {['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(g =>
                    <MenuItem key={g} value={g}>{g}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Known Allergies" size="small"
                  value={patientInfo.allergies} onChange={e => set('allergies', e.target.value)}
                  placeholder="penicillin, aspirin..." />
              </Grid>

              <Grid item xs={12}><Divider><Typography variant="caption" color="text.secondary">Emergency Details</Typography></Divider></Grid>

              <Grid item xs={12} sm={6}>
                <TextField fullWidth select label="Emergency Type" size="small"
                  value={patientInfo.emergencyType} onChange={e => set('emergencyType', e.target.value)}>
                  {EMERGENCY_TYPES.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Chief Complaint" size="small"
                  value={patientInfo.chiefComplaint}
                  onChange={e => set('chiefComplaint', e.target.value)}
                  placeholder="chest pain since 30 min..." required />
              </Grid>

              {/* Severity */}
              <Grid item xs={12}>
                <FormControl component="fieldset">
                  <FormLabel component="legend" sx={{ fontSize: '0.82rem', fontWeight: 600 }}>Severity</FormLabel>
                  <RadioGroup row value={patientInfo.severity} onChange={e => set('severity', e.target.value)}>
                    {SEVERITY.map(s => (
                      <FormControlLabel key={s.value} value={s.value}
                        control={<Radio size="small" sx={{ color: s.color, '&.Mui-checked': { color: s.color } }} />}
                        label={<Typography variant="caption" sx={{ color: s.color, fontWeight: 600 }}>{s.label}</Typography>}
                      />
                    ))}
                  </RadioGroup>
                </FormControl>
              </Grid>

              {/* Location */}
              <Grid item xs={12}>
                <TextField fullWidth label="Pickup Address / City (Patient Location)" size="small"
                  value={geocodeQuery || patientInfo.address}
                  onChange={e => { setGeocodeQuery(e.target.value); set('address', e.target.value); }}
                  placeholder="Type city or address then click locate..."
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><MyLocationIcon sx={{ color: '#C62828', fontSize: 18 }} /></InputAdornment>,
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={geocodeAddress} disabled={geocoding}
                          title="Locate on map" sx={{ color: '#C62828' }}>
                          {geocoding ? <CircularProgress size={16} color="inherit" /> : <SearchIcon fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }} />
                {patientInfo.lat !== 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    📍 {patientInfo.lat.toFixed(4)}, {patientInfo.lng.toFixed(4)}
                  </Typography>
                )}
              </Grid>

              {/* Requested by */}
              <Grid item xs={12}>
                <FormControl component="fieldset">
                  <FormLabel sx={{ fontSize: '0.82rem', fontWeight: 600 }}>Calling on behalf of</FormLabel>
                  <RadioGroup row value={patientInfo.requestedByRelation} onChange={e => set('requestedByRelation', e.target.value)}>
                    {['self','family','bystander','caregiver'].map(r =>
                      <FormControlLabel key={r} value={r} control={<Radio size="small" />}
                        label={<Typography variant="caption" sx={{ textTransform: 'capitalize' }}>{r}</Typography>} />)}
                  </RadioGroup>
                </FormControl>
              </Grid>
              {patientInfo.requestedByRelation !== 'self' && (
                <>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Caller Name" size="small"
                      value={patientInfo.requestedBy} onChange={e => set('requestedBy', e.target.value)} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Caller Phone" size="small"
                      value={patientInfo.requestedByPhone} onChange={e => set('requestedByPhone', e.target.value)} />
                  </Grid>
                </>
              )}
            </Grid>

            <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="contained" size="large"
                disabled={!patientInfo.name || !patientInfo.phone || !patientInfo.chiefComplaint}
                onClick={() => setActiveStep(1)}
                sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, borderRadius: 2, px: 4 }}>
                Find Nearby Providers →
              </Button>
            </Box>
          </Paper>
        )}

        {/* ─── STEP 1: Find Provider ─── */}
        {activeStep === 1 && (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8ECF0' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Search Nearby Healthcare Provider
            </Typography>

            {/* Provider type selector */}
            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              {PROVIDER_TYPES.map(pt => (
                <Grid item xs={6} sm={3} key={pt.key}>
                  <Card
                    onClick={() => setProviderType(pt.key)}
                    sx={{
                      border: `2px solid ${providerType === pt.key ? pt.color : '#E8ECF0'}`,
                      bgcolor: providerType === pt.key ? pt.color + '10' : '#fff',
                      cursor: 'pointer', borderRadius: 2,
                      transition: '0.15s',
                    }}>
                    <CardContent sx={{ p: 1.5, textAlign: 'center', '&:last-child': { pb: 1.5 } }}>
                      <Box sx={{ color: pt.color, mb: 0.5 }}>{pt.icon}</Box>
                      <Typography variant="caption" fontWeight={700} sx={{ color: pt.color }}>
                        {pt.label}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {/* Search */}
            <TextField fullWidth size="small" placeholder={detectedCity ? `e.g. ${detectedCity}` : `Search by name, city…`}
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchProviders()}
              sx={{ mb: 2 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18 }} /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <Button size="small" onClick={searchProviders} variant="contained"
                      sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, minWidth: 64, py: 0.5 }}>
                      Search
                    </Button>
                  </InputAdornment>
                ),
              }} />

            {searchingProviders && <LinearProgress color="error" sx={{ mb: 2 }} />}

            {/* Results */}
            <Box sx={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {providers.length === 0 && !searchingProviders && (
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  {searchQuery
                    ? `No providers found near "${searchQuery}". Try a nearby city or clear the search to browse all.`
                    : 'Select a provider type above, then click Search.'}
                </Alert>
              )}
              {providers.map((p, i) => {
                const ptColor = PROVIDER_TYPES.find(t => t.key === p.type)?.color || '#C62828';
                const isSelected = selectedProvider?.id === p.id;
                const displayName = p.name || 'Unknown Provider';
                const subtitle = [p.specialty, p.city, p.state].filter(Boolean).join(' · ') || p.address || '';
                return (
                  <Box key={p.id || i}
                    onClick={() => setSelectedProvider(p)}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.5,
                      p: '10px 14px',
                      border: `2px solid ${isSelected ? '#C62828' : '#E8ECF0'}`,
                      bgcolor: isSelected ? '#FFF8F8' : '#FFFFFF',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      minHeight: '58px',
                      boxSizing: 'border-box',
                      '&:hover': { borderColor: '#C62828', bgcolor: '#FFF8F8' },
                    }}>
                    <Avatar sx={{ bgcolor: ptColor, width: 38, height: 38, flexShrink: 0, fontSize: '1rem', fontWeight: 700 }}>
                      {displayName[0].toUpperCase()}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} color="text.primary"
                        sx={{ lineHeight: 1.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {displayName}
                      </Typography>
                      {subtitle && (
                        <Typography variant="caption" color="text.secondary"
                          sx={{ display: 'block', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {subtitle}
                        </Typography>
                      )}
                    </Box>
                    {isSelected && <CheckCircleIcon sx={{ color: '#C62828', flexShrink: 0, fontSize: 20 }} />}
                  </Box>
                );
              })}
            </Box>

            <Stack direction="row" spacing={2} sx={{ mt: 3, justifyContent: 'space-between' }}>
              <Button onClick={() => setActiveStep(0)} startIcon={<ArrowBackIcon />}>Back</Button>
              <Button variant="contained" disabled={!selectedProvider}
                onClick={() => setActiveStep(2)}
                sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, borderRadius: 2, px: 4 }}>
                Book Appointment →
              </Button>
            </Stack>
          </Paper>
        )}

        {/* ─── STEP 2: Book Appointment ─── */}
        {activeStep === 2 && selectedProvider && (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8ECF0' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Emergency Appointment</Typography>

            <Card sx={{ bgcolor: '#FFF8F8', border: '1px solid #FFCDD2', borderRadius: 2, mb: 2 }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Avatar sx={{ bgcolor: '#C62828' }}>{selectedProvider.name[0]}</Avatar>
                  <Box>
                    <Typography variant="body2" fontWeight={700}>{selectedProvider.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{selectedProvider.address}</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
              <strong>Emergency booking:</strong> {patientInfo.chiefComplaint} — {sev?.label}
            </Alert>

            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField fullWidth label="Preferred Time Slot (optional)" size="small" type="datetime-local"
                  value={apptSlot} onChange={e => setApptSlot(e.target.value)}
                  helperText="Leave blank for immediate / walk-in" InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth multiline rows={2} label="Additional Notes for Doctor" size="small"
                  value={apptNote} onChange={e => setApptNote(e.target.value)}
                  placeholder="Patient condition, previous treatments…" />
              </Grid>
            </Grid>

            <Stack direction="row" spacing={2} sx={{ mt: 3, justifyContent: 'space-between' }}>
              <Button onClick={() => setActiveStep(1)} startIcon={<ArrowBackIcon />}>Back</Button>
              <Button variant="contained" onClick={bookAppointment} disabled={bookingAppt}
                startIcon={bookingAppt ? <CircularProgress size={16} color="inherit" /> : null}
                sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, borderRadius: 2, px: 4 }}>
                {bookingAppt ? 'Booking…' : 'Confirm & Book Ambulance →'}
              </Button>
            </Stack>
          </Paper>
        )}

        {/* ─── STEP 3: Book Ambulance ─── */}
        {activeStep === 3 && (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E8ECF0' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Book Ambulance</Typography>

            {appointment && apptConfirmed && (
              <Alert severity="success" icon={<CheckCircleIcon />} sx={{ mb: 2, borderRadius: 2 }}>
                Appointment confirmed at <strong>{appointment.providerName || selectedProvider?.name}</strong>
              </Alert>
            )}
            {appointment && !apptConfirmed && (
              <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2, borderRadius: 2 }}>
                Appointment booking failed — proceeding with ambulance dispatch only
              </Alert>
            )}

            {/* Source / Destination */}
            <Stack spacing={2} sx={{ mb: 3 }}>
              <TextField fullWidth size="small" label="Pickup Location (Source)" disabled
                value={patientInfo.address}
                InputProps={{ startAdornment: <InputAdornment position="start">🟢</InputAdornment> }} />
              <TextField fullWidth size="small" label="Destination (Auto-filled from Appointment)" disabled
                value={selectedProvider?.address || appointment?.providerAddress || 'Appointment destination'}
                InputProps={{ startAdornment: <InputAdornment position="start">🔴</InputAdornment> }} />
            </Stack>

            {/* Nearby ambulances */}
            {nearbyAmbulances.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  {nearbyAmbulances.length} AMBULANCES NEARBY
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {nearbyAmbulances.slice(0, 4).map(a => (
                    <Chip key={a.id}
                      icon={<AirportShuttleIcon sx={{ fontSize: 14 }} />}
                      label={`${a.vehicleType?.replace(/_/g, ' ')} • ${a.distanceKm?.toFixed(1)} km`}
                      size="small" variant="outlined"
                      sx={{ borderColor: '#C62828', color: '#C62828', fontSize: '0.68rem' }} />
                  ))}
                </Stack>
              </Box>
            )}

            {/* Summary */}
            <Card sx={{ bgcolor: '#FFF8F8', border: '1px solid #FFCDD2', borderRadius: 2, mb: 3 }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Typography variant="caption" fontWeight={700} color="#C62828">BOOKING SUMMARY</Typography>
                <Stack spacing={0.5} sx={{ mt: 1 }}>
                  <Typography variant="body2"><strong>Patient:</strong> {patientInfo.name} ({patientInfo.age || '—'} yrs, {patientInfo.bloodGroup || '—'})</Typography>
                  <Typography variant="body2"><strong>Emergency:</strong> {EMERGENCY_TYPES.find(e => e.value === patientInfo.emergencyType)?.label}</Typography>
                  <Typography variant="body2" sx={{ color: sev?.color }}><strong>Severity:</strong> {sev?.label}</Typography>
                  <Typography variant="body2"><strong>Destination:</strong> {selectedProvider?.name}</Typography>
                </Stack>
              </CardContent>
            </Card>

            <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
              <Button onClick={() => setActiveStep(2)} startIcon={<ArrowBackIcon />}>Back</Button>
              <Button variant="contained" onClick={bookAmbulance} disabled={bookingAmbu || !patientInfo.lat}
                startIcon={bookingAmbu ? <CircularProgress size={16} color="inherit" /> : <AirportShuttleIcon />}
                sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, borderRadius: 2, px: 4, fontWeight: 700 }}>
                {bookingAmbu ? 'Dispatching…' : '🚑 Dispatch Ambulance'}
              </Button>
            </Stack>

            {!patientInfo.lat && (
              <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                <WarningAmberIcon sx={{ fontSize: 16, mr: 0.5 }} />
                Location not detected. Please allow browser location access.
              </Alert>
            )}
          </Paper>
        )}

        {/* ─── STEP 4: Tracking ─── */}
        {activeStep === 4 && ambulanceRequest && (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '2px solid #C62828', textAlign: 'center' }}>
            <CheckCircleIcon sx={{ fontSize: 56, color: '#2E7D32', mb: 1 }} />
            <Typography variant="h5" fontWeight={800} sx={{ color: '#2E7D32', mb: 1 }}>
              Ambulance Dispatched!
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Help is on the way. Track your ambulance in real time.
            </Typography>

            <Card sx={{ bgcolor: '#F8FFF8', border: '1px solid #C8E6C9', borderRadius: 2, mb: 3, textAlign: 'left' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack spacing={1}>
                  <Typography variant="body2"><strong>Request ID:</strong> {ambulanceRequest.requestId}</Typography>
                  <Typography variant="body2"><strong>Patient:</strong> {ambulanceRequest.patientName || patientInfo.name}</Typography>
                  <Typography variant="body2"><strong>Destination:</strong> {selectedProvider?.name}</Typography>
                  <Typography variant="body2"><strong>Status:</strong>{' '}
                    <Chip label="Finding Ambulance" size="small" sx={{ bgcolor: '#FFF3E0', color: '#E65100', fontWeight: 600 }} />
                  </Typography>
                </Stack>
              </CardContent>
            </Card>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Share this tracking link with family / hospital staff:
            </Typography>
            <TextField fullWidth size="small" value={`${window.location.origin}/ambulance/track/${ambulanceRequest.requestId}`}
              InputProps={{ readOnly: true,
                endAdornment: <InputAdornment position="end">
                  <IconButton size="small" onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/ambulance/track/${ambulanceRequest.requestId}`)}>
                    <NavigationIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </InputAdornment>
              }}
              sx={{ mb: 3 }} />

            <Stack spacing={2}>
              <Button variant="contained" size="large" startIcon={<OpenInNewIcon />}
                onClick={goToTracking}
                sx={{ bgcolor: '#C62828', '&:hover': { bgcolor: '#B71C1C' }, borderRadius: 2, fontWeight: 700 }}>
                Open Live Tracking
              </Button>
              <Button variant="outlined" onClick={() => navigate('/dashboard')}
                sx={{ borderColor: '#C62828', color: '#C62828', borderRadius: 2 }}>
                Back to Dashboard
              </Button>
            </Stack>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
