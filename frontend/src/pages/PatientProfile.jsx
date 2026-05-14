import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DownloadIcon from '@mui/icons-material/Download';
import VerifiedIcon from '@mui/icons-material/Verified';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import AbhaLinkCard from '../components/AbhaLinkCard';
import RegistrationCard from '../components/RegistrationCard';

const defaultFormState = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  bloodGroup: '',
  abhaNumber: '',
  phoneNumber: '',
  address: '',
  baselineHeightCm: '',
  baselineWeightKg: '',
  chronicConditions: '',
  permanentMedications: '',
  knownAllergies: '',
  emergencyContactName: '',
  emergencyContactRelationship: '',
  emergencyContactPhone: '',
};

const parseListInput = (value) =>
  value
    .split(/\n|,/)
    .map((entry) => entry.trim())
    .filter(Boolean);

const parseNumericInput = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const mapProfileToForm = (profile) => ({
  firstName: profile?.firstName || '',
  lastName: profile?.lastName || '',
  dateOfBirth: (profile?.dateOfBirth || '').slice(0, 10),
  gender: profile?.gender || '',
  bloodGroup: profile?.bloodGroup || '',
  abhaNumber: profile?.abhaNumber || '',
  phoneNumber: profile?.phoneNumber || '',
  address: profile?.address || '',
  baselineHeightCm: profile?.baselineHeightCm ?? '',
  baselineWeightKg: profile?.baselineWeightKg ?? '',
  chronicConditions: (profile?.chronicConditions || []).join('\n'),
  permanentMedications: (profile?.permanentMedications || []).join('\n'),
  knownAllergies: (profile?.knownAllergies || []).join('\n'),
  emergencyContactName: profile?.emergencyContact?.name || '',
  emergencyContactRelationship: profile?.emergencyContact?.relationship || '',
  emergencyContactPhone: profile?.emergencyContact?.phone || '',
});

