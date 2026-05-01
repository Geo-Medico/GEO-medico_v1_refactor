import React, { useState, useEffect, useMemo } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Stack,
  CircularProgress,
  Avatar,
  Chip,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Grid,
  Divider,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PersonIcon from '@mui/icons-material/Person';
import { format, parseISO } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const DoctorPatients = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]); // deduplicated patient list
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user?.email) return;

    const init = async () => {
      try {
        // Find this doctor's provider record
        const provRes = await api.get('/providers');
        const provList = provRes.data?.providers || [];
        const matched =
          provList.find(
            (p) =>
              p.type === 'doctor' &&
              p.email &&
              p.email.toLowerCase() === user.email.toLowerCase()
          ) || null;

        const providerId = matched?.id;
        if (!providerId) {
          setLoading(false);
          return;
        }

        // Fetch all appointments for this doctor (auto-cancel no-shows runs server-side on this call)
        const apptRes = await api.get('/appointments', { params: { providerId } });
        const appts = apptRes.data?.appointments || [];

        // Only include appointments that are served/completed, or actively scheduled/pending in the future
        const now = new Date();
        const activeStatuses = new Set(['served', 'completed', 'scheduled', 'pending', 'proposed']);
        const activeAppts = appts.filter((a) => {
          if (!activeStatuses.has(a.status)) return false;
          // For pending/scheduled/proposed, only count if appointment date is in the future
          if (['pending', 'scheduled', 'proposed'].includes(a.status)) {
            return a.appointment_date && new Date(a.appointment_date) >= now;
          }
          return true; // served/completed always count
        });

        // Deduplicate by patient_id
        const patientMap = {};
        activeAppts.forEach((a) => {
          const pid = a.patient_id;
          if (!pid) return;
          if (!patientMap[pid]) {
            patientMap[pid] = {
              id: pid,
              name:
                a.patient_display_name ||
                [a.patient_first_name, a.patient_last_name].filter(Boolean).join(' ') ||
                a.patient_name ||
                a.patient_email ||
                `Patient #${pid}`,
              firstName: a.patient_first_name || '',
              lastName: a.patient_last_name || '',
              email: a.patient_email || '',
              avatar: a.patient_avatar_url || null,
              appointments: [],
            };
          }
          patientMap[pid].appointments.push(a);
        });

        // Sort each patient's appointments latest first, then sort patients by latest appt
        const patientList = Object.values(patientMap);
        patientList.forEach((p) => {
          p.appointments.sort(
            (a, b) =>
              new Date(b.appointment_date || b.created_at) -
              new Date(a.appointment_date || a.created_at)
          );
          // lastVisit = most recent served/completed; nextAppt = nearest future scheduled
          const served = p.appointments.filter((a) => ['served', 'completed'].includes(a.status));
          const upcoming = p.appointments.filter((a) =>
            ['scheduled', 'pending', 'proposed'].includes(a.status) &&
            a.appointment_date && new Date(a.appointment_date) >= now
          ).sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));
          p.lastVisit = served[0]?.appointment_date || served[0]?.created_at || null;
          p.nextAppointment = upcoming[0]?.appointment_date || null;
          p.totalVisits = served.length;
          p.upcomingCount = upcoming.length;
        });
        patientList.sort(
          (a, b) => new Date(b.lastVisit || b.nextAppointment || 0) - new Date(a.lastVisit || a.nextAppointment || 0)
        );

        setPatients(patientList);
      } catch (err) {
        console.error('DoctorPatients load error', err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [user?.email]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => {
      const fullName = p.name.toLowerCase();
      const email = (p.email || '').toLowerCase();
      const id = String(p.id || '');
      return fullName.includes(q) || email.includes(q) || id.includes(q);
    });
  }, [patients, searchQuery]);

  const avatarInitials = (p) =>
    `${(p.firstName || p.name || '')[0] || ''}${(p.lastName || '')[0] || ''}`.toUpperCase() || '?';

  const dateLabel = (d) => {
    if (!d) return '—';
    try {
      return format(parseISO(d), 'dd MMM yyyy');
    } catch {
      return d;
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <PeopleIcon color="primary" />
        <Typography variant="h5" fontWeight={700}>
          My Patients
        </Typography>
        {!loading && (
          <Chip
            label={`${patients.length} patient${patients.length !== 1 ? 's' : ''}`}
            size="small"
            color="primary"
            variant="outlined"
          />
        )}
      </Box>

      {/* Search bar */}
      <Paper sx={{ p: 1.5, mb: 3, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by patient name, ID or email…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: searchQuery ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearchQuery('')}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
          sx={{ '& fieldset': { border: 'none' } }}
        />
      </Paper>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : filteredPatients.length === 0 ? (
        <Paper sx={{ p: 5, borderRadius: 3, textAlign: 'center' }}>
          <PersonIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 1.5 }} />
          <Typography variant="h6" color="text.secondary">
            {searchQuery ? 'No patients match your search' : 'No patients yet'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {searchQuery
              ? ''
              : 'Patients will appear here once you have appointments booked.'}
          </Typography>
          {searchQuery && (
            <Button sx={{ mt: 1.5 }} onClick={() => setSearchQuery('')}>
              Clear search
            </Button>
          )}
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {filteredPatients.map((p) => (
            <Grid item xs={12} sm={6} key={p.id}>
              <Paper
                sx={{
                  p: 2.5,
                  borderRadius: 3,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 2,
                  transition: 'all 0.18s',
                  '&:hover': {
                    boxShadow: '0 6px 20px rgba(25,118,210,0.13)',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <Avatar
                  src={p.avatar || undefined}
                  sx={{ bgcolor: '#e3f2fd', color: '#1976d2', fontWeight: 700, width: 48, height: 48, mt: 0.5 }}
                >
                  {!p.avatar && avatarInitials(p)}
                </Avatar>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle1" fontWeight={700} noWrap>
                    {p.name}
                  </Typography>
                  {p.email && (
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {p.email}
                    </Typography>
                  )}

                  <Divider sx={{ my: 1 }} />

                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 0.75 }}>
                    {p.totalVisits > 0 && (
                      <Chip
                        label={`${p.totalVisits} visit${p.totalVisits !== 1 ? 's' : ''}`}
                        size="small"
                        variant="outlined"
                        color="success"
                      />
                    )}
                    {p.upcomingCount > 0 && (
                      <Chip
                        label={`${p.upcomingCount} upcoming`}
                        size="small"
                        variant="outlined"
                        color="primary"
                      />
                    )}
                  </Stack>

                  {p.lastVisit && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                      <CalendarTodayIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Last visit: {dateLabel(p.lastVisit)}
                      </Typography>
                    </Box>
                  )}
                  {p.nextAppointment && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                      <CalendarTodayIcon sx={{ fontSize: 12, color: '#1976d2' }} />
                      <Typography variant="caption" sx={{ color: '#1976d2', fontWeight: 600 }}>
                        Next: {dateLabel(p.nextAppointment)}
                      </Typography>
                    </Box>
                  )}

                  {/* Quick action buttons */}
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => navigate(`/appointments?patientId=${p.id}`)}
                      sx={{ fontSize: '0.72rem', textTransform: 'none', borderRadius: 2 }}
                    >
                      Appointments
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="secondary"
                      onClick={() => navigate(`/doctor/${user?.id}/doctor-prescriptions`)}
                      sx={{ fontSize: '0.72rem', textTransform: 'none', borderRadius: 2 }}
                    >
                      Prescriptions
                    </Button>
                  </Stack>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default DoctorPatients;
