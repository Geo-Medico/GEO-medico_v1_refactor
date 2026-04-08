import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Container, Typography, Grid, Paper, Button, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, IconButton, Tooltip, CircularProgress, Alert,
  Divider, Stack, Card, CardContent, Tabs, Tab, InputAdornment, Badge,
} from '@mui/material';
import {
  Science as ScienceIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  HourglassEmpty as PendingIcon,
  Assignment as AssignIcon,
  Search as SearchIcon,
  Business as BusinessIcon,
  FilterList as FilterIcon,
  NotificationsActive as BroadcastIcon,
  CheckCircleOutline as AcceptIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// ── colours ─────────────────────────────────────────────────────────────────
const TEAL       = '#00796B';
const TEAL_LIGHT = '#E0F2F1';
const NAVY       = '#1A2332';
const BG         = '#F7F9FC';

// ── status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  ordered:     { label: 'Ordered',     color: '#1565C0', bg: '#E3F2FD' },
  in_progress: { label: 'In Progress', color: '#E65100', bg: '#FFF3E0' },
  completed:   { label: 'Completed',   color: '#2E7D32', bg: '#E8F5E9' },
  delivered:   { label: 'Delivered',   color: '#00796B', bg: '#E0F2F1' },
  resulted:    { label: 'Resulted',    color: '#6A1B9A', bg: '#F3E5F5' },
  reviewed:    { label: 'Reviewed',    color: '#37474F', bg: '#ECEFF1' },
};

const statusChip = (status) => {
  const cfg = STATUS_CONFIG[status] || { label: status, color: '#6B7A8D', bg: '#F5F5F5' };
  return (
    <Chip
      label={cfg.label}
      size="small"
      sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.7rem' }}
    />
  );
};

const EMPTY_RESULT = {
  result: '',
  units: '',
  normalRange: '',
  status: 'resulted',
  notes: '',
};

const STATUS_ORDER = ['ordered', 'in_progress', 'completed', 'delivered', 'resulted', 'reviewed'];

