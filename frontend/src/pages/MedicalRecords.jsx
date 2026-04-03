import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Stack,
  TextField,
  Divider,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const MedicalRecords = () => {
  const { t } = useTranslation();
  const [records, setRecords] = useState([]);
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDoctor = user?.role === 'doctor';
  const [patientFilter, setPatientFilter] = useState('');
  const [patientNameFilter, setPatientNameFilter] = useState('');
  const [patientsLookup, setPatientsLookup] = useState({});
  const [doctorProviderId, setDoctorProviderId] = useState(null);
  const [providersLookup, setProvidersLookup] = useState({});
  const [initialPatientFilterLoaded, setInitialPatientFilterLoaded] = useState(false);
  const [consentActive, setConsentActive] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  // Extract voice note from legacy description field (pre-dedicated-column records)
  const extractVoiceFromDesc = (description) => {
    if (!description) return '';
    const match = description.match(/Voice note:\s*([^|\n]+)/i);
    return match ? match[1].trim() : '';
  };

  // Column definitions: [label, width, sticky?]
  const COL_WIDTHS = {
    num:   32,
    date:  84,
    patient: 110,
    doctor: 110,
    title: 120,
    type:  68,
    diag:  140,
    notes: 140,
    voice: 130,
    vitals: 108,
    labs:  108,
    rx:    130,
    ai:    130,
    meds:  130,
    act:   58,
  };

  const tableSx = {
    borderCollapse: 'collapse',
    tableLayout: 'fixed',
    '& th, & td': {
      border: '1px solid #9dc3af',
      padding: '2px 6px',
      fontSize: 11,
      fontFamily: '"Calibri", "Segoe UI", Arial, sans-serif',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      lineHeight: '20px',
      height: 24,
      boxSizing: 'border-box',
    },
    '& thead th': {
      backgroundColor: '#217346',
      color: '#ffffff',
      fontWeight: 700,
      fontSize: 11,
      border: '1px solid #1a5c38',
      userSelect: 'none',
      position: 'sticky',
      top: 0,
      zIndex: 2,
    },
    '& tbody tr:nth-of-type(odd) td': { backgroundColor: '#ffffff' },
    '& tbody tr:nth-of-type(even) td': { backgroundColor: '#f0f7f3' },
    '& tbody tr:hover td': { backgroundColor: '#d0ead9 !important' },
    // Sticky row-number column
    '& td:first-of-type, & th:first-of-type': {
      position: 'sticky',
      left: 0,
      zIndex: 1,
      textAlign: 'center',
      width: COL_WIDTHS.num,
      minWidth: COL_WIDTHS.num,
      backgroundColor: '#e8f5ed',
      borderRight: '2px solid #9dc3af',
      color: '#555',
    },
    '& thead th:first-of-type': {
      backgroundColor: '#1a5c38',
      color: '#cde8d8',
      zIndex: 3,
    },
  };

  const getPatientLabel = (id) => {
    if (!id) return '—';
    const fromLookup = patientsLookup[id];
    if (fromLookup) return fromLookup;
    return `Patient ${id}`;
  };

  const getProviderLabel = (id) => {
    if (!id) return '—';
    const fromLookup = providersLookup[id];
    if (fromLookup) return fromLookup;
    return `Provider ${id}`;
  };

  const resolveProviderName = (record) => {
    const providerId = record.provider_id || record.providerId || record.doctor_id;
    const nameFromLookup = getProviderLabel(providerId);
    if (nameFromLookup && !nameFromLookup.startsWith('Provider ')) return nameFromLookup;
    return (
      record.provider_name ||
      record.providerName ||
      record.doctor_name ||
      record.doctorName ||
      (providerId ? `Provider ${providerId}` : '—')
    );
  };

  useEffect(() => {
    if (isDoctor) {
      fetchPatientsLookup();
      fetchDoctorProvider();
    } else {
      fetchProvidersLookup();
      fetchRecords();
    }
    const params = new URLSearchParams(window.location.search);
    const presetPatient = params.get('patientId');
    if (presetPatient) {
      setPatientFilter(presetPatient);
    }
    setInitialPatientFilterLoaded(true);
  }, []);

  useEffect(() => {
    if (isDoctor && doctorProviderId !== null && initialPatientFilterLoaded) {
      checkConsentForPatient();
      fetchRecords();
    }
  }, [doctorProviderId, initialPatientFilterLoaded]);

  useEffect(() => {
    if (isDoctor && doctorProviderId && patientFilter) {
      checkConsentForPatient();
    } else {
      setConsentActive(false);
    }
  }, [patientFilter, doctorProviderId, isDoctor]);

  useEffect(() => {
    if (isDoctor && doctorProviderId !== null && patientFilter) {
      fetchRecords();
    }
  }, [consentActive]);

  const loadPatientsForRecords = async (list) => {
    const missingIds = [...new Set(list.map((r) => r.patient_id || r.patientId).filter(Boolean))].filter(
      (id) => !patientsLookup[id]
    );
    if (!missingIds.length) return;
    try {
      const results = await Promise.all(
        missingIds.map(async (id) => {
          try {
            const res = await api.get(`/users/${id}`);
            return { id, user: res.data?.user || res.data };
          } catch (err) {
            return null;
          }
        })
      );
      const additions = results.filter(Boolean).reduce((acc, entry) => {
        const u = entry.user || {};
        const name = `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''}`.trim();
        acc[entry.id] = name || u.email || `Patient ${entry.id}`;
        return acc;
      }, {});
      if (Object.keys(additions).length) {
        setPatientsLookup((prev) => ({ ...prev, ...additions }));
      }
    } catch (err) {
      // silent failure; fallback remains ID
    }
  };

  const loadProvidersForRecords = async (list) => {
    const missingIds = [...new Set(list.map((r) => r.provider_id || r.providerId || r.doctor_id).filter(Boolean))].filter(
      (id) => !providersLookup[id]
    );
    if (!missingIds.length) return;
    try {
      const results = await Promise.all(
        missingIds.map(async (id) => {
          try {
            const res = await api.get(`/providers/${id}`);
            return { id, provider: res.data?.provider || res.data };
          } catch (err) {
            return null;
          }
        })
      );
      const additions = results.filter(Boolean).reduce((acc, entry) => {
        const p = entry.provider || {};
        const name = p.name || p.full_name || p.email || `Provider ${entry.id}`;
        acc[entry.id] = name;
        return acc;
      }, {});
      if (Object.keys(additions).length) {
        setProvidersLookup((prev) => ({ ...prev, ...additions }));
      }
    } catch (err) {
      // silent failure; fallback remains ID
    }
  };

  const fetchPatientsLookup = async () => {
    try {
      const res = await api.get('/users', { params: { role: 'patient' } });
      const map = (res.data?.users || []).reduce((acc, p) => {
        const name = `${p.first_name || p.firstName || ''} ${p.last_name || p.lastName || ''}`.trim();
        acc[p.id] = name || p.email || `Patient ${p.id}`;
        return acc;
      }, {});
      setPatientsLookup(map);
    } catch (err) {
      console.warn('Could not load patient lookup', err?.response?.status);
    }
  };

  const fetchProvidersLookup = async () => {
    try {
      const res = await api.get('/providers');
      const map = (res.data?.providers || res.data || []).reduce((acc, p) => {
        acc[p.id] = p.name || p.full_name || p.email || `Provider ${p.id}`;
        return acc;
      }, {});
      setProvidersLookup(map);
    } catch (err) {
      // silent failure; fallback remains ID
    }
  };

  const checkConsentForPatient = async () => {
    if (!isDoctor || !doctorProviderId || !patientFilter) {
      setConsentActive(false);
      return;
    }
    try {
      const res = await api.get('/consents', {
        params: {
          patientId: patientFilter,
          providerId: doctorProviderId,
          consentType: 'records_view',
          status: 'active',
        },
      });
      const list = res.data?.consents || [];
      const active = list.find((c) => !c.expires_at || new Date(c.expires_at).getTime() > Date.now());
      setConsentActive(!!active);
    } catch (err) {
      setConsentActive(false);
    }
  };

  const fetchDoctorProvider = async () => {
    try {
      const res = await api.get('/providers');
      const list = res.data?.providers || res.data || [];
      const match = list.find(
        (p) => p.type === 'doctor' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      );
      setDoctorProviderId(match ? match.id : 0);
    } catch (err) {
      console.warn('Could not load provider for doctor', err?.response?.status);
      setDoctorProviderId(0);
    }
  };

  const fetchRecords = async () => {
    try {
      if (isDoctor) {
        if (doctorProviderId === null) {
          return;
        }
        if (!doctorProviderId) {
          setRecords([]);
          return;
        }
      }
      const params = isDoctor && patientFilter.trim()
        ? {
            patientId: patientFilter.trim(),
            includeConsented: consentActive ? 'true' : undefined,
          }
        : {};
      if (!isDoctor) {
        params.patientId = user.id;
      } else if (doctorProviderId && !consentActive) {
        // When consent is not active, scope to this doctor
        params.providerId = doctorProviderId;
      }
      const response = await api.get('/medical-records', { params });
      const all = response.data.records || [];
      loadProvidersForRecords(all);
      if (isDoctor) {
        loadPatientsForRecords(all);
      }
      const filtered = !isDoctor || !patientNameFilter.trim()
        ? all
        : all.filter((r) => {
            const name = patientsLookup[r.patient_id] || '';
            return name.toLowerCase().includes(patientNameFilter.trim().toLowerCase());
          });
      setRecords(filtered);
    } catch (error) {
      console.error('Error fetching records:', error);
    }
  };

  const parseField = (val) => {
    if (val === undefined || val === null) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') return Object.values(val);
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === 'object') return Object.values(parsed);
    } catch (e) {
      return [String(val)];
    }
    return [];
  };

  const formatVitals = (record) => {
    const vList = Array.isArray(record.vitals) ? record.vitals : [];
    const v = vList[0] || record.vitals || {};
    const parts = [];
    if (v.bp) parts.push(`BP ${v.bp}`);
    if (v.hr) parts.push(`HR ${v.hr}`);
    if (v.spo2) parts.push(`SpO2 ${v.spo2}`);
    if (v.temp) parts.push(`Temp ${v.temp}`);
    if (v.weight) parts.push(`Wt ${v.weight}`);
    if (v.height) parts.push(`Ht ${v.height}`);
    if (v.notes) parts.push(v.notes);
    return parts.join(' | ');
  };

  const formatLabs = (record) => {
    const labsArr = Array.isArray(record.labs)
      ? record.labs
      : parseField(record.lab_results).map((x) => (typeof x === 'string' ? { name: x } : x));
    if (!labsArr.length) return '';
    return labsArr
      .map((l) => {
        const name = l.name || l.test || l.lab || 'Lab';
        const result = l.result || l.value || '';
        const status = l.status || '';
        const suffix = [result, status].filter(Boolean).join(' ');
        return suffix ? `${name}: ${suffix}` : name;
      })
      .join('; ');
  };

  const handlePrint = (record) => {
    const meds = parseField(record.medications).join(', ');
    const labs = formatLabs(record);
    const vitals = formatVitals(record);
    const date = record.visit_date || record.record_date || record.created_at;
    const patientId = record.patient_id || record.patientId;
    const providerId = record.provider_id || record.providerId || record.doctor_id;
    const patientName = getPatientLabel(patientId) || user?.full_name || user?.name || '';
    const providerName = resolveProviderName(record) || '';
    const aiPlan = record.ai_suggested || record.aiSuggested || record.description || '';
    const rx = record.prescription_text || '';
    const header = 'GEO-medico - Medical Records';
    const visitDateText = date ? format(new Date(date), 'PPpp') : '—';
    const content = `
${header}\n` +
      `${record.title || 'Medical Record'}\n` +
      `${record.record_type ? `Type: ${record.record_type}\n` : ''}` +
      `${patientName ? `Patient: ${patientName}\n` : ''}` +
      `${providerName ? `Doctor: ${providerName}\n` : ''}` +
      `Visit Date: ${visitDateText}\n` +
      `${record.description ? `Description: ${record.description}\n` : ''}` +
      `${record.voice_transcript ? `Voice Note: ${record.voice_transcript}\n` : ''}` +
      `${record.diagnosis ? `Diagnosis: ${record.diagnosis}\n` : ''}` +
      `${rx ? `Prescription: ${rx}\n` : ''}` +
      `${vitals ? `Vitals: ${vitals}\n` : ''}` +
      `${meds ? `Medications: ${meds}\n` : ''}` +
      `${labs ? `Labs: ${labs}\n` : ''}` +
      `${aiPlan ? `AI Plan: ${aiPlan}\n` : ''}`;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`<pre>${content}</pre>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const exportCsv = () => {
    if (!records.length) return;
    const rows = [
      ['Date', 'Title', 'Type', 'Diagnosis', 'Medications', 'Description', 'Prescription', 'AI Plan'],
      ...records.map((r) => {
        const meds = parseField(r.medications).join('; ');
        const date = r.visit_date || r.record_date || r.created_at;
        const aiPlan = r.ai_suggested || r.aiSuggested || r.description || '';
        return [
          date ? format(new Date(date), 'PPpp') : '',
          r.title || '',
          r.record_type || '',
          r.diagnosis || '',
          meds || '',
          r.description || '',
          r.prescription_text || '',
          aiPlan,
        ];
      }),
    ];
    const csv = rows.map((row) => row.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medical-records.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const printAll = () => {
    if (!records.length) return;
    const rowsHtml = records
      .map((r) => {
        const meds = parseField(r.medications).join(', ');
        const labs = formatLabs(r);
        const vitals = formatVitals(r);
        const date = r.visit_date || r.record_date || r.created_at;
        const patientId = r.patient_id || r.patientId;
        const providerId = r.provider_id || r.providerId || r.doctor_id;
        const patientName = getPatientLabel(patientId) || '';
        const providerName = resolveProviderName(r) || '';
        const aiPlan = r.ai_suggested || r.aiSuggested || r.description || '';
        return `
          <tr>
            <td>${date ? format(new Date(date), 'PPpp') : ''}</td>
            <td>${patientName}</td>
            <td>${providerName}</td>
            <td>${r.title || ''}</td>
            <td>${r.record_type || ''}</td>
            <td>${r.diagnosis || ''}</td>
            <td>${meds || ''}</td>
            <td>${r.description || ''}</td>
            <td>${vitals || ''}</td>
            <td>${labs || ''}</td>
            <td>${r.prescription_text || ''}</td>
            <td>${aiPlan}</td>
          </tr>`;
      })
      .join('');

    const html = `
      <html>
        <head>
          <style>
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ccc; padding: 8px; font-size: 12px; }
            th { background: #f5f5f5; }
            body { font-family: Arial, sans-serif; margin: 16px; }
          </style>
        </head>
        <body>
          <h2>GEO-medico - Medical Records</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Title</th>
                <th>Type</th>
                <th>Diagnosis</th>
                <th>Medications</th>
                <th>Description</th>
                <th>Vitals</th>
                <th>Labs</th>
                <th>Prescription</th>
                <th>AI Plan</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>`;

    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            {t('records.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            View and print prescriptions, medications, and visit details.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          {isDoctor && (
            <>
              <TextField
                size="small"
                label="Patient ID (optional)"
                value={patientFilter}
                onChange={(e) => setPatientFilter(e.target.value)}
                placeholder="Enter patient ID"
              />
              <TextField
                size="small"
                label="Filter by patient name"
                value={patientNameFilter}
                onChange={(e) => setPatientNameFilter(e.target.value)}
                placeholder="Type a name"
              />
            </>
          )}
          <Button variant="contained" size="small" onClick={fetchRecords}>
            Load records
          </Button>
          <Button variant="outlined" size="small" onClick={exportCsv} disabled={!records.length}>
            Download CSV
          </Button>
          <Button variant="outlined" size="small" onClick={printAll} disabled={!records.length}>
            Print / PDF
          </Button>
        </Stack>
      </Box>

      {records.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            {t('records.noRecords')}
          </Typography>
        </Paper>
      ) : isMobile ? (
        /* ── Mobile: one card per record ── */
        <Stack spacing={2}>
          {records.map((record) => {
            const meds = parseField(record.medications).join(', ');
            const date = record.visit_date || record.record_date || record.created_at;
            const rx = record.prescription_text || (meds || null);
            const aiPlan = record.ai_suggested || record.aiSuggested || null;
            const vitals = formatVitals(record) || null;
            const labs = formatLabs(record) || null;
            const patientId = record.patient_id || record.patientId;
            const providerName = resolveProviderName(record);
            return (
              <Paper key={record.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                {/* Header row: date + type chip */}
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                  <Typography variant="body2" fontWeight={700}>
                    {date ? format(new Date(date), 'dd MMM yyyy') : '—'}
                  </Typography>
                  <Chip label={record.record_type || 'record'} size="small" color="primary" />
                </Stack>
                <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 700 }}>
                  {record.title || 'Medical Record'}
                </Typography>
                <Divider sx={{ my: 1 }} />
                {/* Fields — only shown when non-empty */}
                {isDoctor && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Patient:</strong> {getPatientLabel(patientId)}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  <strong>Doctor:</strong> {providerName}
                </Typography>
                {record.diagnosis && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Diagnosis:</strong> {record.diagnosis}
                  </Typography>
                )}
                {record.description && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Notes:</strong> {record.description}
                  </Typography>
                )}
                {record.voice_transcript && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Voice Note:</strong> {record.voice_transcript}
                  </Typography>
                )}
                {vitals && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Vitals:</strong> {vitals}
                  </Typography>
                )}
                {labs && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Labs:</strong> {labs}
                  </Typography>
                )}
                {rx && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Prescription:</strong> {rx}
                  </Typography>
                )}
                {meds && meds !== rx && (
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Medications:</strong> {meds}
                  </Typography>
                )}
                {aiPlan && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    <strong>AI Plan:</strong> {aiPlan}
                  </Typography>
                )}
                <Box sx={{ mt: 1.5 }}>
                  <Button variant="outlined" size="small" fullWidth onClick={() => handlePrint(record)}>
                    Print / PDF
                  </Button>
                </Box>
              </Paper>
            );
          })}
        </Stack>
      ) : (
        /* ── Desktop: Excel-style spreadsheet ── */
        <TableContainer
          component={Paper}
          sx={{
            overflowX: 'auto',
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 220px)',
            border: '2px solid #217346',
            borderRadius: 1,
            boxShadow: '0 2px 8px rgba(33,115,70,0.12)',
            '&::-webkit-scrollbar': { height: 8, width: 8 },
            '&::-webkit-scrollbar-track': { background: '#f0f7f3' },
            '&::-webkit-scrollbar-thumb': { background: '#217346', borderRadius: 4 },
            '&::-webkit-scrollbar-thumb:hover': { background: '#1a5c38' },
          }}
        >
          <Table stickyHeader sx={tableSx}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: COL_WIDTHS.num, minWidth: COL_WIDTHS.num }}>{t('records.col.num')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.date, minWidth: COL_WIDTHS.date }}>{t('records.col.date')}</TableCell>
                {isDoctor && <TableCell sx={{ width: COL_WIDTHS.patient, minWidth: COL_WIDTHS.patient }}>{t('records.col.patient')}</TableCell>}
                <TableCell sx={{ width: COL_WIDTHS.doctor, minWidth: COL_WIDTHS.doctor }}>{t('records.col.doctor')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.title, minWidth: COL_WIDTHS.title }}>{t('records.col.title')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.type, minWidth: COL_WIDTHS.type }}>{t('records.col.type')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.diag, minWidth: COL_WIDTHS.diag }}>{t('records.col.diagnosis')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.notes, minWidth: COL_WIDTHS.notes }}>{t('records.col.notes')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.voice, minWidth: COL_WIDTHS.voice }}>{t('records.col.voice')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.vitals, minWidth: COL_WIDTHS.vitals }}>{t('records.col.vitals')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.labs, minWidth: COL_WIDTHS.labs }}>{t('records.col.labs')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.rx, minWidth: COL_WIDTHS.rx }}>{t('records.col.rx')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.ai, minWidth: COL_WIDTHS.ai }}>{t('records.col.ai')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.meds, minWidth: COL_WIDTHS.meds }}>{t('records.col.meds')}</TableCell>
                <TableCell sx={{ width: COL_WIDTHS.act, minWidth: COL_WIDTHS.act }}>🖨</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((record, idx) => {
                const meds = parseField(record.medications).join(', ');
                const date = record.visit_date || record.record_date || record.created_at;
                const rx = record.prescription_text || meds || '—';
                const aiPlan = record.ai_suggested || record.aiSuggested || '—';
                const vitals = formatVitals(record) || '—';
                const labs = formatLabs(record) || '—';
                const patientId = record.patient_id || record.patientId;
                const providerName = resolveProviderName(record);
                const voiceText = record.voice_transcript || extractVoiceFromDesc(record.description) || '—';
                const isExpanded = expandedId === record.id;
                const colCount = 14 + (isDoctor ? 1 : 0);
                return (
                  <React.Fragment key={record.id}>
                    <TableRow
                      onClick={() => setExpandedId(isExpanded ? null : record.id)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell title={isExpanded ? 'Collapse row' : 'Expand row'}>
                        <span style={{ fontSize: 9, marginRight: 2, color: '#217346' }}>{isExpanded ? '▼' : '▶'}</span>
                        {idx + 1}
                      </TableCell>
                      <TableCell title={date ? format(new Date(date), 'PPP') : ''}>
                        {date ? format(new Date(date), 'dd/MM/yy') : '—'}
                      </TableCell>
                      {isDoctor && <TableCell title={getPatientLabel(patientId)}>{getPatientLabel(patientId)}</TableCell>}
                      <TableCell title={providerName}>{providerName}</TableCell>
                      <TableCell title={record.title || 'Record'}>{record.title || 'Record'}</TableCell>
                      <TableCell title={record.record_type || 'record'}>{record.record_type || 'record'}</TableCell>
                      <TableCell title={record.diagnosis || ''}>{record.diagnosis || '—'}</TableCell>
                      <TableCell title={record.description || ''}>{record.description || '—'}</TableCell>
                      <TableCell title={voiceText !== '—' ? voiceText : ''}>{voiceText}</TableCell>
                      <TableCell title={vitals}>{vitals}</TableCell>
                      <TableCell title={labs}>{labs}</TableCell>
                      <TableCell title={rx}>{rx}</TableCell>
                      <TableCell title={aiPlan}>{aiPlan}</TableCell>
                      <TableCell title={meds || ''}>{meds || '—'}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handlePrint(record)}
                          title="Print / PDF"
                          style={{
                            cursor: 'pointer',
                            background: 'none',
                            border: '1px solid #217346',
                            borderRadius: 3,
                            color: '#217346',
                            fontSize: 11,
                            padding: '1px 4px',
                            lineHeight: '16px',
                          }}
                        >
                          Print
                        </button>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow>
                        <TableCell
                          colSpan={colCount}
                          sx={{
                            p: 0,
                            border: '2px solid #217346 !important',
                            backgroundColor: '#f0fff4 !important',
                          }}
                        >
                          <Box
                            sx={{
                              p: 1.5,
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                              gap: '6px 16px',
                              fontSize: 12,
                              fontFamily: '"Calibri", "Segoe UI", Arial, sans-serif',
                            }}
                          >
                            {[
                              ['Date', date ? format(new Date(date), 'PPpp') : '—'],
                              isDoctor ? ['Patient', getPatientLabel(patientId)] : null,
                              ['Doctor', providerName],
                              ['Title', record.title || '—'],
                              ['Type', record.record_type || '—'],
                              ['Diagnosis', record.diagnosis || '—'],
                              ['Notes', record.description || '—'],
                              ['Voice Note', voiceText],
                              ['Vitals', vitals],
                              ['Labs', labs],
                              ['Prescription', rx],
                              ['Medications', meds || '—'],
                              ['AI Suggestion', aiPlan],
                            ]
                              .filter(Boolean)
                              .map(([label, value]) => (
                                <Box key={label}>
                                  <Box component="span" sx={{ fontWeight: 700, color: '#1a5c38', fontSize: 11 }}>
                                    {label}:{' '}
                                  </Box>
                                  <Box
                                    component="span"
                                    sx={{
                                      color: '#222',
                                      whiteSpace: 'pre-wrap',
                                      wordBreak: 'break-word',
                                    }}
                                  >
                                    {value}
                                  </Box>
                                </Box>
                              ))}
                          </Box>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
};


export default MedicalRecords;
