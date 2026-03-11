import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { format } from 'date-fns';
import deptApi from '../utils/deptApi';

const STATUS_COLORS = {
  scheduled: 'primary',
  served: 'success',
  cancelled: 'error',
  pending: 'warning',
};

const DepartmentAppointments = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [providers, setProviders] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterProvider, setFilterProvider] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState({
    patientId: '',
    providerId: '',
    appointmentDate: '',
    type: 'consultation',
    reason: '',
  });
  const [bookStatus, setBookStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const token = localStorage.getItem('deptToken');
  const storedDept = localStorage.getItem('deptDepartmentId');

  useEffect(() => {
    if (!token || storedDept !== String(departmentId)) {
      navigate(`/department/${departmentId}/login`);
      return;
    }
    fetchProviders();
    fetchAppointments();
  }, [departmentId]);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchProviders = async () => {
    try {
      // Fetch doctors/providers belonging to this department
      const res = await deptApi.get('/providers', {
        params: { departmentId, type: 'doctor' },
        headers: authHeaders,
      });
      setProviders(res.data?.providers || []);
    } catch (err) {
      console.error('Failed to load providers', err);
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      // Only show appointments explicitly booked through this department (hospital-path)
      // Direct doctor bookings (department_id = NULL) belong to the doctor's own portal
      const res = await deptApi.get('/appointments', {
        params: { departmentId },
        headers: authHeaders,
      });
      const list = res.data?.appointments || [];
      list.sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
      setAppointments(list);
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to load appointments' });
    } finally {
      setLoading(false);
    }
  };

  const providerMap = useMemo(() => {
    const m = {};
    providers.forEach((p) => { m[p.id] = p.name || p.email || `Provider ${p.id}`; });
    return m;
  }, [providers]);

  const filtered = useMemo(() => {
    let list = appointments;
    if (filterStatus) list = list.filter((a) => a.status === filterStatus);
    if (filterProvider) list = list.filter((a) => String(a.provider_id) === String(filterProvider));
    return list;
  }, [appointments, filterStatus, filterProvider]);

  const handleStatusChange = async (apptId, newStatus) => {
    try {
      await deptApi.put(`/appointments/${apptId}`, { status: newStatus }, { headers: authHeaders });
      setAppointments((prev) => prev.map((a) => (a.id === apptId ? { ...a, status: newStatus } : a)));
    } catch (err) {
      setStatus({ type: 'error', message: `Failed to update appointment ${apptId}` });
    }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!bookForm.patientId || !bookForm.providerId || !bookForm.appointmentDate) return;
    setSubmitting(true);
    setBookStatus({ type: '', message: '' });
    try {
      await deptApi.post(
        '/appointments',
        {
          patientId: parseInt(bookForm.patientId),
          providerId: parseInt(bookForm.providerId),
          appointmentDate: new Date(bookForm.appointmentDate).toISOString(),
          type: bookForm.type || 'consultation',
          reason: bookForm.reason,
        },
        { headers: authHeaders }
      );
      setBookStatus({ type: 'success', message: 'Appointment booked successfully.' });
      setBookForm({ patientId: '', providerId: '', appointmentDate: '', type: 'consultation', reason: '' });
      fetchAppointments();
      setTimeout(() => setBookOpen(false), 1200);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to book appointment';
      setBookStatus({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Box>
            <Typography variant="h5">Appointments</Typography>
            <Typography variant="body2" color="text.secondary">
              Department ID: {departmentId} &mdash; {localStorage.getItem('deptDepartmentName') || ''}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={() => setBookOpen(true)}>
              + Book Appointment
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/department/${departmentId}/dashboard`)}>
              Dashboard
            </Button>
          </Stack>
        </Stack>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'} onClose={() => setStatus({ type: '', message: '' })}>
            {status.message}
          </Alert>
        )}

        {/* Filters */}
        <Paper sx={{ p: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Status"
                fullWidth
                size="small"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="scheduled">Scheduled</MenuItem>
                <MenuItem value="served">Served</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Doctor"
                fullWidth
                size="small"
                value={filterProvider}
                onChange={(e) => setFilterProvider(e.target.value)}
              >
                <MenuItem value="">All Doctors</MenuItem>
                {providers.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button variant="outlined" fullWidth onClick={fetchAppointments}>
                Refresh
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Table */}
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Patient ID</TableCell>
                <TableCell>Doctor</TableCell>
                <TableCell>Date &amp; Time</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">Loading...</TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">No appointments found.</TableCell>
                </TableRow>
              ) : (
                filtered.map((appt) => (
                  <TableRow key={appt.id}>
                    <TableCell>{appt.id}</TableCell>
                    <TableCell>{appt.patient_id ?? appt.patientId ?? '—'}</TableCell>
                    <TableCell>
                      {providerMap[appt.provider_id] || appt.provider_id || '—'}
                    </TableCell>
                    <TableCell>
                      {appt.appointment_date
                        ? format(new Date(appt.appointment_date), 'dd MMM yyyy, HH:mm')
                        : '—'}
                    </TableCell>
                    <TableCell>{appt.type || '—'}</TableCell>
                    <TableCell sx={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {appt.reason || '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={appt.status || 'unknown'}
                        color={STATUS_COLORS[appt.status] || 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5}>
                        {appt.status === 'scheduled' && (
                          <>
                            <Button size="small" color="success" variant="outlined"
                              onClick={() => handleStatusChange(appt.id, 'served')}>
                              Served
                            </Button>
                            <Button size="small" color="error" variant="outlined"
                              onClick={() => handleStatusChange(appt.id, 'cancelled')}>
                              Cancel
                            </Button>
                          </>
                        )}
                        {appt.status === 'pending' && (
                          <Button size="small" color="primary" variant="outlined"
                            onClick={() => handleStatusChange(appt.id, 'scheduled')}>
                            Confirm
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Typography variant="caption" color="text.secondary">
          Showing {filtered.length} of {appointments.length} appointment(s)
        </Typography>

        {/* Book Appointment Dialog */}
        <Dialog open={bookOpen} onClose={() => setBookOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Book New Appointment</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }} component="form" id="book-form" onSubmit={handleBook}>
              {bookStatus.message && (
                <Alert severity={bookStatus.type === 'error' ? 'error' : 'success'}>{bookStatus.message}</Alert>
              )}
              <TextField
                label="Patient ID"
                type="number"
                required
                fullWidth
                value={bookForm.patientId}
                onChange={(e) => setBookForm((f) => ({ ...f, patientId: e.target.value }))}
                helperText="Enter the patient's user ID"
              />
              <TextField
                select
                label="Doctor / Provider"
                required
                fullWidth
                value={bookForm.providerId}
                onChange={(e) => setBookForm((f) => ({ ...f, providerId: e.target.value }))}
              >
                {providers.length === 0 && (
                  <MenuItem disabled value="">No doctors linked to this department yet</MenuItem>
                )}
                {providers.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Appointment Date &amp; Time"
                type="datetime-local"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={bookForm.appointmentDate}
                onChange={(e) => setBookForm((f) => ({ ...f, appointmentDate: e.target.value }))}
              />
              <TextField
                select
                label="Type"
                fullWidth
                value={bookForm.type}
                onChange={(e) => setBookForm((f) => ({ ...f, type: e.target.value }))}
              >
                {['consultation', 'follow-up', 'emergency', 'procedure', 'lab'].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Reason"
                fullWidth
                multiline
                rows={2}
                value={bookForm.reason}
                onChange={(e) => setBookForm((f) => ({ ...f, reason: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" form="book-form" variant="contained" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book'}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
};

export default DepartmentAppointments;