export default function LabPortal() {
  const { user } = useAuth();

  // ── lab provider state ──────────────────────────────────────────────────
  const [labProvider, setLabProvider]     = useState(null);
  const [providerLoading, setProviderLoading] = useState(true);
  const [providerError, setProviderError] = useState('');

  // ── data state ──────────────────────────────────────────────────────────
  const [allLabs, setAllLabs]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  // ── filter / tab state ──────────────────────────────────────────────────
  const [tab, setTab]       = useState(0); // 0=pending / 1=all
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // ── result dialog state ─────────────────────────────────────────────────
  const [resultOpen, setResultOpen]   = useState(false);
  const [currentLab, setCurrentLab]   = useState(null);
  const [resultForm, setResultForm]   = useState(EMPTY_RESULT);
  const [saving, setSaving]           = useState(false);
  const [saveError, setSaveError]     = useState('');

  // ── incoming broadcast requests state ────────────────────────────────────
  const [labRequests, setLabRequests]       = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [acceptingId, setAcceptingId]       = useState(null);
  const [acceptFeedback, setAcceptFeedback] = useState({ id: null, type: '', message: '' });
  const pollRef = useRef(null);

  // ── Step 1: find or create the lab's provider record ─────────────────────
  useEffect(() => {
    if (!user?.email) return;
    (async () => {
      setProviderLoading(true);
      try {
        const res = await api.get('/providers', { params: { type: 'lab', limit: 100 } });
        const providers = res.data?.providers || res.data || [];
        const match = providers.find(
          (p) =>
            p.email?.toLowerCase() === user.email?.toLowerCase() ||
            p.name?.toLowerCase().includes((user.firstName || '').toLowerCase())
        );
        if (match) {
          // If the provider record was created before admin approved the user,
          // flip is_verified to true now (user can only be here if approved).
          if (!match.is_verified) {
            try {
              await api.put(`/providers/${match.id}`, { isVerified: true, is_active: true });
              setLabProvider({ ...match, is_verified: true });
            } catch (_) {
              setLabProvider(match);
            }
          } else {
            setLabProvider(match);
          }
        } else {
          // auto-create provider record for this lab user.
          // User is already approved (login blocks pending accounts), so mark verified.
          const create = await api.post('/providers', {
            name: user.firstName || user.email,
            type: 'lab',
            email: user.email,
            phone: user.phone || '',
            is_verified: true,
            is_active: true,
          });
          setLabProvider(create.data?.provider || create.data);
        }
      } catch (e) {
        setProviderError('Could not load lab profile. Some features may be limited.');
      } finally {
        setProviderLoading(false);
      }
    })();
  }, [user]);

  // ── Step 2: load all lab orders assigned to this lab ────────────────────
  const loadLabs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Once the lab provider record is known, filter by assignedLabProviderId so
      // each lab only sees the orders routed to them.
      const params = {};
      if (labProvider?.id) params.assignedLabProviderId = labProvider.id;
      const res = await api.get('/labs', { params });
      setAllLabs(res.data?.records || []);
    } catch (e) {
      setError('Failed to load lab orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [labProvider]);

  useEffect(() => {
    // Only load lab orders once we have a verified provider record.
    // Without labProvider?.id the query would have no assignedLabProviderId filter
    // and would return every lab order in the system.
    if (!providerLoading && labProvider?.id) loadLabs();
    if (!providerLoading && !labProvider) setError('Lab provider profile not found. Please contact the administrator.');
  }, [loadLabs, providerLoading, labProvider]);

  // ── Step 3: real-time incoming broadcast lab requests via SSE ───────────
  const loadLabRequests = useCallback(async () => {
    if (!labProvider?.id) return;
    setRequestsLoading(true);
    try {
      const res = await api.get('/lab-requests/pending');
      setLabRequests(res.data?.requests || []);
    } catch (e) {
      // Silently ignore — don't disrupt the rest of the portal
    } finally {
      setRequestsLoading(false);
    }
  }, [labProvider]);

  useEffect(() => {
    if (!labProvider?.id) return;

    // Initial fetch so the list is populated immediately
    loadLabRequests();

    const token = localStorage.getItem('token') || '';
    const es = new EventSource(`/api/lab-requests/stream?token=${encodeURIComponent(token)}`);

    es.addEventListener('new_request', (e) => {
      try {
        const { request } = JSON.parse(e.data);
        setLabRequests((prev) => {
          // Deduplicate in case an initial HTTP fetch already added it
          if (prev.find((r) => r.id === request.id)) return prev;
          return [request, ...prev];
        });
      } catch (_) {}
    });

    es.addEventListener('request_accepted', (e) => {
      try {
        const { requestId } = JSON.parse(e.data);
        // Instantly remove from all lab portals — including the one that accepted it
        setLabRequests((prev) => prev.filter((r) => r.id !== requestId));
      } catch (_) {}
    });

    es.onerror = () => {
      // SSE connection lost — fall back to 5 s polling as a safety net
      es.close();
      pollRef.current = setInterval(loadLabRequests, 5000);
    };

    return () => {
      es.close();
      clearInterval(pollRef.current);
    };
  }, [labProvider?.id, loadLabRequests]);

  const handleAcceptRequest = async (requestId) => {
    if (!labProvider?.id) return;
    setAcceptingId(requestId);
    setAcceptFeedback({ id: null, type: '', message: '' });
    try {
      await api.post(`/lab-requests/${requestId}/accept`, { labProviderId: labProvider.id });
      setAcceptFeedback({ id: requestId, type: 'success', message: 'Accepted! The test has been assigned to your lab.' });
      // Remove from pending list immediately
      setLabRequests((prev) => prev.filter((r) => r.id !== requestId));
      // Refresh lab orders so the new entry shows in the queue
      loadLabs();
    } catch (err) {
      if (err.response?.status === 409) {
        setAcceptFeedback({ id: requestId, type: 'warning', message: 'Already claimed by another lab.' });
        setLabRequests((prev) => prev.filter((r) => r.id !== requestId));
      } else {
        setAcceptFeedback({ id: requestId, type: 'error', message: 'Failed to accept. Please try again.' });
      }
    } finally {
      setAcceptingId(null);
    }
  };

  // ── derived data ─────────────────────────────────────────────────────────
  const pendingStatuses = new Set(['ordered', 'in_progress']);
  const pendingLabs = allLabs.filter((l) => pendingStatuses.has(l.status));

  const applyFilters = (list) => {
    let out = list;
    if (statusFilter) out = out.filter((l) => l.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(
        (l) =>
          l.name?.toLowerCase().includes(q) ||
          (l.patient_name || '').toLowerCase().includes(q) ||
          String(l.patient_id).includes(q) ||
          String(l.id).includes(q) ||
          l.notes?.toLowerCase().includes(q)
      );
    }
    return out;
  };

  const displayList = applyFilters(tab === 0 ? pendingLabs : allLabs);

  // Group tests by appointment_id so the lab sees exactly what was ordered
  // per appointment visit, in the order they were created.
  const groupedByAppointment = displayList.reduce((acc, lab) => {
    const key = lab.appointment_id != null ? String(lab.appointment_id) : '__unlinked__';
    if (!acc[key]) acc[key] = [];
    acc[key].push(lab);
    return acc;
  }, {});
  // Preserve insertion order (JS object keys preserve insertion order for string keys)
  const appointmentGroups = Object.entries(groupedByAppointment);

  // ── metrics ──────────────────────────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);
  const DONE_STATUSES = new Set(['completed', 'delivered', 'resulted', 'reviewed']);
  const metrics = {
    total:        allLabs.length,
    pending:      pendingLabs.length,
    resulted:     allLabs.filter((l) => DONE_STATUSES.has(l.status)).length,
    todayResulted: allLabs.filter(
      (l) => DONE_STATUSES.has(l.status) &&
             (l.updated_at || l.created_at || '').slice(0, 10) === today
    ).length,
  };

  // ── result dialog handlers ────────────────────────────────────────────────
  const openResultDialog = (lab) => {
    setCurrentLab(lab);
    setResultForm({
      result:      lab.result      || '',
      units:       lab.units       || '',
      normalRange: lab.normalRange || lab.normal_range || '',
      status:      lab.status === 'ordered' ? 'in_progress' : lab.status,
      notes:       lab.notes       || '',
    });
    setSaveError('');
    setResultOpen(true);
  };

  const handleResultChange = (e) => {
    setResultForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSaveResult = async () => {
    if (!currentLab) return;
    setSaving(true);
    setSaveError('');
    try {
      await api.put(`/labs/${currentLab.id}`, {
        result:      resultForm.result,
        units:       resultForm.units,
        normalRange: resultForm.normalRange,
        status:      resultForm.status,
        notes:       resultForm.notes,
      });
      setResultOpen(false);
      loadLabs();
    } catch (e) {
      setSaveError(e.response?.data?.error || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── render ────────────────────────────────────────────────────────────────
  if (providerLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress sx={{ color: TEAL }} />
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh', pb: 6 }}>
      {/* ── Header ── */}
      <Box sx={{ bgcolor: NAVY, color: 'white', py: 3, px: { xs: 2, md: 4 } }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <ScienceIcon sx={{ fontSize: 36, color: '#4DD0E1' }} />
          <Box>
            <Typography variant="h5" fontWeight={700}>
              Lab Portal
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              {labProvider?.name || user?.firstName || user?.email} — Diagnostic Management
            </Typography>
          </Box>
          <Box flexGrow={1} />
          <Tooltip title="Refresh">
            <IconButton onClick={loadLabs} sx={{ color: 'white' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ mt: 3 }}>
        {providerError && (
          <Alert severity="warning" sx={{ mb: 2 }}>{providerError}</Alert>
        )}

        {/* ── Metrics ── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Total Orders',       value: metrics.total,        icon: <AssignIcon />,       color: NAVY },
            { label: 'Pending / In-Progress', value: metrics.pending,   icon: <PendingIcon />,      color: '#E65100' },
            { label: 'Completed / Reviewed',    value: metrics.resulted,   icon: <CheckCircleIcon />,  color: '#2E7D32' },
            { label: "Resulted Today",        value: metrics.todayResulted, icon: <ScienceIcon />,  color: TEAL },
          ].map((m) => (
            <Grid item xs={6} md={3} key={m.label}>
              <Card elevation={2}>
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: '12px !important' }}>
                  <Box sx={{ color: m.color }}>{m.icon}</Box>
                  <Box>
                    <Typography variant="h5" fontWeight={700} color={m.color}>{m.value}</Typography>
                    <Typography variant="caption" color="text.secondary">{m.label}</Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* ── Lab Provider Info ── */}
        {labProvider && (
          <Paper elevation={1} sx={{ p: 2, mb: 3, display: 'flex', alignItems: 'center', gap: 2, bgcolor: TEAL_LIGHT }}>
            <BusinessIcon sx={{ color: TEAL }} />
            <Box>
              <Typography variant="subtitle1" fontWeight={700} color={TEAL}>{labProvider.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {[labProvider.specialization, labProvider.city, labProvider.phone].filter(Boolean).join(' · ')}
                {labProvider.license_number && ` · Lic: ${labProvider.license_number}`}
              </Typography>
            </Box>
            <Chip
              label={labProvider.is_verified ? 'Verified' : 'Pending Verification'}
              size="small"
              color={labProvider.is_verified ? 'success' : 'warning'}
              sx={{ ml: 'auto' }}
            />
          </Paper>
        )}

        {/* ── Filters row ── */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            size="small"
            placeholder="Search by test name, patient name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: 'unset', sm: 260 }, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          />
          <TextField
            size="small"
            select
            label="Status filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: { xs: 'unset', sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><FilterIcon fontSize="small" /></InputAdornment> }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {STATUS_ORDER.map((s) => (
              <MenuItem key={s} value={s}>{STATUS_CONFIG[s]?.label || s}</MenuItem>
            ))}
          </TextField>
        </Stack>

        {/* ── Tabs ── */}
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ mb: 2, borderBottom: `2px solid ${TEAL_LIGHT}` }}
          TabIndicatorProps={{ style: { backgroundColor: TEAL } }}
        >
          <Tab label={`Pending Queue (${pendingLabs.length})`} sx={{ fontWeight: 700 }} />
          <Tab label={`All Orders (${allLabs.length})`} sx={{ fontWeight: 700 }} />
          <Tab
            label={
              <Badge badgeContent={labRequests.length} color="error" max={99}>
                <Box sx={{ pr: labRequests.length > 0 ? 1.5 : 0 }}>
                  Incoming Requests
                </Box>
              </Badge>
            }
            sx={{ fontWeight: 700 }}
          />
        </Tabs>

        {/* ── Error ── */}
        {error && tab !== 2 && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* ── Incoming Requests panel (tab 2) ── */}
        {tab === 2 && (
          <Box>
            {acceptFeedback.message && (
              <Alert severity={acceptFeedback.type} sx={{ mb: 2 }} onClose={() => setAcceptFeedback({ id: null, type: '', message: '' })}>
                {acceptFeedback.message}
              </Alert>
            )}
            {requestsLoading && labRequests.length === 0 ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <CircularProgress sx={{ color: TEAL }} />
              </Box>
            ) : labRequests.length === 0 ? (
              <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: 'white', borderRadius: 3 }}>
                <BroadcastIcon sx={{ fontSize: 56, color: '#ccc', mb: 1 }} />
                <Typography variant="h6" color="text.secondary">
                  No incoming requests right now.
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  New requests appear instantly — no refresh needed.
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={2}>
                {labRequests.map((req) => (
                  <Paper key={req.id} elevation={2} sx={{ borderRadius: 3, overflow: 'hidden' }}>
                    <Box
                      sx={{
                        bgcolor: '#E65100',
                        color: 'white',
                        px: 2.5,
                        py: 1.25,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        flexWrap: 'wrap',
                      }}
                    >
                      <BroadcastIcon sx={{ fontSize: 20, opacity: 0.9 }} />
                      <Typography variant="subtitle2" fontWeight={700}>
                        Broadcast Request #{req.id}
                      </Typography>
                      {req.appointment_number && (
                        <Chip
                          label={`Appt #${req.appointment_number}`}
                          size="small"
                          sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600 }}
                        />
                      )}
                      <Chip
                        label="OPEN — First to accept wins"
                        size="small"
                        sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 700, ml: 'auto' }}
                      />
                    </Box>
                    <Box sx={{ p: 2.5 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                        <Box flexGrow={1}>
                          <Typography variant="h6" fontWeight={700} color={NAVY}>
                            {req.test_name}
                          </Typography>
                          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 0.5 }}>
                            <Typography variant="body2" color="text.secondary">
                              Patient: <strong>{req.patient_name || `ID ${req.patient_id}`}</strong>
                            </Typography>
                            {req.visit_date && (
                              <Typography variant="body2" color="text.secondary">
                                · Visit: <strong>{String(req.visit_date).slice(0, 10)}</strong>
                              </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                              · Requested: <strong>{new Date(req.created_at).toLocaleString()}</strong>
                            </Typography>
                          </Stack>
                          {req.notes && (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                              Notes: {req.notes}
                            </Typography>
                          )}
                        </Box>
                        <Button
                          variant="contained"
                          size="large"
                          startIcon={acceptingId === req.id ? <CircularProgress size={16} color="inherit" /> : <AcceptIcon />}
                          disabled={!!acceptingId}
                          onClick={() => handleAcceptRequest(req.id)}
                          sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695C' }, minWidth: 140, fontWeight: 700 }}
                        >
                          {acceptingId === req.id ? 'Accepting…' : 'Accept'}
                        </Button>
                      </Stack>
                    </Box>
                  </Paper>
                ))}
              </Stack>
            )}
          </Box>
        )}

        {/* ── Table (grouped by appointment) — tabs 0 & 1 ── */}
        {tab !== 2 && (loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress sx={{ color: TEAL }} />
          </Box>
        ) : displayList.length === 0 ? (
          <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: 'white', borderRadius: 3 }}>
            <ScienceIcon sx={{ fontSize: 56, color: '#ccc', mb: 1 }} />
            <Typography variant="h6" color="text.secondary">
              {tab === 0 ? 'No pending orders — all caught up!' : 'No orders found.'}
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={3}>
            {appointmentGroups.map(([apptKey, labs]) => {
              const isUnlinked = apptKey === '__unlinked__';
              // Use the first lab in the group for visit metadata
              const sample = labs[0];
              const visitDate = sample?.visit_date ? sample.visit_date.slice(0, 10) : null;
              const patientId = sample?.patient_id;
              const patientName = sample?.patient_name;

              return (
                <Paper key={apptKey} elevation={2} sx={{ borderRadius: 3, overflow: 'hidden' }}>
                  {/* ── Appointment group header ── */}
                  <Box
                    sx={{
                      bgcolor: isUnlinked ? '#546E7A' : NAVY,
                      color: 'white',
                      px: 2.5,
                      py: 1.25,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      flexWrap: 'wrap',
                    }}
                  >
                    <AssignIcon sx={{ fontSize: 20, opacity: 0.85 }} />
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mr: 1 }}>
                      {isUnlinked ? 'Tests (no appointment linked)' : `Appointment #${apptKey}`}
                    </Typography>
                    {visitDate && (
                      <Chip
                        label={`Visit: ${visitDate}`}
                        size="small"
                        sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 600 }}
                      />
                    )}
                    {(patientName || patientId) && (
                      <Chip
                        label={patientName ? `Patient: ${patientName}` : `Patient ID: ${patientId}`}
                        size="small"
                        sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: 'white' }}
                      />
                    )}
                    <Chip
                      label={`${labs.length} test${labs.length !== 1 ? 's' : ''} ordered`}
                      size="small"
                      sx={{ bgcolor: 'rgba(77,208,225,0.25)', color: '#4DD0E1', fontWeight: 700, ml: 'auto' }}
                    />
                  </Box>

                  {/* ── Tests table for this appointment ── */}
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#F5F5F5' }}>
                        {['#', 'Test Name', 'Status', 'Result', 'Units', 'Normal Range', 'Notes', 'Action'].map((h) => (
                          <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#555', whiteSpace: 'nowrap' }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {labs.map((lab, idx) => (
                        <TableRow
                          key={lab.id}
                          hover
                          sx={{ bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}
                        >
                          <TableCell sx={{ color: '#888', fontFamily: 'monospace', fontSize: '0.75rem' }}>#{lab.id}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{lab.name}</TableCell>
                          <TableCell>{statusChip(lab.status)}</TableCell>
                          <TableCell sx={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {lab.result || <span style={{ color: '#bbb' }}>—</span>}
                          </TableCell>
                          <TableCell>{lab.units || '—'}</TableCell>
                          <TableCell>{lab.normalRange || lab.normal_range || '—'}</TableCell>
                          <TableCell sx={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {lab.notes || '—'}
                          </TableCell>
                          <TableCell>
                            <Tooltip title="Enter / Update Result">
                              <IconButton size="small" onClick={() => openResultDialog(lab)} sx={{ color: TEAL }}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              );
            })}
          </Stack>
        ))}
      </Container>

      {/* ── Result Entry Dialog ── */}
      <Dialog open={resultOpen} onClose={() => setResultOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: NAVY, color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <ScienceIcon sx={{ color: '#4DD0E1' }} />
          Enter Result — {currentLab?.name}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {saveError && <Alert severity="error" sx={{ mb: 2 }}>{saveError}</Alert>}
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Patient: <strong>{currentLab?.patient_name || currentLab?.patient_id}</strong>
              {currentLab?.visit_date && <> · Visit: <strong>{currentLab.visit_date.slice(0, 10)}</strong></>}
            </Typography>
            <TextField
              label="Result"
              name="result"
              value={resultForm.result}
              onChange={handleResultChange}
              fullWidth
              multiline
              rows={3}
              placeholder="Enter test result value or interpretation"
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Units"
                name="units"
                value={resultForm.units}
                onChange={handleResultChange}
                fullWidth
                placeholder="e.g. mg/dL, g/L"
              />
              <TextField
                label="Normal Range"
                name="normalRange"
                value={resultForm.normalRange}
                onChange={handleResultChange}
                fullWidth
                placeholder="e.g. 70–100"
              />
            </Stack>
            <TextField
              label="Update Status"
              name="status"
              value={resultForm.status}
              onChange={handleResultChange}
              select
              fullWidth
            >
              {STATUS_ORDER.map((s) => (
                <MenuItem key={s} value={s}>{STATUS_CONFIG[s]?.label || s}</MenuItem>
              ))}
            </TextField>
            <TextField
              label="Notes / Comments"
              name="notes"
              value={resultForm.notes}
              onChange={handleResultChange}
              fullWidth
              multiline
              rows={2}
              placeholder="Any additional notes for the ordering doctor"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResultOpen(false)} disabled={saving}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveResult}
            disabled={saving || !resultForm.result.trim()}
            sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00695C' } }}
          >
            {saving ? <CircularProgress size={18} /> : 'Save Result'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
