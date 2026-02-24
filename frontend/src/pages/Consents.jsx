import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
} from '@mui/material';
import { formatDistanceToNow, parseISO, isAfter } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const Consents = () => {
  const { user } = useAuth();
  const [consents, setConsents] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      const res = await api.get('/consents', { params: { patientId: user.id } });
      setConsents(res.data?.consents || []);
    } catch (err) {
      setStatus({ type: 'error', message: 'Could not load consents.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const approve = async (id, scope = {}) => {
    try {
      await api.post(`/consents/${id}/approve`, {
        durationMinutes: scope.durationMinutes,
        visitsCount: scope.visitsCount,
      });
      setStatus({ type: 'success', message: 'Consent approved.' });
      load();
    } catch (err) {
      setStatus({ type: 'error', message: 'Approval failed.' });
    }
  };

  const reject = async (id) => {
    try {
      await api.post(`/consents/${id}/reject`, { reason: 'Rejected by patient' });
      setStatus({ type: 'success', message: 'Consent rejected.' });
      load();
    } catch (err) {
      setStatus({ type: 'error', message: 'Rejection failed.' });
    }
  };

  const renderScope = (c) => {
    const scope = c.data_scope || {};
    const duration = scope.durationMinutes || scope.duration || null;
    const visits = scope.visitsCount || scope.visits || null;
    const parts = [];
    if (duration) parts.push(`${duration} min access`);
    if (visits) parts.push(`Last ${visits} visits`);
    return parts.join(' • ') || 'Scope: general';
  };

  const renderExpiry = (c) => {
    if (!c.expires_at) return 'No expiry';
    const expDate = parseISO(c.expires_at);
    return isAfter(expDate, new Date()) ? `Expires in ${formatDistanceToNow(expDate)}` : 'Expired';
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Consents
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Approve or reject access requests to your records.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={load} disabled={loading}>
            Refresh
          </Button>
        </Stack>
      </Box>

      {status.message && (
        <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
          {status.message}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Provider</TableCell>
              <TableCell>Purpose</TableCell>
              <TableCell>Scope</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Requested</TableCell>
              <TableCell>Expires</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {consents.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography variant="body2" color="text.secondary">
                    No consent requests.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {consents.map((c) => {
              const isPending = c.status === 'pending';
              const isActive = c.status === 'active';
              return (
                <TableRow key={c.id} hover>
                  <TableCell>{c.provider_id || '—'}</TableCell>
                  <TableCell>{c.purpose || '—'}</TableCell>
                  <TableCell>{renderScope(c)}</TableCell>
                  <TableCell>
                    <Chip label={c.status} color={isActive ? 'success' : isPending ? 'warning' : 'default'} size="small" />
                  </TableCell>
                  <TableCell>
                    {c.created_at ? `${formatDistanceToNow(parseISO(c.created_at))} ago` : '—'}
                  </TableCell>
                  <TableCell>{renderExpiry(c)}</TableCell>
                  <TableCell align="right">
                    {isPending ? (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button size="small" variant="contained" onClick={() => approve(c.id, c.data_scope)}>
                          Approve
                        </Button>
                        <Button size="small" variant="outlined" color="error" onClick={() => reject(c.id)}>
                          Reject
                        </Button>
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        —
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
};

export default Consents;
