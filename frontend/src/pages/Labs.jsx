import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, IconButton, Tooltip, CircularProgress, Alert,
  Divider, Stack, InputAdornment, Card, CardContent,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Science as ScienceIcon,
  FilterList as FilterIcon,
  Search as SearchIcon,
  CheckCircle as CheckCircleIcon,
  HourglassEmpty as PendingIcon,
  ErrorOutline as FlagIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// ── colour constants ───────────────────────────────────────────────────────
const TEAL       = '#00796B';
const TEAL_LIGHT = '#E0F2F1';
const PURPLE     = '#6A1B9A';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';

// ── status config ──────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  ordered:     { label: 'Ordered',     color: '#1565C0', bg: '#E3F2FD' },
  in_progress: { label: 'In Progress', color: '#E65100', bg: '#FFF3E0' },
  completed:   { label: 'Completed',   color: '#2E7D32', bg: '#E8F5E9' },
  delivered:   { label: 'Delivered',   color: '#00796B', bg: '#E0F2F1' },
  resulted:    { label: 'Resulted',    color: '#6A1B9A', bg: '#F3E5F5' },
  reviewed:    { label: 'Reviewed',    color: '#37474F', bg: '#ECEFF1' },
};

const statusChip = (status) => {
  const cfg = STATUS_CONFIG[status] || { label: status, color: GRAY, bg: '#F5F5F5' };
  return (
    <Chip
      label={cfg.label}
      size="small"
      sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.7rem' }}
    />
  );
};

const DOCTOR_ROLES = ['doctor', 'provider', 'admin', 'hospital', 'lab'];

// ── empty order form state ─────────────────────────────────────────────────
const EMPTY_ORDER = {
  patientId: '',
  name: '',
  visitDate: new Date().toISOString().slice(0, 10),
  notes: '',
  status: 'ordered',
};

// ── empty result form state ────────────────────────────────────────────────
const EMPTY_RESULT = {
  result: '',
  units: '',
  normalRange: '',
  status: 'completed',
  notes: '',
};

// ── common lab test types ──────────────────────────────────────────────────
const COMMON_TESTS = [
  'Complete Blood Count (CBC)',
  'Comprehensive Metabolic Panel (CMP)',
  'Lipid Panel',
  'Thyroid Function (TSH/T3/T4)',
  'HbA1c',
  'Blood Glucose (Fasting)',
  'Urinalysis',
  'Liver Function Tests (LFT)',
  'Kidney Function (BUN/Creatinine)',
  'Chest X-Ray',
  'ECG / EKG',
  'Vitamin D',
  'Iron Studies',
  'Coagulation Profile (PT/aPTT)',
  'Blood Culture',
  'Urine Culture',
  'COVID-19 PCR',
  'Dengue NS1 / IgM',
  'Typhoid Widal',
  'Malaria RDT',
  'Other',
];

