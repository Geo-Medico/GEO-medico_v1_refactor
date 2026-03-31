import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Stack,
  Grid,
  Card,
  CardContent,
  Alert,
  Button,
  Chip,
} from '@mui/material';
import deptApi from '../utils/deptApi';
import SymptomBookingBot from '../components/SymptomBookingBot';

const DepartmentDashboard = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    beds: 0, bedsOccupied: 0, bedsAvailable: 0,
    appointments: 0, appointmentsActive: 0, appointmentsCompleted: 0, appointmentsDischarged: 0,
    doctors: 0,
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const tokenRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('deptToken');
    const storedDept = localStorage.getItem('deptDepartmentId');
    if (storedDept) {
      localStorage.setItem('deptDepartmentId', String(storedDept));
    }
    if (!token || storedDept !== String(departmentId)) {
      navigate(`/department/${departmentId}/login`);
      return;
    }
    tokenRef.current = token;
    loadStats(token);

    // Auto-refresh every 30s + on tab focus
    const interval = setInterval(() => loadStats(tokenRef.current), 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') loadStats(tokenRef.current); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [departmentId, navigate]);

  const loadStats = async (token) => {
    if (!token) return;
    try {
      const res = await deptApi.get(`/department-dashboard/${departmentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats({
        beds:                   res.data?.bedsTotal          ?? res.data?.beds ?? 0,
        bedsOccupied:           res.data?.bedsOccupied       ?? 0,
        bedsAvailable:          res.data?.bedsAvailable      ?? 0,
        appointments:           res.data?.appointments       ?? 0,
        appointmentsActive:     res.data?.appointmentsActive ?? 0,
        appointmentsCompleted:  res.data?.appointmentsCompleted ?? 0,
        appointmentsDischarged: res.data?.appointmentsDischarged ?? 0,
        doctors:                res.data?.doctors ?? 0,
      });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to load department dashboard';
      setStatus({ type: 'error', message });
    }
  };

  const statCards = [
    {
      label: 'Beds',
      value: stats.beds,
      chips: [
        { label: `${stats.bedsOccupied} Occupied`, color: 'error' },
        { label: `${stats.bedsAvailable} Available`, color: 'success' },
      ],
    },
    {
      label: "Today's Appointments",
      value: stats.appointments,
      chips: [
        { label: `${stats.appointmentsActive} Active`, color: 'primary' },
        { label: `${stats.appointmentsCompleted} Done`, color: 'success' },
        { label: `${stats.appointmentsDischarged} Discharged`, color: 'default' },
      ],
    },
    { label: 'Doctors', value: stats.doctors, chips: [] },
  ];

  return (
    <Container maxWidth="md">
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h4">Department Dashboard</Typography>
          <Button variant="text" onClick={() => navigate(`/hospital/departments/${departmentId}`)}>
            Back to hospital view
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          Department ID: {departmentId}
        </Typography>

        <Paper sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} useFlexGap flexWrap="wrap">
            <Button variant="contained" onClick={() => navigate(`/hospital/departments/${departmentId}`)}>
              Doctors / Providers
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/department/${departmentId}/appointments`)}>
              Appointments
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/records?departmentId=${departmentId}`)}>
              Records
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/billing?departmentId=${departmentId}`)}>
              Billing
            </Button>
            <Button variant="text" onClick={() => navigate('/hospital/admin')}>
              Back to Hospital Admin
            </Button>
          </Stack>
        </Paper>

        {status.message && <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>}

        <Grid container spacing={2}>
          {statCards.map((c) => (
            <Grid item xs={12} sm={4} key={c.label}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    {c.label}
                  </Typography>
                  <Typography variant="h4" sx={{ my: 0.5 }}>{c.value}</Typography>
                  {c.chips && c.chips.length > 0 && (
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                      {c.chips.map((chip) => (
                        <Chip key={chip.label} label={chip.label} size="small" color={chip.color} variant="outlined" />
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notes
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Stats refresh automatically every 30 seconds and when you switch back to this tab.
          </Typography>
        </Paper>
      </Stack>
      <SymptomBookingBot
        departmentId={departmentId}
        departmentName={localStorage.getItem('deptDepartmentName') || ''}
      />
    </Container>
  );
};

export default DepartmentDashboard;
