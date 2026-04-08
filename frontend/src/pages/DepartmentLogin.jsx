import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Paper, Stack, TextField, Button, Typography, Alert } from '@mui/material';
import deptApi from '../utils/deptApi';

const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const DepartmentLogin = () => {
  const { departmentSlug } = useParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [resolvedDeptId, setResolvedDeptId] = useState(null);
  const [deptName, setDeptName] = useState('');

  useEffect(() => {
    deptApi.get('/departments')
      .then((res) => {
        const depts = res.data?.departments || [];
        // match by slug first, then fall back to numeric id in URL param
        const isNumeric = /^\d+$/.test(departmentSlug);
        const match = isNumeric
          ? depts.find((d) => String(d.id) === departmentSlug)
          : depts.find((d) => toSlug(d.name) === departmentSlug);
        if (match) {
          setResolvedDeptId(match.id);
          setDeptName(match.name);
        } else {
          setStatus({ type: 'error', message: 'Department not found. Please use the access page to select your department.' });
        }
      })
      .catch(() => {});
  }, [departmentSlug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedDeptId) {
      setStatus({ type: 'error', message: 'Department not found. Please use the access page.' });
      return;
    }
    setStatus({ type: '', message: '' });
    setSubmitting(true);
    try {
      const res = await deptApi.post('/department-auth/login', { departmentId: resolvedDeptId, departmentSlug, email, password });
      const { token, user: loginUser } = res.data;
      // Use the server-resolved departmentId (may differ from client-resolved id when
      // multiple depts share the same slug, e.g. "Cardiology" id=1 vs "cardiology" id=43)
      const serverDeptId = loginUser?.departmentId || resolvedDeptId;
      localStorage.setItem('deptToken', token);
      localStorage.setItem('deptDepartmentId', String(serverDeptId));
      localStorage.setItem('deptDepartmentSlug', departmentSlug);
      if (deptName) localStorage.setItem('deptDepartmentName', deptName);
      navigate(`/department/${departmentSlug}/dashboard`);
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
            {deptName || departmentSlug}
          </Typography>
          {status.message && <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>}
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
          <Button type="submit" variant="contained" disabled={submitting || !resolvedDeptId}>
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
