import React, { useState, useEffect } from 'react';
import CountryStateCitySelect from '../components/CountryStateCitySelect';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  TextField,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate } from 'react-router-dom';

const BLANK_FORM = {
  name: '',
  type: '',
  specialization: '',
  licenseNumber: '',
  experienceYears: '',
  consultationFee: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  country: '',
  bio: '',
};

const Providers = () => {
  const { t } = useTranslation();
  const [providers, setProviders] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [ratingDraft, setRatingDraft] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(BLANK_FORM);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [profilePending, setProfilePending] = useState(false);
  const [nearMe, setNearMe] = useState(false);
  const [nearMeLoading, setNearMeLoading] = useState(false);
  const [nearMeProviders, setNearMeProviders] = useState(null); // null = not fetched yet
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlSpecialization = searchParams.get('specialization') || '';
  const urlDepartmentId = searchParams.get('departmentId') || '';   // legacy single
  const urlDepartmentIds = searchParams.get('departmentIds') || ''; // new multi
  const urlHospitalId = searchParams.get('hospitalId') || '';
  const urlHospitalName = searchParams.get('hospitalName') || '';
  const urlDeptNames = searchParams.get('deptNames') || '';         // display only
  const urlUnmapped = searchParams.get('unmapped') === 'true';
  // Resolved dept IDs to filter by (prefer new multi param)
  const activeDeptIds = urlDepartmentIds
    ? urlDepartmentIds.split(',').map((s) => s.trim()).filter(Boolean)
    : urlDepartmentId ? [urlDepartmentId] : [];

  const canCreateProfile = user?.role === 'doctor' || user?.role === 'hospital';

  const hasOwnProfile = providers.some((p) => {
    const email = (user?.email || '').toLowerCase();
    if (user?.role === 'doctor') return p.type === 'doctor' && p.email?.toLowerCase() === email;
    if (user?.role === 'hospital') return p.type === 'hospital' && p.email?.toLowerCase() === email;
    return false;
  });

  useEffect(() => {
    fetchProviders();
  }, [filterType, user?.role, user?.email, urlSpecialization, urlDepartmentIds, urlDepartmentId, urlHospitalId, urlUnmapped]);

  // When nearMe toggled off, clear near-me results
  useEffect(() => {
    if (!nearMe) setNearMeProviders(null);
  }, [nearMe]);

  const toggleNearMe = () => {
    if (nearMe) { setNearMe(false); return; }
    setNearMeLoading(true);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        try {
          const params = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, radius: 100 };
          if (filterType) params.type = filterType;
          const res = await api.get('/providers/nearby', { params });
          setNearMeProviders(res.data.providers || []);
          setNearMe(true);
        } catch {
          setNearMeProviders(null);
        } finally {
          setNearMeLoading(false);
        }
      },
      () => { setNearMeLoading(false); alert(t('providers.alert.locationDenied')); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Displayed list: if nearMe, show sorted nearby list; otherwise standard list
  const displayedProviders = nearMe && nearMeProviders !== null ? nearMeProviders : providers;

  const fetchProviders = async () => {
    // Unmapped service — no providers to show
    if (urlUnmapped) {
      setProviders([]);
      return;
    }
    try {
      let list = [];
      // When hospitalId is set (Quick Services), filter by hospital only —
      // departmentId is skipped because deptAssignments in work_schedule may not
      // match the abbreviated dept names, and specialization values in DB differ
      // from the service tile label (e.g. 'Cardiologist' vs 'Cardiology').
      const hasContextFilter = !!urlHospitalId;
      if (activeDeptIds.length > 1 && !hasContextFilter) {
        // Multi-dept fetch only when no hospitalId (legacy path)
        const results = await Promise.allSettled(
          activeDeptIds.map((dId) => {
            const p = {};
            if (filterType) p.type = filterType;
            p.departmentId = dId;
            return api.get('/providers', { params: p });
          })
        );
        const seen = new Set();
        results.forEach((r) => {
          if (r.status === 'fulfilled') {
            (r.value.data?.providers || []).forEach((p) => {
              if (!seen.has(p.id)) { seen.add(p.id); list.push(p); }
            });
          }
        });
      } else {
        const params = {};
        if (filterType) params.type = filterType;
        // Only send specialization when no hospital/dept context filter active
        if (!hasContextFilter && urlSpecialization) params.specialization = urlSpecialization;
        if (!hasContextFilter && activeDeptIds[0]) params.departmentId = activeDeptIds[0];
        if (urlHospitalId) params.hospitalId = urlHospitalId;
        const response = await api.get('/providers', { params });
        list = response.data.providers || [];
      }

      // Apply role-based filter only when not browsing via Quick Services
      if (!urlSpecialization && activeDeptIds.length === 0 && !urlHospitalId) {
        if (user?.role === 'doctor') {
          const email = (user.email || '').toLowerCase();
          list = list.filter(
            (p) => p.type === 'hospital' || (p.type === 'doctor' && p.email && p.email.toLowerCase() === email)
          );
        } else if (user?.role === 'hospital') {
          const email = (user.email || '').toLowerCase();
          list = list.filter((p) => p.type === 'hospital' && p.email && p.email.toLowerCase() === email);
        }
      }

      setProviders(list);
    } catch (error) {
      console.error('Error fetching providers:', error);
    }
  };

  const openCreate = () => {
    setForm({
      ...BLANK_FORM,
      type: user?.role === 'hospital' ? 'hospital' : 'doctor',
      email: user?.email || '',
      name: user?.name || '',
    });
    setCreateOpen(true);
  };

  const handleFormChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const submitCreate = async () => {
    if (!form.name.trim() || !form.type) {
      setStatus({ type: 'error', message: t('providers.required') });
      return;
    }
    setFormSubmitting(true);
    try {
      const payload = { ...form };
      if (payload.experienceYears) payload.experienceYears = Number(payload.experienceYears);
      if (payload.consultationFee) payload.consultationFee = Number(payload.consultationFee);
      // Remove empty strings so DB uses defaults
      Object.keys(payload).forEach((k) => { if (payload[k] === '') delete payload[k]; });
      const res = await api.post('/providers', payload);
      if (res.data.pending) {
        setProfilePending(true);
        setStatus({ type: 'success', message: t('providers.msg.pending') });
      } else {
        setStatus({ type: 'success', message: t('providers.msg.createSuccess') });
        fetchProviders();
      }
      setCreateOpen(false);
    } catch (err) {
      const msg = err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || t('providers.msg.createFailed');
      setStatus({ type: 'error', message: msg });
    } finally {
      setFormSubmitting(false);
    }
  };

  const submitRating = async (providerId) => {
    const rating = Number(ratingDraft[providerId]);
    if (!rating || rating < 1 || rating > 5) {
      setStatus({ type: 'error', message: t('providers.msg.ratingRange') });
      return;
    }
    try {
      setStatus({ type: '', message: '' });
      await api.post(`/providers/${providerId}/rate`, { rating });
      setStatus({ type: 'success', message: t('providers.msg.ratingThanks') });
      setRatingDraft((prev) => ({ ...prev, [providerId]: '' }));
      fetchProviders();
    } catch (err) {
      const message = err.response?.data?.error || 'Could not submit rating';
      setStatus({ type: 'error', message });
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          {t('providers.title')}
        </Typography>
        {status.message && (
          <Paper sx={{ p: 1.5, mb: 2 }} elevation={0}>
            <Typography color={status.type === 'error' ? 'error' : 'success.main'} variant="body2">
              {status.message}
            </Typography>
          </Paper>
        )}
        {profilePending && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('providers.msg.pendingAlert')}
          </Alert>
        )}
        {urlUnmapped && (
          <Alert severity="warning" sx={{ mb: 2 }} onClose={() => navigate('/providers')}>
            <Typography variant="body2" fontWeight={600}>{t('providers.alert.unmappedTitle')}</Typography>
            <Typography variant="body2">
              <strong>{urlSpecialization || t('providers.alert.unmappedSpec')}</strong> {t('providers.alert.unmappedDesc')}
            </Typography>
          </Alert>
        )}
        {urlSpecialization && !urlUnmapped && (
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              {urlHospitalName && (
                <Chip
                  label={urlHospitalName}
                  size="small"
                  sx={{ bgcolor: '#e3f2fd', color: '#0984e3', fontWeight: 700 }}
                />
              )}
              {urlDeptNames && urlDeptNames.split(',').map((dn, i) => (
                <Chip
                  key={i}
                  label={dn.trim()}
                  size="small"
                  sx={{ bgcolor: '#f0f4ff', color: '#6c63ff', fontWeight: 600 }}
                />
              ))}
              <Chip
                label={urlSpecialization}
                color="primary"
                variant="outlined"
                onDelete={() => navigate('/providers')}
              />
            </Box>
          </Box>
        )}
        {!urlSpecialization && !urlUnmapped && (
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <TextField
              select
              label={t('providers.filter.type')}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">{t('providers.filter.all')}</MenuItem>
              <MenuItem value="hospital">{t('providers.type.hospital')}</MenuItem>
              <MenuItem value="doctor">{t('providers.type.doctor')}</MenuItem>
              <MenuItem value="lab">{t('providers.type.lab')}</MenuItem>
              <MenuItem value="pharmacy">{t('providers.type.pharmacy')}</MenuItem>
            </TextField>
            {canCreateProfile && !hasOwnProfile && !profilePending && (
              <Button variant="contained" color="primary" onClick={openCreate}>
                {t('providers.createProfile')}
              </Button>
            )}
            <Tooltip title={nearMe ? t('providers.nearMe.tooltip.show') : t('providers.nearMe.tooltip.sort')}>
              <Button
                variant={nearMe ? 'contained' : 'outlined'}
                color={nearMe ? 'success' : 'inherit'}
                startIcon={nearMeLoading ? <CircularProgress size={16} /> : <MyLocationIcon />}
                onClick={toggleNearMe}
                disabled={nearMeLoading}
              >
                {nearMe ? t('providers.nearMe.active') : t('providers.nearMe')}
              </Button>
            </Tooltip>
          </Box>
        )}
      </Box>

      {nearMe && nearMeProviders !== null && (
        <Alert severity="info" icon={<MyLocationIcon />} sx={{ mb: 2 }}>
          {t('providers.nearMe.showing', { count: displayedProviders.length })}
        </Alert>
      )}

      <Grid container spacing={3}>
        {displayedProviders.map((provider) => (
          <Grid item xs={12} md={6} key={provider.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {provider.name}
                </Typography>
                <Box sx={{ mb: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                  <Chip label={provider.type} size="small" color="primary" />
                  {provider.is_verified && (
                    <Chip label={t('providers.card.verified')} size="small" color="success" />
                  )}
                  {provider.distance != null && (
                    <Chip
                      label={`${provider.distance.toFixed(1)} ${t('providers.card.kmAway')}`}
                      size="small"
                      icon={<MyLocationIcon style={{ fontSize: 12 }} />}
                      sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', fontWeight: 600 }}
                    />
                  )}
                </Box>
                {provider.specialization && (
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {t('providers.card.specialization')}: {provider.specialization}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {[provider.address, provider.city, provider.state, provider.country].filter(Boolean).join(', ') || '—'}
                </Typography>
                {provider.phone && (
                  <Typography variant="body2" color="text.secondary">
                    {t('providers.card.phone')}: {provider.phone}
                  </Typography>
                )}
                {provider.rating > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    {t('providers.card.rating')}: {provider.rating}/5.0
                  </Typography>
                )}
                {user?.role === 'patient' && (
                  <Box sx={{ mt: 2, display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      select
                      label={t('providers.card.rate')}
                      size="small"
                      value={ratingDraft[provider.id] || ''}
                      onChange={(e) => setRatingDraft((prev) => ({ ...prev, [provider.id]: e.target.value }))}
                      sx={{ width: 100 }}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <MenuItem key={n} value={n}>{n}</MenuItem>
                      ))}
                    </TextField>
                    <Button variant="contained" size="small" onClick={() => submitRating(provider.id)}>
                      {t('providers.card.submitRating')}
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {displayedProviders.length === 0 && (
        <Paper sx={{ p: 3, textAlign: 'center', mt: 3 }}>
          <Typography variant="body1" color="text.secondary">
            {nearMe ? t('providers.empty.nearMe') : t('providers.empty.all')}
          </Typography>
        </Paper>
      )}

      {/* Create Provider Profile Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('providers.createProfile')}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField label={t('providers.form.fullName')} name="name" value={form.name} onChange={handleFormChange} fullWidth />
            <TextField select label={t('providers.form.typeLabel')} name="type" value={form.type} onChange={handleFormChange} fullWidth>
              <MenuItem value="doctor">{t('providers.type.doctor')}</MenuItem>
              <MenuItem value="hospital">{t('providers.type.hospital')}</MenuItem>
              <MenuItem value="lab">{t('providers.type.lab')}</MenuItem>
              <MenuItem value="pharmacy">{t('providers.type.pharmacy')}</MenuItem>
            </TextField>
            <TextField label={t('providers.form.specialization')} name="specialization" value={form.specialization} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.licenseNumber')} name="licenseNumber" value={form.licenseNumber} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.experienceYears')} name="experienceYears" type="number" value={form.experienceYears} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.consultationFee')} name="consultationFee" type="number" value={form.consultationFee} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.phone')} name="phone" value={form.phone} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.email')} name="email" value={form.email} onChange={handleFormChange} fullWidth />
            <TextField label={t('providers.form.address')} name="address" value={form.address} onChange={handleFormChange} fullWidth />
            <CountryStateCitySelect
              country={form.country}
              state={form.state}
              city={form.city}
              onChange={(update) => setForm((prev) => ({ ...prev, ...update }))}
              size="medium"
            />
            <TextField label={t('providers.form.bio')} name="bio" value={form.bio} onChange={handleFormChange} multiline rows={3} fullWidth />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)} disabled={formSubmitting}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={submitCreate} disabled={formSubmitting}>
            {formSubmitting ? t('providers.form.creating') : t('providers.form.createProfile')}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Providers;
