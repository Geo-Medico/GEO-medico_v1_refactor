import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Stack,
  CircularProgress,
  Avatar,
  Chip,
  Divider,
} from '@mui/material';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { format, parseISO } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const Prescriptions = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [providers, setProviders] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const [pRes, provRes] = await Promise.allSettled([
          api.get('/prescriptions', { params: { patientId: user.id } }),
          api.get('/providers'),
        ]);
        if (pRes.status === 'fulfilled') {
          const list = pRes.value.data?.records || [];
          list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          setPrescriptions(list);
        }
        if (provRes.status === 'fulfilled') {
          const map = {};
          (provRes.value.data?.providers || []).forEach((p) => {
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

  const dateLabel = (rx) => {
    const d = rx.visit_date || rx.created_at;
    if (!d) return '—';
    try { return format(parseISO(d), 'dd MMM yyyy'); } catch { return d; }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <LocalPharmacyIcon color="primary" />
        <Typography variant="h5" fontWeight={700}>My Prescriptions</Typography>
        {!loading && (
          <Chip label={`${prescriptions.length} total`} size="small" color="primary" variant="outlined" />
        )}
      </Box>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>
      ) : prescriptions.length === 0 ? (
        <Paper sx={{ p: 5, borderRadius: 3, textAlign: 'center' }}>
          <LocalPharmacyIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 1.5 }} />
          <Typography variant="h6" color="text.secondary">No prescriptions yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Prescriptions written by your doctor during visits will appear here.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2.5}>
          {prescriptions.map((rx) => {
            const doctor = providers[rx.doctor_id];
            return (
              <Paper key={rx.id} sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                {/* Card header */}
                <Box sx={{ p: 2.5, pb: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
                    <Avatar
                      src={doctor?.avatar || undefined}
                      sx={{ width: 44, height: 44, bgcolor: 'primary.main', flexShrink: 0 }}
                    >
                      <PersonIcon />
                    </Avatar>
                    <Box flex={1} minWidth={0}>
                      <Typography variant="subtitle1" fontWeight={700}>
                        {doctor ? `Dr. ${doctor.name}` : rx.doctor_id ? `Doctor #${rx.doctor_id}` : 'Portal entry'}
                      </Typography>
                      {doctor?.specialization && (
                        <Typography variant="caption" color="text.secondary">{doctor.specialization}</Typography>
                      )}
                    </Box>
                    <Chip
                      icon={<CalendarTodayIcon sx={{ fontSize: '14px !important' }} />}
                      label={dateLabel(rx)}
                      size="small"
                      variant="outlined"
                      sx={{ flexShrink: 0 }}
                    />
                  </Box>
                </Box>

                <Divider />

                {/* Prescription content */}
                <Box sx={{ p: 2.5, pt: 2 }}>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="text.secondary"
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.6, display: 'block', mb: 0.75 }}
                  >
                    Prescribed Medication / Instructions
                  </Typography>
                  <Box sx={{ bgcolor: '#f8fafb', borderRadius: 2, p: 2, borderLeft: '3px solid #1976d2' }}>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                      {rx.prescription_text || '—'}
                    </Typography>
                  </Box>

                  {/* AI suggested prescription, if any */}
                  {rx.ai_suggested && (
                    <Box sx={{ mt: 2, bgcolor: '#fffde7', borderRadius: 2, p: 2, borderLeft: '3px solid #f9a825' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                        <AutoAwesomeIcon sx={{ fontSize: 16, color: '#f9a825' }} />
                        <Typography variant="caption" fontWeight={700} color="#f57f17" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          AI-Assisted Suggestion
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                        {rx.ai_suggested}
                      </Typography>
                      {rx.ai_symptoms && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>Symptoms noted: </Typography>
                          <Typography variant="caption" color="text.secondary">{rx.ai_symptoms}</Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Container>
  );
};

export default Prescriptions;
