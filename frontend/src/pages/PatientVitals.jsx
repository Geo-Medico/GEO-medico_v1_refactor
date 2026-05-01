import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Stack,
  CircularProgress,
  Avatar,
  Chip,
} from '@mui/material';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import AirIcon from '@mui/icons-material/Air';
import ScaleIcon from '@mui/icons-material/Scale';
import PersonIcon from '@mui/icons-material/Person';
import { format, parseISO } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const METRIC_CARDS = (v) => [
  { label: 'Blood Pressure', value: v.bp  ? `${v.bp} mmHg`  : '—', color: '#e91e63', bg: '#fce4ec', icon: <MonitorHeartIcon /> },
  { label: 'Heart Rate',     value: v.hr  ? `${v.hr} bpm`   : '—', color: '#e91e63', bg: '#fce4ec', icon: <MonitorHeartIcon /> },
  { label: 'SpO2',           value: v.spo2 ? `${v.spo2}%`   : '—', color: '#00897b', bg: '#e0f2f1', icon: <AirIcon />          },
  { label: 'Temperature',    value: v.temp ? `${v.temp}°C`  : '—', color: '#ff5722', bg: '#fbe9e7', icon: <ThermostatIcon />   },
  { label: 'Weight',         value: v.weight ? `${v.weight} kg` : '—', color: '#7b1fa2', bg: '#f3e5f5', icon: <ScaleIcon />    },
  { label: 'Height',         value: v.height ? `${v.height} cm` : '—', color: '#1565c0', bg: '#e3f2fd', icon: <ScaleIcon />    },
];

const PatientVitals = () => {
  const { user } = useAuth();
  const [vitals, setVitals] = useState([]);
  const [providers, setProviders] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const [vRes, pRes] = await Promise.allSettled([
          api.get('/vitals', { params: { patientId: user.id } }),
          api.get('/providers'),
        ]);
        if (vRes.status === 'fulfilled') {
          setVitals(vRes.value.data?.records || []);
        }
        if (pRes.status === 'fulfilled') {
          const map = {};
          (pRes.value.data?.providers || []).forEach((p) => {
            map[p.id] = {
              name: p.name || p.full_name || p.email || `Doctor ${p.id}`,
              specialization: p.specialization || p.speciality || '',
              avatar: p.avatar || null,
            };
          });
          setProviders(map);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.id]);

  const latest = vitals[0] || null;

  const doctorLabel = (v) => {
    const id = v.provider_id || v.doctor_id;
    if (!id) return 'Self / Portal';
    const doc = providers[id];
    return doc ? `Dr. ${doc.name}${doc.specialization ? ` — ${doc.specialization}` : ''}` : `Doctor #${id}`;
  };

  const dateLabel = (v) => {
    const d = v.visit_date || v.created_at;
    if (!d) return '—';
    try { return format(parseISO(d), 'dd MMM yyyy'); } catch { return d; }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <MonitorHeartIcon color="error" />
        <Typography variant="h5" fontWeight={700}>My Vitals</Typography>
        {!loading && (
          <Chip label={`${vitals.length} record${vitals.length !== 1 ? 's' : ''}`} size="small" variant="outlined" />
        )}
      </Box>

      {/* Latest reading summary cards */}
      {latest && (
        <Paper sx={{ p: 2.5, borderRadius: 3, mb: 3 }}>
          <Typography variant="subtitle2" fontWeight={700} color="text.secondary" sx={{ mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.72rem' }}>
            Latest Reading — {dateLabel(latest)}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            {METRIC_CARDS(latest).map((m) => (
              <Box key={m.label} sx={{ p: 1.5, borderRadius: 2.5, bgcolor: m.bg, minWidth: 110, flex: '1 1 110px' }}>
                <Box sx={{ color: m.color, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                  {m.icon}
                  <Typography variant="caption" fontWeight={600} color="text.secondary">{m.label}</Typography>
                </Box>
                <Typography variant="h6" fontWeight={700} sx={{ color: m.color }}>{m.value}</Typography>
              </Box>
            ))}
          </Box>
        </Paper>
      )}

      {/* Full history table */}
      <Paper sx={{ borderRadius: 3 }}>
        <Box sx={{ px: 2.5, pt: 2.5, pb: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>Vitals History</Typography>
        </Box>
        {loading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>
        ) : vitals.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <MonitorHeartIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
            <Typography color="text.secondary">No vitals recorded yet.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f5f7fb' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>BP (mmHg)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>HR (bpm)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>SpO2 (%)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Temp (°C)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Weight (kg)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Height (cm)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Recorded By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {vitals.map((v) => (
                  <TableRow key={v.id} hover>
                    <TableCell>{dateLabel(v)}</TableCell>
                    <TableCell>
                      {v.bp
                        ? <Chip label={v.bp} size="small" sx={{ bgcolor: '#fce4ec', color: '#e91e63', fontWeight: 700 }} />
                        : <Typography variant="body2" color="text.secondary">—</Typography>}
                    </TableCell>
                    <TableCell>
                      {v.hr
                        ? <Chip label={v.hr} size="small" sx={{ bgcolor: '#fce4ec', color: '#e91e63', fontWeight: 700 }} />
                        : <Typography variant="body2" color="text.secondary">—</Typography>}
                    </TableCell>
                    <TableCell>
                      {v.spo2
                        ? <Chip label={`${v.spo2}%`} size="small" sx={{ bgcolor: '#e0f2f1', color: '#00897b', fontWeight: 700 }} />
                        : <Typography variant="body2" color="text.secondary">—</Typography>}
                    </TableCell>
                    <TableCell>
                      {v.temp
                        ? <Chip label={`${v.temp}°C`} size="small" sx={{ bgcolor: '#fbe9e7', color: '#ff5722', fontWeight: 700 }} />
                        : <Typography variant="body2" color="text.secondary">—</Typography>}
                    </TableCell>
                    <TableCell>{v.weight || <Typography variant="body2" color="text.secondary">—</Typography>}</TableCell>
                    <TableCell>{v.height || <Typography variant="body2" color="text.secondary">—</Typography>}</TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={0.75}>
                        <Avatar sx={{ width: 24, height: 24, bgcolor: 'primary.main', fontSize: '0.7rem' }}>
                          <PersonIcon sx={{ fontSize: 14 }} />
                        </Avatar>
                        <Typography variant="body2">{doctorLabel(v)}</Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
};

export default PatientVitals;
