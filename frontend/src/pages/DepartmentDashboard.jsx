import React, { useEffect, useState } from 'react';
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
} from '@mui/material';
import deptApi from '../utils/deptApi';
import SymptomBookingBot from '../components/SymptomBookingBot';

const DepartmentDashboard = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ beds: 0, appointments: 0, doctors: 0 });
  const [status, setStatus] = useState({ type: '', message: '' });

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
    loadStats(token);
  }, [departmentId, navigate]);

  const loadStats = async (token) => {
    try {
      const res = await deptApi.get(`/department-dashboard/${departmentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats({
        beds: res.data?.beds ?? 0,
        appointments: res.data?.appointments ?? 0,
        doctors: res.data?.doctors ?? 0,
      });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to load department dashboard';
      setStatus({ type: 'error', message });
    }
  };

  const cards = [
    { label: 'Beds', value: stats.beds },
    { label: 'Appointments', value: stats.appointments },
    { label: 'Doctors', value: stats.doctors },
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
          {cards.map((c) => (
            <Grid item xs={12} sm={4} key={c.label}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    {c.label}
                  </Typography>
                  <Typography variant="h5">{c.value}</Typography>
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
            Appointment counts are 0 until appointments are tracked by department. Beds are 0 until a beds data source is added.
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