const PatientProfile = () => {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [formState, setFormState] = useState(defaultFormState);
  const [alert, setAlert] = useState(null);
  const [avatarSrc, setAvatarSrc] = useState(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [showRegCard, setShowRegCard] = useState(false);
  const fileInputRef = useRef(null);

  // ABHA card persistent download
  const [abhaCardStatus, setAbhaCardStatus] = useState(null); // { hasCard, abhaNumber, abhaAddress, abhaVerified, tokenExpiry }
  const [abhaCardImg, setAbhaCardImg] = useState(null);
  const [abhaCardLoading, setAbhaCardLoading] = useState(false);
  const [abhaCardError, setAbhaCardError] = useState('');

  // Load saved avatar from user context
  useEffect(() => {
    if (user?.avatarUrl) setAvatarSrc(user.avatarUrl);
  }, [user?.avatarUrl]);

  // Check if user has a persisted ABHA x-token (can re-download card)
  useEffect(() => {
    if (user?.role !== 'patient') return;
    api.get('/abha/card/status')
      .then((r) => setAbhaCardStatus(r.data))
      .catch(() => setAbhaCardStatus({ hasCard: false }));
  }, [user]);

  const handleDownloadAbhaCard = async () => {
    setAbhaCardLoading(true);
    setAbhaCardError('');
    try {
      const r = await api.get('/abha/card');
      setAbhaCardImg(r.data.card);
    } catch (e) {
      setAbhaCardError(e.response?.data?.error || 'Failed to fetch ABHA card. Please try again.');
    } finally {
      setAbhaCardLoading(false);
    }
  };

  // After ABHA linking, refresh card status
  const handleAbhaLinkedWithCardRefresh = async () => {
    await handleAbhaLinked();
    api.get('/abha/card/status').then((r) => setAbhaCardStatus(r.data)).catch(() => {});
    api.get('/abha/card').then((r) => setAbhaCardImg(r.data.card)).catch(() => {});
  };

  // Resize image to max 256×256 and return base64 data URL
  const resizeImage = (file) =>
    new Promise((resolve, reject) => {
      const MAX = 256;
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = url;
    });

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAlert({ type: 'error', message: 'Please select an image file.' });
      return;
    }
    setAvatarLoading(true);
    setAlert(null);
    try {
      const base64 = await resizeImage(file);
      setAvatarSrc(base64);
      const res = await api.patch('/users/me/avatar', { avatar: base64 });
      if (res.data?.user && updateUser) {
        updateUser({ ...user, avatarUrl: base64 });
      }
      setAlert({ type: 'success', message: 'Profile photo updated!' });
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.error || 'Failed to upload photo.' });
    } finally {
      setAvatarLoading(false);
    }
  };

  const isPatient = user?.role === 'patient';

  const profileQuery = useQuery(
    ['patient-profile'],
    async () => {
      const response = await api.get('/patients/me');
      return response.data.profile;
    },
    { enabled: isPatient }
  );

  useEffect(() => {
    if (profileQuery.data) {
      setFormState((prev) => ({ ...prev, ...mapProfileToForm(profileQuery.data) }));
    }
  }, [profileQuery.data]);

  // Called by AbhaLinkCard after successful ABHA validation.
  // Fetches fresh profile from the server (which now has ABHA-derived fields)
  // and applies it directly to the form so the UI updates immediately.
  const handleAbhaLinked = async () => {
    try {
      const res = await api.get('/patients/me');
      const fresh = res.data?.profile;
      if (fresh) {
        setFormState(mapProfileToForm(fresh));
        queryClient.setQueryData(['patient-profile'], fresh);
      }
    } catch (_) {
      // fallback: at least invalidate so next render picks up new data
      queryClient.invalidateQueries(['patient-profile']);
    }
  };

  const mutation = useMutation(
    async (payload) => {
      const response = await api.put('/patients/me', payload);
      return response.data;
    },
    {
      onSuccess: (data) => {
        setAlert({ type: 'success', message: data.message || 'Profile updated successfully.' });
        if (data.profile) {
          setFormState(mapProfileToForm(data.profile));
        }
        if (data.user && updateUser) {
          updateUser({
            ...user,
            id: data.user.id,
            email: data.user.email,
            firstName: data.user.firstName,
            lastName: data.user.lastName,
            role: data.user.role,
            phone: data.user.phone,
          });
        }
        queryClient.invalidateQueries(['patient-profile']);
      },
      onError: (error) => {
        const message = error.response?.data?.error || error.response?.data?.message || 'Failed to update profile.';
        setAlert({ type: 'error', message });
      },
    }
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const formPayload = useMemo(() => {
    const emergencyContact = {
      name: formState.emergencyContactName.trim(),
      relationship: formState.emergencyContactRelationship.trim(),
      phone: formState.emergencyContactPhone.trim(),
    };

    const hasEmergencyContact = Object.values(emergencyContact).some(Boolean);

    return {
      firstName: formState.firstName.trim() || undefined,
      lastName: formState.lastName.trim() || undefined,
      dateOfBirth: formState.dateOfBirth || undefined,
      gender: formState.gender.trim() || undefined,
      bloodGroup: formState.bloodGroup.trim() || undefined,
      abhaNumber: formState.abhaNumber.trim() || undefined,
      phoneNumber: formState.phoneNumber.trim() || undefined,
      address: formState.address.trim() || undefined,
      baselineHeightCm: parseNumericInput(formState.baselineHeightCm),
      baselineWeightKg: parseNumericInput(formState.baselineWeightKg),
      chronicConditions: parseListInput(formState.chronicConditions),
      permanentMedications: parseListInput(formState.permanentMedications),
      knownAllergies: parseListInput(formState.knownAllergies),
      emergencyContact: hasEmergencyContact ? emergencyContact : undefined,
    };
  }, [formState]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setAlert(null);
    mutation.mutate(formPayload);
  };

  if (!isPatient) {
    return (
      <Container maxWidth="sm">
        <Card sx={{ mt: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {t('profile.unavailable')}
            </Typography>
            <Typography color="text.secondary">
              {t('profile.unavailableDesc')}
            </Typography>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (profileQuery.isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (profileQuery.isError) {
    return (
      <Container maxWidth="sm">
        <Card sx={{ mt: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {t('profile.loadError')}
            </Typography>
            <Typography color="text.secondary">
              Please try again later.
            </Typography>
          </CardContent>
        </Card>
      </Container>
    );
  }

  

  return (
    <Box sx={{ background: 'linear-gradient(180deg,#f7f9fc 0%,#eef2ff 35%,#fdfdfd 100%)', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            background: 'linear-gradient(120deg,#1d2671,#c33764)',
            borderRadius: 4,
            p: { xs: 3, md: 5 },
            color: 'white',
            boxShadow: '0 20px 45px rgba(29,38,113,0.35)',
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="center">
            {/* Clickable avatar with camera overlay */}
            <Box sx={{ position: 'relative', flexShrink: 0 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarChange}
              />
              <Tooltip title="Click to change photo">
                <Box
                  onClick={() => !avatarLoading && fileInputRef.current?.click()}
                  sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }}
                >
                  <Avatar
                    src={avatarSrc || undefined}
                    sx={{ width: 96, height: 96, bgcolor: 'rgba(255,255,255,0.2)', fontSize: 36, fontWeight: 600 }}
                  >
                    {!avatarSrc && (formState.firstName || user?.firstName || '?').charAt(0).toUpperCase()}
                  </Avatar>
                  {/* Camera overlay */}
                  <Box
                    sx={{
                      position: 'absolute', inset: 0, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      bgcolor: 'rgba(0,0,0,0.35)',
                      opacity: avatarLoading ? 1 : 0,
                      transition: 'opacity 0.2s',
                      '&:hover': { opacity: 1 },
                    }}
                  >
                    {avatarLoading
                      ? <CircularProgress size={28} sx={{ color: 'white' }} />
                      : <PhotoCameraIcon sx={{ color: 'white', fontSize: 28 }} />}
                  </Box>
                </Box>
              </Tooltip>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, opacity: 0.8, textAlign: 'center' }}>
                Change photo
              </Typography>
            </Box>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h4" sx={{ fontFamily: '"Space Grotesk", "Segoe UI", sans-serif', fontWeight: 600 }}>
                {formState.firstName || user?.firstName || 'Patient'} {formState.lastName || user?.lastName || ''}
              </Typography>
              <Typography sx={{ opacity: 0.9 }}>{user?.email}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
                {formState.bloodGroup && <Chip label={`Blood: ${formState.bloodGroup}`} color="default" />}
                {formState.gender && <Chip label={formState.gender} />}
                {formState.dateOfBirth && <Chip label={`DOB: ${formState.dateOfBirth}`} />}
              </Stack>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                size="large"
                onClick={() => setShowRegCard(true)}
                sx={{
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  borderColor: 'rgba(255,255,255,0.5)',
                  fontWeight: 600,
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.25)' },
                }}
              >
                My Card
              </Button>
              <Button
                type="submit"
                variant="contained"
                size="large"
                startIcon={<SaveIcon />}
                disabled={mutation.isLoading}
                sx={{
                  backgroundColor: 'white',
                  color: '#1d2671',
                  fontWeight: 600,
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.85)' },
                }}
                onClick={(e) => {
                  e.preventDefault();
                  handleSubmit(e);
                }}
              >
                {mutation.isLoading ? '...' : t('profile.save')}
              </Button>
            </Box>
          </Stack>
          {alert && (
            <Alert
              severity={alert.type}
              onClose={() => setAlert(null)}
              sx={{ mt: 3, backgroundColor: 'rgba(255,255,255,0.15)', color: 'white' }}
            >
              {alert.message}
            </Alert>
          )}
        </Box>

        <Grid container spacing={3} sx={{ mt: 3 }} component="form" onSubmit={handleSubmit}>
          <Grid item xs={12}>
            <Stack spacing={3}>
              <Paper sx={{ p: 3, borderRadius: 3, backgroundColor: 'white' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  {t('profile.section.personal')}
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.firstName')} name="firstName" value={formState.firstName} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.lastName')} name="lastName" value={formState.lastName} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={t('profile.dob')}
                      name="dateOfBirth"
                      type="date"
                      value={formState.dateOfBirth}
                      onChange={handleChange}
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.gender')} name="gender" value={formState.gender} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.bloodGroup')} name="bloodGroup" value={formState.bloodGroup} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.abha')} name="abhaNumber" value={formState.abhaNumber} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label={t('profile.phone')} name="phoneNumber" value={formState.phoneNumber} onChange={handleChange} fullWidth />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={t('profile.height')}
                      name="baselineHeightCm"
                      value={formState.baselineHeightCm}
                      onChange={handleChange}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={t('profile.weight')}
                      name="baselineWeightKg"
                      value={formState.baselineWeightKg}
                      onChange={handleChange}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label={t('profile.address')}
                      name="address"
                      value={formState.address}
                      onChange={handleChange}
                      fullWidth
                      multiline
                      minRows={2}
                    />
                  </Grid>
                </Grid>
              </Paper>

              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  {t('profile.section.emergency')}
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label={t('profile.emergencyName')}
                      name="emergencyContactName"
                      value={formState.emergencyContactName}
                      onChange={handleChange}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label={t('profile.emergencyRelation')}
                      name="emergencyContactRelationship"
                      value={formState.emergencyContactRelationship}
                      onChange={handleChange}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label={t('profile.emergencyPhone')}
                      name="emergencyContactPhone"
                      value={formState.emergencyContactPhone}
                      onChange={handleChange}
                      fullWidth
                    />
                  </Grid>
                </Grid>
              </Paper>

              {/* ABHA Health Account Linking */}
              <AbhaLinkCard onLinked={handleAbhaLinkedWithCardRefresh} />

              {/* ── Persistent ABHA Card Download ── */}
              {(abhaCardStatus?.hasCard || abhaCardStatus?.abhaNumber) && (
                <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#4caf50' }}>
                  <CardContent sx={{ pb: '12px !important' }}>
                    <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                      <VerifiedIcon sx={{ color: '#4caf50', fontSize: 22 }} />
                      <Typography fontWeight={700} fontSize={14} color="#2e7d32">
                        ABHA Card
                      </Typography>
                      {abhaCardStatus.abhaNumber && (
                        <Chip
                          label={abhaCardStatus.abhaNumber}
                          size="small"
                          sx={{ fontFamily: 'monospace', fontWeight: 700, bgcolor: '#e8f5e9', color: '#2e7d32', fontSize: 11 }}
                        />
                      )}
                    </Stack>

                    {abhaCardError && (
                      <Alert severity="error" sx={{ mb: 1.5, fontSize: 13 }}>{abhaCardError}</Alert>
                    )}

                    {abhaCardImg ? (
                      <Box>
                        <Box
                          component="img"
                          src={abhaCardImg}
                          alt="ABHA Card"
                          sx={{ width: '100%', maxWidth: 400, borderRadius: 1.5, border: '1px solid #e0e0e0', display: 'block', mb: 1.5 }}
                        />
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<DownloadIcon />}
                            href={abhaCardImg}
                            download="ABHA_Card.png"
                            sx={{ bgcolor: '#4caf50', '&:hover': { bgcolor: '#388e3c' }, fontWeight: 600 }}
                          >
                            Download ABHA Card
                          </Button>
                          <Button size="small" variant="outlined" color="inherit" onClick={() => setAbhaCardImg(null)}>
                            Close Preview
                          </Button>
                        </Stack>
                      </Box>
                    ) : abhaCardStatus?.hasCard ? (
                      <Box>
                        <Typography variant="body2" color="text.secondary" mb={1.5}>
                          Your ABHA card is available. Download it anytime to use at any ABDM-connected facility.
                        </Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={abhaCardLoading ? <CircularProgress size={14} /> : <CreditCardIcon />}
                          onClick={handleDownloadAbhaCard}
                          disabled={abhaCardLoading}
                          sx={{ borderColor: '#4caf50', color: '#2e7d32', fontWeight: 600 }}
                        >
                          {abhaCardLoading ? 'Fetching card\u2026' : 'View & Download ABHA Card'}
                        </Button>
                      </Box>
                    ) : (
                      <Box>
                        <Typography variant="body2" color="text.secondary" mb={1.5}>
                          Your ABHA is linked but the download session has expired. Re-verify your Aadhaar OTP above to get a fresh download link.
                        </Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={abhaCardLoading ? <CircularProgress size={14} /> : <CreditCardIcon />}
                          onClick={handleDownloadAbhaCard}
                          disabled={abhaCardLoading}
                          sx={{ borderColor: '#4caf50', color: '#2e7d32', fontWeight: 600 }}
                        >
                          {abhaCardLoading ? 'Fetching card\u2026' : 'Try Download ABHA Card'}
                        </Button>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              )}

            </Stack>
          </Grid>
        </Grid>
      </Container>
      <RegistrationCard open={showRegCard} onClose={() => setShowRegCard(false)} />
    </Box>
  );
};

export default PatientProfile;
