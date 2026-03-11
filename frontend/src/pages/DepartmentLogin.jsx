import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Paper, Stack, TextField, Button, Typography, Alert } from '@mui/material';
import deptApi from '../utils/deptApi';

const DepartmentLogin = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setSubmitting(true);
    try {
      const res = await deptApi.post('/department-auth/login', { departmentId, email, password });
      const { token } = res.data;
      localStorage.setItem('deptToken', token);
      localStorage.setItem('deptDepartmentId', String(departmentId));
      navigate(`/department/${departmentId}/dashboard`);
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Stack spacing={2} component="form" onSubmit={handleSubmit}>
          <Typography variant="h5">Department Login</Typography>
          <Typography variant="body2" color="text.secondary">
            Department ID: {departmentId}
          </Typography>
          {status.message && <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>}
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login'}
          </Button>
          <Button variant="text" onClick={() => navigate('/department/access')}>
            Don't have an account? Register here
          </Button>
          <Button variant="text" onClick={() => navigate('/')}>Back to home</Button>
        </Stack>
      </Paper>
    </Container>
  );
};

export default DepartmentLogin;
