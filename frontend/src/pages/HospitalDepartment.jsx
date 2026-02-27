import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Stack,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Box,
  Divider,
  Chip,
} from '@mui/material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const HospitalDepartment = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [department, setDepartment] = useState(null);
  const [hospitalProviderId, setHospitalProviderId] = useState(null);
  const [linked, setLinked] = useState([]);
  const [providers, setProviders] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });

  const hospitalEmail = useMemo(() => (user?.email || '').toLowerCase(), [user?.email]);

  useEffect(() => {
    if (!departmentId || !hospitalEmail) return; // wait for user email and department id
    loadDepartment();
    ensureHospitalProvider();
  }, [departmentId, hospitalEmail]);

  useEffect(() => {
    if (hospitalProviderId) {
      loadLinked();
      loadProviders();
    }
  }, [hospitalProviderId, departmentId]);

  const loadDepartment = async () => {
    try {
      const res = await api.get('/departments');
      const match = (res.data?.departments || []).find((d) => String(d.id) === String(departmentId));
      if (match) setDepartment(match);
      else setStatus({ type: 'error', message: 'Department not found in catalog.' });
    } catch (err) {
      console.error('Failed to load department catalog', err);
      setStatus({ type: 'error', message: 'Unable to load department.' });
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
      const linkedIds = new Set((res.data || []).map((d) => String(d.id)));
      if (!linkedIds.has(String(departmentId))) {
        setStatus({ type: 'error', message: 'This department is not linked to your hospital.' });
      }
    } catch (err) {
      console.error('Failed to load hospital departments', err);
      setStatus({ type: 'error', message: 'Unable to load linked departments.' });
    }
  };

  const loadProviders = async () => {
    if (!hospitalProviderId) return;
    try {
      const res = await api.get('/providers', {
        params: { hospitalId: hospitalProviderId, departmentId },
      });
      setProviders(res.data?.providers || res.data || []);
    } catch (err) {
      console.error('Failed to load providers for department', err);
      setStatus({ type: 'error', message: 'Unable to load providers for this department.' });
    }
  };

  const linkedDepartmentsText = () => {
    if (!linked || !linked.length) return 'No linked departments';
    return linked.map((d) => d.name).join(', ');
  };

  const renderProviders = () => {
    const filtered = (providers || []).filter(
      (p) => String(p.department_id || p.departmentId || '') === String(departmentId)
    );

    if (!filtered || filtered.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center">
            <Typography variant="body2" color="text.secondary">
              No providers mapped to this department yet.
            </Typography>
          </TableCell>
        </TableRow>
      );
    }
    return filtered.map((p) => (
      <TableRow key={p.id} hover>
        <TableCell>{p.name}</TableCell>
        <TableCell>{p.type}</TableCell>
        <TableCell>{p.email || '—'}</TableCell>
        <TableCell>{p.phone || '—'}</TableCell>
      </TableRow>
    ));
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            {department?.name || 'Department'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {department?.description || 'No description provided.'}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Chip label={`ID: ${departmentId}`} size="small" />
            {department?.phone && <Chip label={`Phone: ${department.phone}`} size="small" />}
          </Stack>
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
            Providers in this Department
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>{renderProviders()}</TableBody>
          </Table>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notes
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This is a department-specific view for your hospital. Manage assignments from the Hospital Admin page; any providers
            linked with department ID {departmentId} will appear here.
          </Typography>
        </Paper>
      </Stack>
    </Container>
  );
};

export default HospitalDepartment;
