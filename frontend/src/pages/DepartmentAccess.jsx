import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import api from '../utils/api';
import deptApi from '../utils/deptApi';
import { useNavigate } from 'react-router-dom';

const DepartmentAccess = () => {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [hospitalId, setHospitalId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loadingDeps, setLoadingDeps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadHospitals();
  }, []);

  useEffect(() => {
    if (hospitalId) {
      loadDepartments(hospitalId);
    } else {
      setDepartments([]);
      setDepartmentId('');
    }
  }, [hospitalId]);

  const sortedHospitals = useMemo(
    () => [...hospitals].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [hospitals]
  );

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [departments]
  );

  const loadHospitals = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      setHospitals(res.data?.providers || []);
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to load hospitals' });
    }
  };

  const loadDepartments = async (id) => {
    setLoadingDeps(true);
    try {
      const res = await api.get(`/providers/${id}/departments`);
      let depts = res.data?.departments || [];
      // If hospital has no departments linked yet, fall back to full catalog
      if (!depts.length) {
        const catalogRes = await api.get('/departments');
        depts = catalogRes.data?.departments || [];
      }
      setDepartments(depts);
      if (depts.length) {
        setDepartmentId(String(depts[0].id));
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to load departments for this hospital' });
    } finally {
      setLoadingDeps(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!departmentId || !registerForm.email || !registerForm.password) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const selectedDept = departments.find((d) => String(d.id) === String(departmentId));
      const selectedHosp = hospitals.find((h) => String(h.id) === String(hospitalId));
      const res = await deptApi.post('/department-auth/register', {
        departmentId,
        email: registerForm.email,
        password: registerForm.password,
        name: registerForm.name,
      });
      localStorage.setItem('deptToken', res.data.token);
      localStorage.setItem('deptDepartmentId', String(departmentId));
      if (selectedDept) localStorage.setItem('deptDepartmentName', selectedDept.name || 'Department');
      if (selectedHosp) localStorage.setItem('deptHospitalName', selectedHosp.name || selectedHosp.email || 'Hospital');
      setStatus({ type: 'success', message: 'Department user created. Redirecting...' });
      navigate(`/department/${departmentId}/dashboard`);
    } catch (err) {
      const message = err.response?.data?.error || 'Registration failed';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!departmentId || !loginForm.email || !loginForm.password) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const selectedDept = departments.find((d) => String(d.id) === String(departmentId));
      const selectedHosp = hospitals.find((h) => String(h.id) === String(hospitalId));
      const res = await deptApi.post('/department-auth/login', {
        departmentId,
        email: loginForm.email,
        password: loginForm.password,
      });
      localStorage.setItem('deptToken', res.data.token);
      localStorage.setItem('deptDepartmentId', String(departmentId));
      if (selectedDept) localStorage.setItem('deptDepartmentName', selectedDept.name || 'Department');
      if (selectedHosp) localStorage.setItem('deptHospitalName', selectedHosp.name || selectedHosp.email || 'Hospital');
      setStatus({ type: 'success', message: 'Logged in. Redirecting...' });
      navigate(`/department/${departmentId}/dashboard`);
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Department Access
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Select your hospital and department, then create or use department credentials to access the department portal.
          </Typography>
        </Box>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>
        )}

        <Paper sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  required
                  label="Hospital"
                  fullWidth
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  helperText="Choose the hospital that owns the department"
                >
                  {sortedHospitals.map((h) => (
                    <MenuItem key={h.id} value={h.id}>
                      {h.name || h.email || `Hospital ${h.id}`}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  required
                  label="Department"
                  fullWidth
                  disabled={!hospitalId || loadingDeps}
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  helperText={hospitalId ? 'Choose a department' : 'Select a hospital first'}
                >
                  {sortedDepartments.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </Stack>
        </Paper>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Stack spacing={2} component="form" onSubmit={handleRegister}>
                <Typography variant="h6">Self-onboard department credentials</Typography>
                <TextField
                  label="Name (optional)"
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                  fullWidth
                />
                <TextField
                  required
                  label="Email"
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  fullWidth
                />
                <TextField
                  required
                  label="Password"
                  type="password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  fullWidth
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={!departmentId || submitting}
                >
                  {submitting ? 'Submitting...' : 'Create & Enter Portal'}
                </Button>
              </Stack>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Stack spacing={2} component="form" onSubmit={handleLogin}>
                <Typography variant="h6">Already have credentials?</Typography>
                <TextField
                  required
                  label="Email"
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  fullWidth
                />
                <TextField
                  required
                  label="Password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  fullWidth
                />
                <Button type="submit" variant="outlined" disabled={!departmentId || submitting}>
                  {submitting ? 'Signing in...' : 'Login to Portal'}
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>

        <Button variant="text" onClick={() => navigate('/')}>Back to home</Button>
      </Stack>
    </Container>
  );
};

export default DepartmentAccess;
