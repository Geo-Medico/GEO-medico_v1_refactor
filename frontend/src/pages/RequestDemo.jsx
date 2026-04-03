import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Container, Grid, MenuItem, Paper,
  Stack, TextField, Typography, Alert, CircularProgress, Chip,
} from '@mui/material';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import api from '../utils/api';
import { useTranslation } from 'react-i18next';

const TEAL = '#00796B';
const TEAL_DARK = '#004D40';
const TEAL_LIGHT = '#E0F2F1';
const NAVY = '#1A2332';
const CORAL = '#FF6B6B';

const ROLE_OPTIONS = [
  'Hospital Administrator',
  'Healthcare Provider / Doctor',
  'Clinic Owner',
  'Healthcare IT Manager',
  'Government / Public Health',
  'Insurance Company',
  'Pharmacy Chain',
  'Other',
];

const BENEFIT_ICONS = [
  <LocalHospitalIcon sx={{ color: TEAL }} />,
  <PeopleIcon sx={{ color: TEAL }} />,
  <CalendarMonthIcon sx={{ color: TEAL }} />,
  <SecurityIcon sx={{ color: TEAL }} />,
];

export default function RequestDemo() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    organization: '',
    role: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      setError(t('demo.form.required'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/demo-requests', {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        organization: form.organization,
        role: form.role,
        message: form.message,
      });
      setSubmitted(true);
    } catch (err) {
      const msg =
        err.response?.data?.errors?.[0]?.msg ||
        err.response?.data?.error ||
        'Failed to submit. Please try again.';
      // Note: server errors are shown as-is, fallback uses t()
      setError(msg || t('demo.form.submitError'));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Box sx={{ bgcolor: '#F7F9FC', minHeight: '80vh', display: 'flex', alignItems: 'center' }}>
        <Container maxWidth="sm">
          <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, border: '1px solid #E8ECF0', textAlign: 'center' }}>
            <CheckCircleIcon sx={{ fontSize: 72, color: TEAL, mb: 2 }} />
            <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mb: 1 }}>
              {t('demo.success.title')}
            </Typography>
            <Typography variant="body1" sx={{ color: '#6B7A8D', mb: 3, lineHeight: 1.8 }}>
              {t('demo.success.body')}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
              <Button
                variant="contained"
                onClick={() => navigate('/')}
                sx={{ bgcolor: TEAL, color: '#fff', borderRadius: 2, fontWeight: 700, px: 4,
                  '&:hover': { bgcolor: TEAL_DARK } }}
              >
                Back to Home
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/register')}
                sx={{ borderColor: TEAL, color: TEAL, borderRadius: 2, fontWeight: 600, px: 4 }}
              >
                Register Free
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#F7F9FC', minHeight: '100vh' }}>
      {/* Header band */}
      <Box sx={{ background: `linear-gradient(135deg, ${TEAL_DARK} 0%, ${NAVY} 100%)`, py: { xs: 6, md: 8 } }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Chip
            label={t('demo.badge')}
            sx={{ mb: 2, bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', fontWeight: 700, letterSpacing: 1,
              backdropFilter: 'blur(6px)' }}
          />
          <Typography variant="h3" fontWeight={800} sx={{ color: '#fff', mb: 1.5, fontSize: { xs: '2rem', md: '2.8rem' } }}>
            {t('demo.title')}
          </Typography>
          <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 400, maxWidth: 560, mx: 'auto' }}>
            {t('demo.subtitle')}
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
        <Grid container spacing={5} alignItems="flex-start">

          {/* Left — benefits */}
          <Grid item xs={12} md={4}>
            <Typography variant="h6" fontWeight={700} sx={{ color: NAVY, mb: 3 }}>
              {t('demo.whatToExpect')}
            </Typography>
            <Stack spacing={2.5}>
              {BENEFIT_ICONS.map((icon, i) => (
                <Stack key={i} direction="row" spacing={1.5} alignItems="flex-start">
                  <Box sx={{ mt: 0.3 }}>{icon}</Box>
                  <Typography variant="body2" sx={{ color: '#6B7A8D', lineHeight: 1.7 }}>{t(`demo.benefit.${i}`)}</Typography>
                </Stack>
              ))}
            </Stack>

            <Paper elevation={0} sx={{ mt: 4, p: 2.5, bgcolor: TEAL_LIGHT, borderRadius: 3, border: `1px solid ${TEAL}30` }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: TEAL_DARK, mb: 1 }}>
                {t('demo.alreadySigned.title')}
              </Typography>
              <Typography variant="body2" sx={{ color: TEAL_DARK, mb: 2 }}>
                {t('demo.alreadySigned.body')}
              </Typography>
              <Stack spacing={1}>
                <Button variant="contained" size="small" fullWidth onClick={() => navigate('/login')}
                  sx={{ bgcolor: TEAL, color: '#fff', borderRadius: 2, fontWeight: 600,
                    '&:hover': { bgcolor: TEAL_DARK } }}>
                  {t('common.login')}
                </Button>
                <Button variant="outlined" size="small" fullWidth onClick={() => navigate('/register')}
                  sx={{ borderColor: TEAL, color: TEAL, borderRadius: 2, fontWeight: 600 }}>
                  {t('common.registerFree')}
                </Button>
              </Stack>
            </Paper>
          </Grid>

          {/* Right — form */}
          <Grid item xs={12} md={8}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: 4, border: '1px solid #E8ECF0' }}>
              <Typography variant="h6" fontWeight={700} sx={{ color: NAVY, mb: 0.5 }}>
                {t('demo.form.title')}
              </Typography>
              <Typography variant="body2" sx={{ color: '#6B7A8D', mb: 3 }}>
                {t('demo.form.subtitle')}
              </Typography>

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={`${t('demo.form.fullName')} *`}
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                      inputProps={{ maxLength: 200 }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={`${t('demo.form.email')} *`}
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                      inputProps={{ maxLength: 255 }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={t('demo.form.phone')}
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                      inputProps={{ maxLength: 20 }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label={t('demo.form.organization')}
                      name="organization"
                      value={form.organization}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                      inputProps={{ maxLength: 200 }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      select
                      label={t('demo.form.role')}
                      name="role"
                      value={form.role}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                    >
                      <MenuItem value="">— Select your role —</MenuItem>
                      {ROLE_OPTIONS.map((r) => (
                        <MenuItem key={r} value={r}>{r}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label={t('demo.form.message')}
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      fullWidth
                      size="small"
                      multiline
                      rows={4}
                      inputProps={{ maxLength: 2000 }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={submitting}
                      fullWidth
                      startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
                      sx={{
                        bgcolor: CORAL, color: '#fff', fontWeight: 700, py: 1.4, borderRadius: 2,
                        fontSize: '1rem',
                        '&:hover': { bgcolor: '#e05555' },
                        boxShadow: '0 4px 20px rgba(255,107,107,0.4)',
                      }}
                    >
                      {submitting ? t('common.save') : t('demo.form.submit')}
                    </Button>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: '#9EA8B3' }}>
                      By submitting this form you agree to be contacted by the GEOMEDICO team.
                      We respect your privacy and will never share your details with third parties.
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          </Grid>

        </Grid>
      </Container>
    </Box>
  );
}
