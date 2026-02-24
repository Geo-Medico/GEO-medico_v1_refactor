import React, { useState, useEffect } from 'react';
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
} from '@mui/material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const Providers = () => {
  const [providers, setProviders] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [ratingDraft, setRatingDraft] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const { user } = useAuth();

  useEffect(() => {
    fetchProviders();
  }, [filterType, user?.role, user?.email]);

  const fetchProviders = async () => {
    try {
      const params = filterType ? { type: filterType } : {};
      const response = await api.get('/providers', { params });
      let list = response.data.providers || [];

      if (user?.role === 'doctor') {
        const email = (user.email || '').toLowerCase();
        list = list.filter(
          (p) => p.type === 'hospital' || (p.type === 'doctor' && p.email && p.email.toLowerCase() === email)
        );
      } else if (user?.role === 'hospital') {
        const email = (user.email || '').toLowerCase();
        list = list.filter((p) => p.type === 'hospital' && p.email && p.email.toLowerCase() === email);
      }

      setProviders(list);
    } catch (error) {
      console.error('Error fetching providers:', error);
    }
  };

  const submitRating = async (providerId) => {
    const rating = Number(ratingDraft[providerId]);
    if (!rating || rating < 1 || rating > 5) {
      setStatus({ type: 'error', message: 'Please select a rating between 1 and 5.' });
      return;
    }
    try {
      setStatus({ type: '', message: '' });
      await api.post(`/providers/${providerId}/rate`, { rating });
      setStatus({ type: 'success', message: 'Thanks for your rating.' });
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
          Healthcare Providers
        </Typography>
        {status.message && (
          <Paper sx={{ p: 1.5, mb: 2 }} elevation={0}>
            <Typography color={status.type === 'error' ? 'error' : 'success.main'} variant="body2">
              {status.message}
            </Typography>
          </Paper>
        )}
        <TextField
          select
          label="Filter by Type"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="hospital">Hospital</MenuItem>
          <MenuItem value="doctor">Doctor</MenuItem>
          <MenuItem value="lab">Lab</MenuItem>
          <MenuItem value="pharmacy">Pharmacy</MenuItem>
        </TextField>
      </Box>

      <Grid container spacing={3}>
        {providers.map((provider) => (
          <Grid item xs={12} md={6} key={provider.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {provider.name}
                </Typography>
                <Box sx={{ mb: 2 }}>
                  <Chip label={provider.type} size="small" color="primary" />
                  {provider.is_verified && (
                    <Chip label="Verified" size="small" color="success" sx={{ ml: 1 }} />
                  )}
                </Box>
                {provider.specialization && (
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Specialization: {provider.specialization}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {provider.address}, {provider.city}, {provider.state}
                </Typography>
                {provider.phone && (
                  <Typography variant="body2" color="text.secondary">
                    Phone: {provider.phone}
                  </Typography>
                )}
                {provider.rating > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Rating: {provider.rating}/5.0
                  </Typography>
                )}
                {user?.role === 'patient' && (
                  <Box sx={{ mt: 2, display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      select
                      label="Rate"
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
                      Submit
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {providers.length === 0 && (
        <Paper sx={{ p: 3, textAlign: 'center', mt: 3 }}>
          <Typography variant="body1" color="text.secondary">
            No providers found.
          </Typography>
        </Paper>
      )}
    </Container>
  );
};

export default Providers;
