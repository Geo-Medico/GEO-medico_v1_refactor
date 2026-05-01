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
  Divider,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Grid,
} from '@mui/material';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import SearchIcon from '@mui/icons-material/Search';
import PersonIcon from '@mui/icons-material/Person';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ClearIcon from '@mui/icons-material/Clear';
import { format, parseISO } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const DoctorPrescriptions = () => {
  const { user } = useAuth();

  const [providerId, setProviderId] = useState(null);
  const [doctorName, setDoctorName] = useState('');
  const [doctorLicense, setDoctorLicense] = useState('');
  const [patients, setPatients] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loadingRx, setLoadingRx] = useState(false);

  // On mount: load doctor's provider ID, then fetch only this doctor's patients via appointments
  useEffect(() => {
    if (!user?.email) return;

    const init = async () => {
      try {
        // 1. Find this doctor's provider record
        const provRes = await api.get('/providers');
        const provList = provRes.data?.providers || [];
        const matched =
          provList.find(
            (p) =>
              p.type === 'doctor' &&
              p.email &&
              p.email.toLowerCase() === user.email.toLowerCase()
          ) || null;
        const pid = matched?.id || null;
        setProviderId(pid);
        // provider uses `name` field; fallback to user auth name
        const provName = matched?.name || '';
        const authName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
        // Prefer authName (real first/last name from users table); only use provName if it doesn't look like an email
        const isEmail = (s) => s.includes('@');
        setDoctorName(authName || (!isEmail(provName) ? provName : '') || user?.email || 'Doctor');
        setDoctorLicense(matched?.license_number || '');

        if (!pid) return;

        // 2. Fetch this doctor's appointments to get their patient IDs
        const apptRes = await api.get('/appointments', { params: { providerId: pid } });
        const appts = apptRes.data?.appointments || [];

        // 3. Collect unique patient IDs from served/completed + upcoming active appointments
        const now = new Date();
        const activeStatuses = new Set(['served', 'completed', 'scheduled', 'pending', 'proposed']);
        const patientIds = new Set();
        appts.forEach((a) => {
          if (!activeStatuses.has(a.status)) return;
          if (['pending', 'scheduled', 'proposed'].includes(a.status)) {
            if (!a.appointment_date || new Date(a.appointment_date) < now) return;
          }
          if (a.patient_id) patientIds.add(String(a.patient_id));
        });

        if (patientIds.size === 0) {
          setPatients([]);
          return;
        }

        // 4. Fetch full user details for those patients
        const usersRes = await api.get('/users', { params: { role: 'patient', limit: 2000 } });
        const allPatients = usersRes.data?.users || [];
        setPatients(allPatients.filter((p) => patientIds.has(String(p.id))));
      } catch {
        setPatients([]);
      } finally {
        setLoadingInit(false);
      }
    };

    init();
  }, [user?.email]);

  // Load prescriptions when a patient is selected
  useEffect(() => {
    if (!selectedPatient || !providerId) return;

    const load = async () => {
      setLoadingRx(true);
      setPrescriptions([]);
      try {
        const res = await api.get('/prescriptions', {
          params: { patientId: selectedPatient.id, providerId },
        });
        const list = res.data?.records || [];
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setPrescriptions(list);
      } catch {
        setPrescriptions([]);
      } finally {
        setLoadingRx(false);
      }
    };

    load();
  }, [selectedPatient, providerId]);

  // Client-side filtered patient list
  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => {
      const fullName = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
      const email = (p.email || '').toLowerCase();
      const phone = (p.phone || '').toLowerCase();
      const id = String(p.id || '');
      return (
        fullName.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        id.includes(q)
      );
    });
  }, [patients, searchQuery]);

  const dateLabel = (rx) => {
    const d = rx.visit_date || rx.created_at;
    if (!d) return '—';
    try {
      return format(parseISO(d), 'dd MMM yyyy');
    } catch {
      return d;
    }
  };

  const avatarInitials = (p) =>
    `${(p.first_name || '')[0] || ''}${(p.last_name || '')[0] || ''}`.toUpperCase() || '?';

  const patientDisplayName = (p) =>
    [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || `Patient #${p.id}`;

  // ── PRINT HELPERS ─────────────────────────────────────────────────────
  const buildPrintHtml = (rxList, title) => {
    const patName = selectedPatient ? patientDisplayName(selectedPatient) : '';
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const rows = rxList.map((rx) => `
      <div class="rx-card">
        <div class="rx-date">Date: ${dateLabel(rx)}</div>
        ${rx.prescription_text ? `
          <div class="rx-section">
            <div class="rx-label">Prescription</div>
            <div class="rx-body">${rx.prescription_text.replace(/\n/g, '<br/>')}</div>
          </div>` : ''}
        ${rx.ai_suggested ? `
          <div class="rx-section">
            <div class="rx-label ai">AI Suggestion</div>
            <div class="rx-body ai">${rx.ai_suggested.replace(/\n/g, '<br/>')}</div>
          </div>` : ''}
        ${rx.ai_symptoms ? `<div class="rx-chip">Symptoms: ${rx.ai_symptoms}</div>` : ''}
        ${rx.ai_history ? `<div class="rx-chip">History: ${rx.ai_history}</div>` : ''}
      </div>`).join('');

    return `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; padding: 16px 28px; color: #222; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #7b1fa2; padding-bottom: 8px; margin-bottom: 12px; }
    .clinic-name { font-size: 18px; font-weight: bold; color: #7b1fa2; }
    .clinic-sub { font-size: 11px; color: #888; margin-top: 2px; }
    .print-date { font-size: 11px; color: #666; text-align: right; }
    .patient-info { background: #f8f0ff; padding: 8px 14px; border-radius: 6px; margin-bottom: 12px; font-size: 12px; line-height: 1.6; }
    .rx-card { border: 1px solid #e0e0e0; border-radius: 6px; padding: 12px; margin-bottom: 10px; page-break-inside: avoid; }
    .rx-date { font-size: 11px; color: #777; margin-bottom: 8px; }
    .rx-label { font-weight: bold; font-size: 12px; margin-bottom: 4px; }
    .rx-label.ai { color: #7b1fa2; }
    .rx-section { margin-bottom: 8px; }
    .rx-body { font-size: 12px; line-height: 1.6; white-space: pre-wrap; background: #f8f9fc; padding: 8px 10px; border-radius: 4px; }
    .rx-body.ai { background: #f9f0ff; color: #4a148c; }
    .rx-chip { display: inline-block; font-size: 10px; border: 1px solid #bbb; border-radius: 12px; padding: 2px 8px; margin: 3px 3px 0 0; }
    .sig-block { margin-top: 20px; page-break-inside: avoid; }
    .sig-line { width: 200px; border-top: 1px solid #333; padding-top: 5px; }
    .sig-name { font-weight: bold; font-size: 13px; }
    .sig-sub { font-size: 11px; color: #666; margin-top: 2px; }
    .footer { margin-top: 12px; font-size: 10px; color: #aaa; text-align: center; border-top: 1px solid #eee; padding-top: 6px; }
    @media print { body { padding: 0; } html, body { height: 100%; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="clinic-name">GeoMedico</div>
      <div class="clinic-sub">Medical Prescription</div>
    </div>
    <div class="print-date">Printed: ${today}</div>
  </div>
  <div class="patient-info">
    <strong>Patient:</strong> ${patName}<br/>
    ${selectedPatient?.phone ? `<strong>Phone:</strong> ${selectedPatient.phone}<br/>` : ''}
    ${selectedPatient?.email ? `<strong>Email:</strong> ${selectedPatient.email}` : ''}
  </div>
  ${rows}
  <div class="sig-block">
    <div class="sig-line">
      <div class="sig-name">Dr. ${doctorName}</div>
      ${doctorLicense ? `<div class="sig-sub">Reg. No: ${doctorLicense}</div>` : ''}
      <div class="sig-sub">Signature &amp; Stamp</div>
    </div>
  </div>
  <div class="footer">GeoMedico Healthcare Platform &bull; geomedico.com</div>
</body></html>`;
  };

  const openPrint = (rxList, title) => {
    const w = window.open('', '_blank', 'width=820,height=650');
    w.document.write(buildPrintHtml(rxList, title));
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 500);
  };

  // ── PRESCRIPTION DETAIL VIEW ─────────────────────────────────────────
  if (selectedPatient) {
    return (
      <Container maxWidth="md" sx={{ py: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <IconButton onClick={() => { setSelectedPatient(null); setPrescriptions([]); }} size="small">
            <ArrowBackIcon />
          </IconButton>
          <Avatar
            src={selectedPatient.avatar || undefined}
            sx={{ bgcolor: '#7b1fa2', width: 40, height: 40 }}
          >
            {!selectedPatient.avatar && avatarInitials(selectedPatient)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
              {patientDisplayName(selectedPatient)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {selectedPatient.email}
              {selectedPatient.phone ? ` • ${selectedPatient.phone}` : ''}
            </Typography>
          </Box>
          {!loadingRx && (
            <Chip
              label={`${prescriptions.length} prescription${prescriptions.length !== 1 ? 's' : ''}`}
              size="small"
              color="secondary"
              variant="outlined"
            />
          )}
          {!loadingRx && prescriptions.length > 0 && (
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              startIcon={<PrintIcon />}
              onClick={() => openPrint(prescriptions, `Prescriptions — ${patientDisplayName(selectedPatient)}`)}
              sx={{ ml: 1, textTransform: 'none', borderRadius: 2 }}
            >
              Print All
            </Button>
          )}
        </Box>

        {loadingRx ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <CircularProgress color="secondary" />
          </Box>
        ) : prescriptions.length === 0 ? (
          <Paper sx={{ p: 5, borderRadius: 3, textAlign: 'center' }}>
            <LocalPharmacyIcon sx={{ fontSize: 52, color: 'text.secondary', mb: 1.5 }} />
            <Typography variant="h6" color="text.secondary">No prescriptions found</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              You have not prescribed anything for this patient yet.
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={2}>
            {prescriptions.map((rx) => (
              <Paper key={rx.id} sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                {/* Date row */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <CalendarTodayIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    {dateLabel(rx)}
                  </Typography>
                  {rx.appointment_id && (
                    <Chip label={`Appt #${rx.appointment_id}`} size="small" variant="outlined" sx={{ ml: 'auto' }} />
                  )}
                  <IconButton
                    size="small"
                    title="Print this prescription"
                    onClick={() => openPrint([rx], `Prescription — ${patientDisplayName(selectedPatient)} — ${dateLabel(rx)}`)}
                    sx={{ ml: rx.appointment_id ? 0 : 'auto', color: 'text.secondary' }}
                  >
                    <PrintIcon fontSize="small" />
                  </IconButton>
                </Box>

                {/* Prescription text */}
                {rx.prescription_text && (
                  <Box sx={{ mb: rx.ai_suggested ? 2 : 0 }}>
                    <Typography variant="subtitle2" fontWeight={600} mb={0.75}>
                      Prescription
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        whiteSpace: 'pre-wrap',
                        bgcolor: '#f8f9fc',
                        p: 1.5,
                        borderRadius: 2,
                        lineHeight: 1.7,
                      }}
                    >
                      {rx.prescription_text}
                    </Typography>
                  </Box>
                )}

                {/* AI suggestion */}
                {rx.ai_suggested && (
                  <>
                    {rx.prescription_text && <Divider sx={{ my: 1.5 }} />}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                      <AutoAwesomeIcon sx={{ fontSize: 15, color: '#7b1fa2' }} />
                      <Typography variant="subtitle2" fontWeight={600} color="#7b1fa2">
                        AI Suggestion
                      </Typography>
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        whiteSpace: 'pre-wrap',
                        bgcolor: '#f9f0ff',
                        p: 1.5,
                        borderRadius: 2,
                        lineHeight: 1.7,
                        color: '#4a148c',
                      }}
                    >
                      {rx.ai_suggested}
                    </Typography>
                  </>
                )}

                {/* Symptom / History chips */}
                {(rx.ai_symptoms || rx.ai_history) && (
                  <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {rx.ai_symptoms && (
                      <Chip
                        label={`Symptoms: ${rx.ai_symptoms}`}
                        size="small"
                        variant="outlined"
                        color="warning"
                      />
                    )}
                    {rx.ai_history && (
                      <Chip
                        label={`History: ${rx.ai_history}`}
                        size="small"
                        variant="outlined"
                        color="info"
                      />
                    )}
                  </Box>
                )}
              </Paper>
            ))}
          </Stack>
        )}
      </Container>
    );
  }

  // ── PATIENT SEARCH / LIST VIEW ────────────────────────────────────────
  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      {/* Page title */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <LocalPharmacyIcon color="secondary" />
        <Typography variant="h5" fontWeight={700}>
          Prescriptions
        </Typography>
        {!loadingInit && (
          <Chip
            label={`${patients.length} patients`}
            size="small"
            color="secondary"
            variant="outlined"
          />
        )}
      </Box>

      {/* Search bar */}
      <Paper sx={{ p: 1.5, mb: 3, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by patient name, ID, email or phone…"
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

      {loadingInit ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress color="secondary" />
        </Box>
      ) : filteredPatients.length === 0 ? (
        <Paper sx={{ p: 5, borderRadius: 3, textAlign: 'center' }}>
          <PersonIcon sx={{ fontSize: 52, color: 'text.secondary', mb: 1.5 }} />
          <Typography variant="h6" color="text.secondary">
            {searchQuery ? 'No patients match your search' : 'No patients found'}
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
                onClick={() => setSelectedPatient(p)}
                sx={{
                  p: 2.5,
                  borderRadius: 3,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  transition: 'all 0.18s',
                  '&:hover': {
                    boxShadow: '0 6px 20px rgba(123,31,162,0.15)',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <Avatar
                  src={p.avatar || undefined}
                  sx={{ bgcolor: '#ede7f6', color: '#7b1fa2', fontWeight: 700 }}
                >
                  {!p.avatar && avatarInitials(p)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" fontWeight={700} noWrap>
                    {patientDisplayName(p)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {p.email || ''}
                  </Typography>
                  {p.phone && (
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {p.phone}
                    </Typography>
                  )}
                </Box>
                <Chip label={`#${p.id}`} size="small" variant="outlined" sx={{ flexShrink: 0 }} />
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default DoctorPrescriptions;