export default function Labs() {
  const { user } = useAuth();
  const isProvider = DOCTOR_ROLES.includes(user?.role);

  // ── data state ─────────────────────────────────────────────────────────
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ── filter state ───────────────────────────────────────────────────────
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  // ── order dialog ───────────────────────────────────────────────────────
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderForm, setOrderForm] = useState(EMPTY_ORDER);
  const [orderErrors, setOrderErrors] = useState({});
  const [orderSaving, setOrderSaving] = useState(false);

  // ── result dialog ──────────────────────────────────────────────────────
  const [resultOpen, setResultOpen] = useState(false);
  const [resultTarget, setResultTarget] = useState(null);      // lab row
  const [resultForm, setResultForm] = useState(EMPTY_RESULT);
  const [resultSaving, setResultSaving] = useState(false);

  // ── delete confirm ─────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── fetch ──────────────────────────────────────────────────────────────
  const fetchLabs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (!isProvider && user?.id) params.patientId = user.id;
      if (isProvider && user?.providerId) params.providerId = user.providerId;
      const res = await api.get('/labs', { params });
      setLabs(res.data.records || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load lab tests.');
    } finally {
      setLoading(false);
    }
  }, [isProvider, user]);

  useEffect(() => {
    fetchLabs();
  }, [fetchLabs]);

  // ── filtered data ──────────────────────────────────────────────────────
  const displayed = labs.filter((lab) => {
    if (filterStatus && lab.status !== filterStatus) return false;
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      return (
        (lab.name || '').toLowerCase().includes(q) ||
        (lab.patient_name || String(lab.patient_id || '')).toLowerCase().includes(q) ||
        (lab.result || '').toLowerCase().includes(q) ||
        (lab.assigned_lab_provider_name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── summary counts ─────────────────────────────────────────────────────
  const counts = {
    total:       labs.length,
    ordered:     labs.filter((l) => l.status === 'ordered').length,
    in_progress: labs.filter((l) => l.status === 'in_progress').length,
    completed:   labs.filter((l) => ['completed', 'delivered', 'resulted', 'reviewed'].includes(l.status)).length,
  };

  // ── order handlers ─────────────────────────────────────────────────────
  const handleOrderChange = (e) => {
    const { name, value } = e.target;
    setOrderForm((p) => ({ ...p, [name]: value }));
    if (orderErrors[name]) setOrderErrors((p) => ({ ...p, [name]: '' }));
  };

  const validateOrder = () => {
    const errs = {};
    if (!orderForm.patientId) errs.patientId = 'Patient ID is required.';
    if (!orderForm.name.trim()) errs.name = 'Test name is required.';
    return errs;
  };

  const handleOrderSubmit = async () => {
    const errs = validateOrder();
    if (Object.keys(errs).length) { setOrderErrors(errs); return; }
    setOrderSaving(true);
    try {
      await api.post('/labs', {
        patientId: parseInt(orderForm.patientId, 10),
        ...(user?.providerId ? { providerId: user.providerId } : {}),
        name: orderForm.name,
        visitDate: orderForm.visitDate || null,
        notes: orderForm.notes || null,
        status: orderForm.status,
      });
      setOrderOpen(false);
      setOrderForm(EMPTY_ORDER);
      fetchLabs();
    } catch (err) {
      setOrderErrors({ submit: err.response?.data?.error || 'Failed to create lab order.' });
    } finally {
      setOrderSaving(false);
    }
  };

  // ── result handlers ────────────────────────────────────────────────────
  const openResult = (lab) => {
    setResultTarget(lab);
    setResultForm({
      result:      lab.result      || '',
      units:       lab.units       || '',
      normalRange: lab.normal_range || '',
      status:      lab.status === 'ordered' ? 'completed' : lab.status,
      notes:       lab.notes       || '',
    });
    setResultOpen(true);
  };

  const handleResultChange = (e) => {
    const { name, value } = e.target;
    setResultForm((p) => ({ ...p, [name]: value }));
  };

  const handleResultSubmit = async () => {
    if (!resultTarget) return;
    setResultSaving(true);
    try {
      await api.put(`/labs/${resultTarget.id}`, {
        result:      resultForm.result      || null,
        units:       resultForm.units       || null,
        normalRange: resultForm.normalRange || null,
        status:      resultForm.status,
        notes:       resultForm.notes       || null,
      });
      setResultOpen(false);
      setResultTarget(null);
      fetchLabs();
    } catch (err) {
      console.error(err);
    } finally {
      setResultSaving(false);
    }
  };

  // ── delete handler ─────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/labs/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchLabs();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteLoading(false);
    }
  };

  // ── render ─────────────────────────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh', py: 3 }}>
      <Container maxWidth="xl">

        {/* ── header ── */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ScienceIcon sx={{ fontSize: 32, color: PURPLE }} />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY }}>Lab Tests</Typography>
              <Typography variant="body2" sx={{ color: GRAY }}>
                {isProvider ? 'Manage diagnostic orders and enter results' : 'View your lab test results'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton onClick={fetchLabs} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            {isProvider && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setOrderOpen(true)}
                sx={{ bgcolor: PURPLE, '&:hover': { bgcolor: '#4A148C' }, fontWeight: 600, borderRadius: 2 }}
              >
                Order Lab Test
              </Button>
            )}
          </Box>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* ── summary stats ── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Total',       value: counts.total,       color: NAVY,      bg: '#fff' },
            { label: 'Ordered',     value: counts.ordered,     color: '#1565C0', bg: '#E3F2FD' },
            { label: 'In Progress', value: counts.in_progress, color: '#E65100', bg: '#FFF3E0' },
            { label: 'Completed',   value: counts.completed,   color: '#2E7D32', bg: '#E8F5E9' },
          ].map((s) => (
            <Grid item xs={6} sm={3} key={s.label}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid #E8EDF2', bgcolor: s.bg, textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: s.color }}>{s.value}</Typography>
                <Typography variant="caption" sx={{ color: GRAY }}>{s.label}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {/* ── filters ── */}
        <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E8EDF2', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <FilterIcon sx={{ color: GRAY }} />
          <TextField
            size="small"
            placeholder="Search test name, patient, result, diagnostic center…"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            sx={{ minWidth: { xs: 'unset', sm: 240 }, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: GRAY }} /></InputAdornment> }}
          />
          <TextField
            select size="small" label="Status" value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)} sx={{ minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <MenuItem key={k} value={k}>{v.label}</MenuItem>
            ))}
          </TextField>
          {(filterStatus || filterSearch) && (
            <Button size="small" onClick={() => { setFilterStatus(''); setFilterSearch(''); }}>
              Clear
            </Button>
          )}
        </Paper>

        {/* ── content ── */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: PURPLE }} />
          </Box>
        ) : displayed.length === 0 ? (
          <Paper elevation={0} sx={{ p: 6, borderRadius: 3, border: '1px solid #E8EDF2', textAlign: 'center' }}>
            <ScienceIcon sx={{ fontSize: 56, color: '#E0E0E0', mb: 2 }} />
            <Typography variant="h6" sx={{ color: GRAY, mb: 1 }}>No lab tests found</Typography>
            <Typography variant="body2" sx={{ color: GRAY }}>
              {isProvider ? 'Use "Order Lab Test" to create a new test order.' : 'Your lab results will appear here once ordered by your doctor.'}
            </Typography>
          </Paper>
        ) : isProvider ? (
          /* ──────── PROVIDER TABLE VIEW ──────── */
          <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8EDF2' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: TEAL_LIGHT }}>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Test Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Patient</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Appt #</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Diagnostic Center</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Visit Date</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Result</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Units</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY }}>Normal Range</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: NAVY, textAlign: 'right' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {displayed.map((lab) => (
                  <TableRow key={lab.id} hover>
                    <TableCell sx={{ fontWeight: 600, color: NAVY }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ScienceIcon sx={{ fontSize: 16, color: PURPLE }} />
                        {lab.name}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.patient_name || lab.patient_id}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.appointment_number || (lab.appointment_id ? `#${lab.appointment_id}` : '—')}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.assigned_lab_provider_name || '—'}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.visit_date ? new Date(lab.visit_date).toLocaleDateString() : '—'}</TableCell>
                    <TableCell>{statusChip(lab.status)}</TableCell>
                    <TableCell sx={{ color: lab.result ? NAVY : GRAY }}>{lab.result || '—'}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.units || '—'}</TableCell>
                    <TableCell sx={{ color: GRAY }}>{lab.normal_range || '—'}</TableCell>
                    <TableCell sx={{ textAlign: 'right' }}>
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Enter / Update Result">
                          <IconButton size="small" onClick={() => openResult(lab)} sx={{ color: TEAL }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => setDeleteTarget(lab)} sx={{ color: '#c62828' }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          /* ──────── PATIENT CARD VIEW ──────── */
          <Grid container spacing={2}>
            {displayed.map((lab) => (
              <Grid item xs={12} sm={6} md={4} key={lab.id}>
                <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8EDF2', height: '100%' }}>
                  <CardContent>
                    {/* header */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ScienceIcon sx={{ color: PURPLE, fontSize: 20 }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY }}>{lab.name}</Typography>
                      </Box>
                      {statusChip(lab.status)}
                    </Box>

                    <Divider sx={{ mb: 1.5 }} />

                    {/* result */}
                    {lab.result ? (
                      <Box sx={{ bgcolor: '#F8F9FA', borderRadius: 2, p: 1.5, mb: 1.5 }}>
                        <Typography variant="body2" sx={{ color: GRAY, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>Result</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
                          <Typography variant="h6" sx={{ fontWeight: 800, color: NAVY }}>{lab.result}</Typography>
                          {lab.units && <Typography variant="caption" sx={{ color: GRAY }}>{lab.units}</Typography>}
                        </Box>
                        {lab.normal_range && (
                          <Typography variant="caption" sx={{ color: GRAY }}>
                            Normal: {lab.normal_range}
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Box sx={{ bgcolor: '#FFF8E1', borderRadius: 2, p: 1.5, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PendingIcon sx={{ fontSize: 18, color: '#F9A825' }} />
                        <Typography variant="body2" sx={{ color: '#795548' }}>Result pending</Typography>
                      </Box>
                    )}

                    {/* meta */}
                    <Stack spacing={0.5}>
                      {lab.visit_date && (
                        <Typography variant="caption" sx={{ color: GRAY }}>
                          Date: {new Date(lab.visit_date).toLocaleDateString()}
                        </Typography>
                      )}
                      {lab.notes && (
                        <Typography variant="caption" sx={{ color: GRAY, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          Notes: {lab.notes}
                        </Typography>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>

      {/* ═══════════════ ORDER LAB TEST DIALOG ═══════════════ */}
      <Dialog open={orderOpen} onClose={() => { setOrderOpen(false); setOrderErrors({}); }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScienceIcon sx={{ color: PURPLE }} />
            Order Lab Test
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          {orderErrors.submit && <Alert severity="error" sx={{ mb: 2 }}>{orderErrors.submit}</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                required fullWidth size="small"
                label="Patient ID (numeric)"
                name="patientId"
                type="number"
                value={orderForm.patientId}
                onChange={handleOrderChange}
                error={!!orderErrors.patientId}
                helperText={orderErrors.patientId}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth size="small" type="date"
                label="Visit Date"
                name="visitDate"
                value={orderForm.visitDate}
                onChange={handleOrderChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                required fullWidth select size="small"
                label="Test Name"
                name="name"
                value={COMMON_TESTS.includes(orderForm.name) ? orderForm.name : (orderForm.name ? 'Other' : '')}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== 'Other') setOrderForm((p) => ({ ...p, name: val }));
                  else setOrderForm((p) => ({ ...p, name: '' }));
                }}
                error={!!orderErrors.name}
                helperText={orderErrors.name}
              >
                {COMMON_TESTS.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            {/* free-text name if "Other" or non-standard */}
            {(!COMMON_TESTS.slice(0, -1).includes(orderForm.name)) && (
              <Grid item xs={12}>
                <TextField
                  fullWidth size="small"
                  label="Custom Test Name"
                  name="name"
                  value={orderForm.name}
                  onChange={handleOrderChange}
                  error={!!orderErrors.name}
                  placeholder="Enter test name"
                />
              </Grid>
            )}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth select size="small"
                label="Initial Status"
                name="status"
                value={orderForm.status}
                onChange={handleOrderChange}
              >
                <MenuItem value="ordered">Ordered</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth multiline rows={2} size="small"
                label="Notes (optional)"
                name="notes"
                value={orderForm.notes}
                onChange={handleOrderChange}
                placeholder="Clinical indication, urgency, special instructions…"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setOrderOpen(false); setOrderErrors({}); }}>Cancel</Button>
          <Button
            variant="contained" onClick={handleOrderSubmit} disabled={orderSaving}
            sx={{ bgcolor: PURPLE, '&:hover': { bgcolor: '#4A148C' } }}
          >
            {orderSaving ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Create Order'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══════════════ ENTER RESULT DIALOG ═══════════════ */}
      <Dialog open={resultOpen} onClose={() => setResultOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
          Enter / Update Result
          {resultTarget && (
            <Typography variant="body2" sx={{ color: GRAY, fontWeight: 400 }}>{resultTarget.name}</Typography>
          )}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth size="small"
                label="Result Value"
                name="result"
                value={resultForm.result}
                onChange={handleResultChange}
                placeholder="e.g. 120, Positive, Normal"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth size="small"
                label="Units"
                name="units"
                value={resultForm.units}
                onChange={handleResultChange}
                placeholder="mg/dL"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth size="small"
                label="Normal Range"
                name="normalRange"
                value={resultForm.normalRange}
                onChange={handleResultChange}
                placeholder="70–100"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth select size="small"
                label="Status"
                name="status"
                value={resultForm.status}
                onChange={handleResultChange}
              >
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <MenuItem key={k} value={k}>{v.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth multiline rows={2} size="small"
                label="Notes"
                name="notes"
                value={resultForm.notes}
                onChange={handleResultChange}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResultOpen(false)}>Cancel</Button>
          <Button
            variant="contained" onClick={handleResultSubmit} disabled={resultSaving}
            sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#004D40' } }}
          >
            {resultSaving ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Save Result'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══════════════ DELETE CONFIRM DIALOG ═══════════════ */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700, color: '#c62828' }}>Delete Lab Test?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the test <strong>{deleteTarget?.name}</strong>?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            variant="contained" color="error" onClick={handleDelete} disabled={deleteLoading}
          >
            {deleteLoading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
