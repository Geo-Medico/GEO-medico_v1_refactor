import React, { useEffect, useMemo, useState } from 'react';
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
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const userApiBase = import.meta.env.VITE_USER_API_URL || 'http://localhost:3001/api';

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
  dateOfBirth: profile?.dateOfBirth || '',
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

  const isPatient = user?.role === 'patient';

  const profileQuery = useQuery(
    ['patient-profile'],
    async () => {
      const response = await api.get('/patients/me', { baseURL: userApiBase });
      return response.data.profile;
    },
    { enabled: isPatient }
  );

  useEffect(() => {
    if (profileQuery.data) {
      setFormState((prev) => ({ ...prev, ...mapProfileToForm(profileQuery.data) }));
    }
  }, [profileQuery.data]);

  const mutation = useMutation(
    async (payload) => {
      const response = await api.put('/patients/me', payload, { baseURL: userApiBase });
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
            <Avatar
              sx={{ width: 96, height: 96, bgcolor: 'rgba(255,255,255,0.2)', fontSize: 36, fontWeight: 600 }}
            >
              {(formState.firstName || user?.firstName || '?').charAt(0).toUpperCase()}
            </Avatar>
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
            <Box>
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
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default PatientProfile;
