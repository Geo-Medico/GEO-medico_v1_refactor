import React, { useEffect, useState } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import EventIcon from '@mui/icons-material/Event';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import DescriptionIcon from '@mui/icons-material/Description';
import PaymentIcon from '@mui/icons-material/Payment';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import SymptomBookingBot from '../components/SymptomBookingBot';
import { useTranslation } from 'react-i18next';

const Dashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [stats, setStats] = useState({ patients: 0, doctors: 0, providers: 0 });
  const [doctorStats, setDoctorStats] = useState({
    appointments: 0,
    providers: 0,
    records: 0,
    billing: 0,
    prescriptions: 0,
    appointmentBreakdown: { scheduled: 0, served: 0, cancelled: 0, completed: 0 },
  });
  const [patientStats, setPatientStats] = useState({
    appointments: 0,
    records: 0,
    billing: 0,
  });
  const [hospitalStats, setHospitalStats] = useState({ appointments: 0, departments: 0, providerId: null });
  const [doctorProviderId, setDoctorProviderId] = useState(null);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadStats();
    } else if (user?.role === 'doctor') {
      loadDoctorStats();
      const interval = setInterval(loadDoctorStats, 15000);
      return () => clearInterval(interval);
    } else if (user?.role === 'hospital') {
      loadHospitalStats();
    } else if (user?.role === 'patient') {
      loadPatientStats();
    }
  }, [user?.role]);

  const loadStats = async () => {
    try {
      const userApiBase = import.meta.env.VITE_USER_API_URL || 'http://localhost:3001/api';
      const [patientsRes, doctorsRes, providersRes] = await Promise.all([
        api.get('/users', { params: { role: 'patient' }, baseURL: userApiBase }),
        api.get('/users', { params: { role: 'doctor' }, baseURL: userApiBase }),
        api.get('/providers', { params: { type: 'doctor' } }),
      ]);

      setStats({
        patients: patientsRes.data?.count || 0,
        doctors: doctorsRes.data?.count || 0,
        providers: providersRes.data?.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats', error);
    }
  };

  const loadDoctorStats = async () => {
    try {
      // Find this doctor's provider record
      const providersRes = await api.get('/providers');
      const list = providersRes.data?.providers || [];
      const matchByEmail = list.find(
        (p) => p.type === 'doctor' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      );
      // Fallback: if no email match, grab the first doctor provider so counts still show
      const fallbackDoctor = list.find((p) => p.type === 'doctor');
      const providerId = matchByEmail ? matchByEmail.id : fallbackDoctor ? fallbackDoctor.id : null;
      setDoctorProviderId(providerId);

      // Appointments count
      let appointmentCount = 0;
      let breakdown = { scheduled: 0, served: 0, cancelled: 0, completed: 0 };
      if (providerId) {
        const apptRes = await api.get('/appointments', { params: { providerId } });
        appointmentCount = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
        const list = apptRes.data?.appointments || [];
        breakdown = list.reduce(
          (acc, appt) => {
            const key = (appt.status || '').toLowerCase();
            if (key === 'served') acc.served += 1;
            else if (key === 'cancelled') acc.cancelled += 1;
            else if (key === 'completed') acc.completed += 1;
            else acc.scheduled += 1;
            return acc;
          },
          { scheduled: 0, served: 0, cancelled: 0, completed: 0 }
        );
      }

      // Medical records count
      let recordCount = 0;
      if (providerId) {
        try {
          const recordsRes = await api.get('/medical-records', { params: { providerId } });
          recordCount = recordsRes.data?.count ?? (recordsRes.data?.records?.length || 0);
        } catch (err) {
          console.warn('Medical records fetch failed', err?.response?.status);
        }
      }

        // Prescription count (from prescriptions table)
        let prescriptionCount = 0;
        if (providerId) {
          try {
            const rxRes = await api.get('/prescriptions', { params: { providerId } });
            prescriptionCount = rxRes.data?.count ?? (rxRes.data?.records?.length || 0);
          } catch (err) {
            console.warn('Prescription fetch failed', err?.response?.status);
          }
        }

      // Billing count (transactions for this doctor user)
      let billingCount = 0;
      try {
        const billingRes = await api.get('/billing/transactions', { params: { userId: user?.id } });
        billingCount = billingRes.data?.count ?? (billingRes.data?.transactions?.length || 0);
      } catch (err) {
        console.warn('Billing fetch failed', err?.response?.status);
      }

      setDoctorStats({
        appointments: appointmentCount,
        providers: providerId ? 1 : 0,
        records: recordCount,
        billing: billingCount,
        prescriptions: prescriptionCount,
        appointmentBreakdown: breakdown,
      });
    } catch (error) {
      console.error('Error loading doctor stats', error);
      setDoctorStats({
        appointments: 0,
        providers: 0,
        records: 0,
        billing: 0,
        prescriptions: 0,
        appointmentBreakdown: { scheduled: 0, served: 0, cancelled: 0, completed: 0 },
      });
    }
  };

  const loadPatientStats = async () => {
    try {
      // Appointments for this patient
      let appointmentCount = 0;
      try {
        const apptRes = await api.get('/appointments', { params: { patientId: user?.id } });
        appointmentCount = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
      } catch (err) {
        console.warn('Patient appointments fetch failed', err?.response?.status);
      }

      // Medical records for this patient
      let recordCount = 0;
      try {
        const recRes = await api.get('/medical-records', { params: { patientId: user?.id } });
        recordCount = recRes.data?.count ?? (recRes.data?.records?.length || 0);
      } catch (err) {
        console.warn('Patient records fetch failed', err?.response?.status);
      }

      // Billing transactions for this patient
      let billingCount = 0;
      try {
        const billRes = await api.get('/billing/transactions', { params: { userId: user?.id } });
        billingCount = billRes.data?.count ?? (billRes.data?.transactions?.length || 0);
      } catch (err) {
        console.warn('Patient billing fetch failed', err?.response?.status);
      }

      setPatientStats({ appointments: appointmentCount, records: recordCount, billing: billingCount });
    } catch (error) {
      console.error('Error loading patient stats', error);
      setPatientStats({ appointments: 0, records: 0, billing: 0 });
    }
  };

  const loadHospitalStats = async () => {
    try {
      let providerId = null;
      let departments = 0;
      let appointments = 0;

      const providersRes = await api.get('/providers');
      const list = providersRes.data?.providers || [];
      const match = list.find(
        (p) => p.type === 'hospital' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      );

      const normalizeServices = (value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value.filter(Boolean);
        if (typeof value === 'string') {
          // Try JSON first
          try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
          } catch (e) {
            // fall through to manual parsing
          }
          // Handle serialized brace-wrapped strings like {"{\"A\",\"B\"}","C"}
          const trimmed = value.trim().replace(/^\{/, '').replace(/\}$/, '');
          const parts = trimmed
            .split(',')
            .map((s) => s.replace(/^"|"$/g, '').replace(/^'|'$/g, '').replace(/\\"/g, '"').trim())
            .filter(Boolean);
          // If we got a single part that is itself an encoded JSON array, try once more
          if (parts.length === 1) {
            try {
              const nested = JSON.parse(parts[0]);
              if (Array.isArray(nested)) return nested.filter(Boolean);
            } catch (e) {
              // keep parts as-is
            }
          }
          return parts;
        }
        return [];
      };

      if (match) {
        providerId = match.id;
        try {
          const depRes = await api.get(`/providers/${providerId}/departments`);
          departments = depRes.data?.count ?? (depRes.data?.departments?.length || 0);
        } catch (err) {
          departments = normalizeServices(match.services).length;
        }
      }

      if (providerId) {
        try {
          const apptRes = await api.get('/appointments', { params: { providerId } });
          appointments = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
        } catch (err) {
          console.warn('Hospital appointments fetch failed', err?.response?.status);
        }
      }

      setHospitalStats({ appointments, departments, providerId });
    } catch (error) {
      console.error('Error loading hospital stats', error);
      setHospitalStats({ appointments: 0, departments: 0, providerId: null });
    }
  };

  const dashboardCards = [
    {
      title: t('dashboard.stat.appointments'),
      icon: <EventIcon sx={{ fontSize: 40 }} />,
      color: '#1976d2',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.appointments} total | Scheduled ${doctorStats.appointmentBreakdown.scheduled} · Served ${doctorStats.appointmentBreakdown.served} · Cancelled ${doctorStats.appointmentBreakdown.cancelled}`
          : user?.role === 'hospital'
          ? `${hospitalStats.appointments} for this hospital`
          : user?.role === 'patient'
          ? `${patientStats.appointments} scheduled`
          : 'Manage your appointments',
    },
    {
      title: t('dashboard.stat.providers'),
      icon: <LocalHospitalIcon sx={{ fontSize: 40 }} />,
      color: '#388e3c',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.providers} linked`
          : user?.role === 'hospital'
          ? `${hospitalStats.departments} departments`
          : 'Find healthcare providers',
    },
    {
      title: t('dashboard.stat.records'),
      icon: <DescriptionIcon sx={{ fontSize: 40 }} />,
      color: '#f57c00',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.records} records`
          : user?.role === 'patient'
          ? `${patientStats.records} records`
          : 'View your medical records',
    },
    {
      title: t('dashboard.stat.billing'),
      icon: <PaymentIcon sx={{ fontSize: 40 }} />,
      color: '#d32f2f',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.billing} transactions`
          : user?.role === 'patient'
          ? `${patientStats.billing} transactions`
          : 'Manage billing & subscriptions',
    },
  ];

  if (user?.role === 'doctor') {
    dashboardCards.push({
      title: t('dashboard.stat.prescriptions'),
      icon: <LocalPharmacyIcon sx={{ fontSize: 40 }} />,
      color: '#7b1fa2',
      description: `${doctorStats.prescriptions} prescriptions`,
    });
  }

  const adminCards = [
    {
      title: t('dashboard.stat.patients'),
      value: stats.patients,
      color: '#1976d2',
    },
    {
      title: t('dashboard.stat.doctors'),
      value: stats.doctors,
      color: '#388e3c',
    },
    {
      title: t('dashboard.stat.providers'),
      value: stats.providers,
      color: '#f57c00',
    },
  ];

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          {t('dashboard.welcome', { name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() })}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Role: {user?.role}
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {dashboardCards.map((card, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                '&:hover': {
                  boxShadow: 6,
                  transform: 'translateY(-4px)',
                  transition: 'all 0.3s',
                },
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    mb: 2,
                    color: card.color,
                  }}
                >
                  {card.icon}
                </Box>
                <Typography variant="h6" align="center" gutterBottom>
                  {card.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" align="center">
                  {card.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {user?.role === 'admin' && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            Admin Overview
          </Typography>
          <Grid container spacing={3}>
            {adminCards.map((card, idx) => (
              <Grid item xs={12} sm={6} md={4} key={idx}>
                <Card>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">
                      {card.title}
                    </Typography>
                    <Typography variant="h4" sx={{ color: card.color, mt: 1 }}>
                      {card.value}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      <Box sx={{ mt: 4 }}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Recent Activity
          </Typography>
          <Typography variant="body2" color="text.secondary">
            No recent activity to display.
          </Typography>
        </Paper>
      </Box>

      {user?.role === 'patient' && <SymptomBookingBot />}
    </Container>
  );
};

export default Dashboard;
