import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  MenuItem,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const Register = () => {
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    name: '',
    role: 'patient',
    phone: '',
    address: '',
    registrationNumber: '',
    yearsOfService: '',
    services: [],
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    abhaNumber: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleServicesChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const genderOptions = ['female', 'male', 'nonBinary', 'preferNot'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    console.log('Submitting registration:', formData);

    try {
      const payload = { ...formData };
      if (formData.role === 'hospital') {
        payload.firstName = formData.name || 'Hospital';
        payload.lastName = '';
      }
      if (formData.role !== 'patient') {
        delete payload.dateOfBirth;
        delete payload.gender;
        delete payload.bloodGroup;
        delete payload.abhaNumber;
      }
      const result = await register(payload);
      console.log('Registration result:', result);
      
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error || 'Registration failed');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            {t('auth.register.title')}
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            {formData.role === 'hospital' ? (
              <TextField
                margin="normal"
                required
                fullWidth
                label={t('auth.register.hospitalName')}
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            ) : (
              <>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label={t('auth.register.firstName')}
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label={t('auth.register.lastName')}
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </>
            )}
            <TextField
              margin="normal"
              required
              fullWidth
              label={t('auth.register.email')}
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              label={t('auth.register.password')}
              name="password"
              type="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              fullWidth
              label={t('auth.register.phone')}
              name="phone"
              value={formData.phone}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              select
              label={t('auth.register.role')}
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <MenuItem value="patient">{t('roles.patient')}</MenuItem>
              <MenuItem value="doctor">{t('roles.doctor')}</MenuItem>
              <MenuItem value="hospital">{t('roles.hospital')}</MenuItem>
              <MenuItem value="staff">{t('roles.staff')}</MenuItem>
              <MenuItem value="admin">{t('roles.admin')}</MenuItem>
            </TextField>
            {formData.role === 'patient' && (
              <>
                <TextField
                  margin="normal"
                  fullWidth
                  type="date"
                  label={t('auth.register.dateOfBirth')}
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  select
                  label={t('auth.register.gender')}
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  {genderOptions.map((option) => (
                    <MenuItem key={option} value={option}>
                      {t(`auth.register.genderOptions.${option}`)}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.bloodGroup')}
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.abhaNumber')}
                  name="abhaNumber"
                  value={formData.abhaNumber}
                  onChange={handleChange}
                />
              </>
            )}
            {formData.role === 'hospital' && (
              <>
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.address')}
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.registrationNumber')}
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.yearsOfService')}
                  name="yearsOfService"
                  type="number"
                  value={formData.yearsOfService}
                  onChange={handleChange}
                />
                <TextField
                  select
                  margin="normal"
                  fullWidth
                  label={t('auth.register.services')}
                  SelectProps={{ multiple: true, value: formData.services, onChange: handleServicesChange }}
                  helperText={t('auth.register.servicesHelper')}
                >
                  {['Cardiology','Orthopedics','OB/GYN','Pediatrics','Emergency','Oncology','Radiology','Pathology','Pharmacy','Lab'].map((svc) => (
                    <MenuItem key={svc} value={svc}>{svc}</MenuItem>
                  ))}
                </TextField>
              </>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              {t('auth.register.submit')}
            </Button>
            <Box sx={{ textAlign: 'center' }}>
              <Link to="/login" style={{ textDecoration: 'none' }}>
                <Typography variant="body2" color="primary">
                  {t('auth.register.loginCta')}
                </Typography>
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
