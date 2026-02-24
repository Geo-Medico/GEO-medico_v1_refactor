import React, { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Stack,
  Button,
  TextField,
  MenuItem,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Box,
} from '@mui/material';
import api from '../utils/api';
import deptApi from '../utils/deptApi';
import { useAuth } from '../context/AuthContext';

const HospitalAdmin = () => {
  const { user } = useAuth();
  const [hospitalProviderId, setHospitalProviderId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [linked, setLinked] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [newDept, setNewDept] = useState({ name: '', description: '', phone: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [deptUserStatus, setDeptUserStatus] = useState({ type: '', message: '' });
  const [deptUserForm, setDeptUserForm] = useState({ departmentId: '', email: '', password: '', name: '' });

  const hospitalEmail = useMemo(() => (user?.email || '').toLowerCase(), [user?.email]);

  useEffect(() => {
    loadCatalog();
    loadHospitalProvider();
  }, [hospitalEmail]);

  useEffect(() => {
    if (hospitalProviderId) {
      loadLinked();
    }
  }, [hospitalProviderId]);

  const loadCatalog = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (err) {
      console.error('Failed to load department catalog', err);
    }
  };

  const loadHospitalProvider = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      const list = res.data?.providers || [];
      const match = list.find((p) => p.email && p.email.toLowerCase() === hospitalEmail);
      if (match) {
        setHospitalProviderId(match.id);
      } else {
        setStatus({ type: 'error', message: 'No hospital provider record found for this account.' });
      }
    } catch (err) {
      console.error('Failed to load hospital provider', err);
      setStatus({ type: 'error', message: 'Unable to load hospital provider.' });
    }
  };

  const loadLinked = async () => {
    try {
      const res = await api.get('/hospital-admin/departments', { params: { hospitalProviderId } });
      setLinked(res.data || []);
    } catch (err) {
      console.error('Failed to load hospital departments', err);
      setStatus({ type: 'error', message: 'Unable to load linked departments.' });
    }
  };

  const linkExisting = async () => {
    if (!selectedDeptId || !hospitalProviderId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.post('/hospital-admin/departments', {
        hospitalProviderId,
        departmentId: Number(selectedDeptId),
      });
      setLinked(res.data || []);
      setSelectedDeptId('');
      setStatus({ type: 'success', message: 'Department linked.' });
    } catch (err) {
      console.error('Failed to link department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Link failed' });
    }
  };

  const createAndLink = async () => {
    if (!newDept.name || !hospitalProviderId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.post('/hospital-admin/departments', {
        hospitalProviderId,
        name: newDept.name,
        description: newDept.description,
        phone: newDept.phone,
      });
      setLinked(res.data || []);
      setNewDept({ name: '', description: '', phone: '' });
      setStatus({ type: 'success', message: 'Department created and linked.' });
    } catch (err) {
      console.error('Failed to create/link department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Create/link failed' });
    }
  };

  const unlink = async (departmentId) => {
    if (!hospitalProviderId || !departmentId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.delete(`/hospital-admin/departments/${departmentId}`, {
        params: { hospitalProviderId },
      });
      setLinked(res.data || []);
      setStatus({ type: 'success', message: 'Department removed.' });
    } catch (err) {
      console.error('Failed to unlink department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Remove failed' });
    }
  };

  const createDeptUser = async () => {
    if (!deptUserForm.departmentId || !deptUserForm.email || !deptUserForm.password) return;
    setDeptUserStatus({ type: '', message: '' });
    try {
      await deptApi.post('/department-auth/register', {
        departmentId: deptUserForm.departmentId,
        email: deptUserForm.email,
        password: deptUserForm.password,
        name: deptUserForm.name,
      });
      setDeptUserForm({ ...deptUserForm, email: '', password: '', name: '' });
      setDeptUserStatus({ type: 'success', message: 'Department user created.' });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to create department user';
      setDeptUserStatus({ type: 'error', message });
    }
  };

  const linkedIds = useMemo(() => new Set((linked || []).map((d) => d.id)), [linked]);

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Hospital Admin
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage service lines/departments for your hospital.
          </Typography>
        </Box>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>
        )}

        {!hospitalProviderId && (
          <Alert severity="warning">
            We could not match this account to a hospital provider record. Create one via Admin &gt; Users if needed.
          </Alert>
        )}

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Linked Departments
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(linked || []).map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button component={RouterLink} to={`/hospital/departments/${d.id}`} size="small">
                        {d.name}
                      </Button>
                      <Button
                        component={RouterLink}
                        to={`/department/${d.id}/login`}
                        size="small"
                        variant="outlined"
                      >
                        Dept Portal
                      </Button>
                    </Stack>
                  </TableCell>
                  <TableCell>{d.description || '—'}</TableCell>
                  <TableCell>{d.phone || '—'}</TableCell>
                  <TableCell align="right">
                    <Button size="small" color="error" onClick={() => unlink(d.id)}>
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!linked || linked.length === 0) && (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    <Typography variant="body2" color="text.secondary">
                      No departments linked yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Link Existing Department
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
            <TextField
              select
              label="Department"
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              helperText="Choose a department to link"
              fullWidth
            >
              {departments
                .filter((d) => !linkedIds.has(d.id))
                .map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
            </TextField>
            <Button variant="contained" onClick={linkExisting} disabled={!selectedDeptId || !hospitalProviderId}>
              Link
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Create and Link Department
          </Typography>
          <Stack spacing={2}>
            <TextField
              required
              label="Name"
              value={newDept.name}
              onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
            />
            <TextField
              label="Description"
              value={newDept.description}
              onChange={(e) => setNewDept({ ...newDept, description: e.target.value })}
            />
            <TextField
              label="Phone"
              value={newDept.phone}
              onChange={(e) => setNewDept({ ...newDept, phone: e.target.value })}
            />
            <Button variant="contained" onClick={createAndLink} disabled={!newDept.name || !hospitalProviderId}>
              Create & Link
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Create Department Credentials
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Issue a department portal user for one of your linked departments.
          </Typography>
          {deptUserStatus.message && (
            <Alert severity={deptUserStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
              {deptUserStatus.message}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              select
              required
              label="Department"
              value={deptUserForm.departmentId}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, departmentId: e.target.value })}
              helperText="Select a linked department"
            >
              {linked.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Name (optional)"
              value={deptUserForm.name}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, name: e.target.value })}
            />
            <TextField
              required
              label="Email"
              type="email"
              value={deptUserForm.email}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, email: e.target.value })}
            />
            <TextField
              required
              label="Password"
              type="password"
              value={deptUserForm.password}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, password: e.target.value })}
            />
            <Button
              variant="contained"
              onClick={createDeptUser}
              disabled={!deptUserForm.departmentId || !deptUserForm.email || !deptUserForm.password}
            >
              Create Portal User
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
};

export default HospitalAdmin;
