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
  const [staff, setStaff] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [newDept, setNewDept] = useState({ name: '', description: '', phone: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [deptUserStatus, setDeptUserStatus] = useState({ type: '', message: '' });
  const [deptUserForm, setDeptUserForm] = useState({ departmentId: '', email: '', password: '', name: '' });
  const [staffStatus, setStaffStatus] = useState({ type: '', message: '' });

  const hospitalEmail = useMemo(() => (user?.email || '').toLowerCase(), [user?.email]);

  useEffect(() => {
    if (!hospitalEmail) return; // wait for user to load
    loadCatalog();
    ensureHospitalProvider();
  }, [hospitalEmail]);

  useEffect(() => {
    if (hospitalProviderId) {
      loadLinked();
      loadStaff();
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

  const ensureHospitalProvider = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      const list = res.data?.providers || [];
      const match = list.find((p) => p.email && p.email.toLowerCase() === hospitalEmail);
      if (match) {
        setHospitalProviderId(match.id);
        return match.id;
      }

      // Auto-create a hospital provider record for this account if missing
      const nameFromUser = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();
      const payload = {
        name: nameFromUser || user?.email || 'Hospital Account',
        type: 'hospital',
        email: user?.email,
        phone: user?.phone || user?.phoneNumber || '',
      };
      const createRes = await api.post('/providers', payload);
      const createdId = createRes.data?.provider?.id || createRes.data?.id;
      if (createdId) {
        setHospitalProviderId(createdId);
        setStatus({ type: 'success', message: 'Hospital provider record auto-created for this account.' });
        return createdId;
      }
      setStatus({ type: 'error', message: 'Could not create hospital provider record.' });
      return null;
    } catch (err) {
      console.error('Failed to load/create hospital provider', err);
      const msg = err.response?.data?.error || 'Unable to load hospital provider.';
      setStatus({ type: 'error', message: msg });
      return null;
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

  const loadStaff = async () => {
    try {
      const res = await api.get('/providers', { params: { hospitalId: hospitalProviderId } });
      setStaff(res.data?.providers || res.data || []);
    } catch (err) {
      console.error('Failed to load staff providers', err);
      setStaffStatus({ type: 'error', message: 'Unable to load doctors/nurses for this hospital.' });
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

  const departmentOptions = useMemo(() => linked.map((d) => ({ id: d.id, name: d.name })), [linked]);

  const handleStaffDepartmentChange = async (providerId, departmentId) => {
    setStaffStatus({ type: '', message: '' });
    const nextDept = departmentId ? Number(departmentId) : null;
    try {
      const res = await api.put(`/providers/${providerId}`, {
        departmentId: nextDept,
        hospitalId: hospitalProviderId,
      });
      const updated = res.data?.provider || res.data;
      if (updated) {
        setStaff((prev) => prev.map((p) => (p.id === providerId ? updated : p)));
        setStaffStatus({ type: 'success', message: 'Department assignment updated.' });
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update department assignment.';
      setStaffStatus({ type: 'error', message: msg });
    }
  };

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
                        onClick={() => {
                          if (typeof window !== 'undefined') {
                            localStorage.setItem('deptDepartmentId', String(d.id));
                            localStorage.setItem('deptDepartmentName', d.name || 'Department');
                            localStorage.setItem('deptHospitalName', (user?.firstName || user?.first_name || user?.name || user?.email || 'Hospital'));
                          }
                        }}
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
            Assign Doctors/Nurses to Departments
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Select a department for each doctor or nurse belonging to this hospital.
          </Typography>
          {staffStatus.message && (
            <Alert severity={staffStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
              {staffStatus.message}
            </Alert>
          )}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Department</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {staff
                .filter((p) => p.type === 'doctor' || p.type === 'nurse')
                .map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell>{p.name || '—'}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{p.type}</TableCell>
                    <TableCell>{p.email || '—'}</TableCell>
                    <TableCell>{p.phone || '—'}</TableCell>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        value={p.department_id || p.departmentId || ''}
                        onChange={(e) => handleStaffDepartmentChange(p.id, e.target.value)}
                        SelectProps={{ displayEmpty: true }}
                        sx={{ minWidth: 160 }}
                      >
                        <MenuItem value="">Unassigned</MenuItem>
                        {departmentOptions.map((d) => (
                          <MenuItem key={d.id} value={d.id}>
                            {d.name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                  </TableRow>
                ))}
              {staff.filter((p) => p.type === 'doctor' || p.type === 'nurse').length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography variant="body2" color="text.secondary">
                      No doctors or nurses found for this hospital.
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
