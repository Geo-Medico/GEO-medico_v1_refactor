import React, { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Card, CardContent, Chip, CircularProgress,
  Container, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Grid, IconButton, InputAdornment, MenuItem, Paper,
  Tab, Table, TableBody, TableCell, TableHead, TableRow,
  Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import EditIcon from '@mui/icons-material/Edit';
import LockResetIcon from '@mui/icons-material/LockReset';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ContactMailIcon from '@mui/icons-material/ContactMail';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import api from '../utils/api';
import { useTranslation } from 'react-i18next';
import CountryStateCitySelect from '../components/CountryStateCitySelect';

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, color }) {
  return (
    <Card sx={{ height: '100%', borderLeft: `4px solid ${color}` }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ color, fontSize: 40, display: 'flex' }}>{icon}</Box>
        <Box>
          <Typography variant="h4" fontWeight={700} sx={{ color }}>
            {value ?? <CircularProgress size={24} />}
          </Typography>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

// ─── Edit Dialog (generic) ────────────────────────────────────────────────────
function EditDialog({ open, onClose, title, fields, initialValues, onSave, saving }) {
  const { t } = useTranslation();
  const [values, setValues] = useState(initialValues || {});
  useEffect(() => { setValues(initialValues || {}); }, [initialValues, open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {title}
        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          {fields.map((f) => {
            if (f.type === 'location') {
              return (
                <Grid item xs={12} key="location">
                  <CountryStateCitySelect
                    country={values.country || ''}
                    state={values.state || ''}
                    city={values.city || ''}
                    onChange={(update) => setValues((v) => ({ ...v, ...update }))}
                  />
                </Grid>
              );
            }
            return (
              <Grid item xs={f.xs || 12} key={f.key}>
                <TextField
                  label={f.label}
                  fullWidth
                  size="small"
                  type={f.type || 'text'}
                  value={values[f.key] ?? ''}
                  placeholder={f.placeholder || ''}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  inputProps={f.inputProps}
                />
              </Grid>
            );
          })}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
          disabled={saving}
          onClick={() => onSave(values)}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Reset Password Dialog ────────────────────────────────────────────────────
function ResetPasswordDialog({ open, onClose, target, onReset }) {
  const { t } = useTranslation();
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    if (pw.length < 8) { setError(t('geoAdmin.edit.pwdMin8')); return; }
    setSaving(true);
    setError('');
    try {
      await api.post(`/geo-admin/hospitals/${target?.userId}/reset-password`, { newPassword: pw });
      onReset();
      setPw(''); onClose();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to reset password');
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Reset Password — {target?.name}</DialogTitle>
      <DialogContent dividers>
        {error && <Typography color="error" variant="caption" sx={{ display: 'block', mb: 1 }}>{error}</Typography>}
        <TextField
          label={t('geoAdmin.edit.newPassword')}
          fullWidth size="small"
          type={show ? 'text' : 'password'}
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShow((s) => !s)}>
                  {show ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button>
        <Button variant="contained" color="warning" disabled={saving || pw.length < 8} onClick={handleReset}
          startIcon={saving ? <CircularProgress size={16} /> : <LockResetIcon />}>
          {t('geoAdmin.edit.reset')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function GeoAdmin() {
  const { t } = useTranslation();
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [demoRequests, setDemoRequests] = useState([]);
  const [loading, setLoading] = useState({ stats: true, hospitals: false, doctors: false, demos: false });
  const [editHospital, setEditHospital] = useState(null);  // { provider }
  const [editDoctor, setEditDoctor] = useState(null);      // { provider }
  const [resetTarget, setResetTarget] = useState(null);    // { userId, name }
  const [savingEdit, setSavingEdit] = useState(false);
  const [snack, setSnack] = useState('');

  const notify = (msg) => { setSnack(msg); setTimeout(() => setSnack(''), 3500); };

  // Load platform stats
  const loadStats = useCallback(async () => {
    setLoading((l) => ({ ...l, stats: true }));
    try {
      const res = await api.get('/geo-admin/stats');
      setStats(res.data);
    } catch (e) {
      console.error('Stats load failed', e);
    } finally {
      setLoading((l) => ({ ...l, stats: false }));
    }
  }, []);

  const loadHospitals = useCallback(async () => {
    setLoading((l) => ({ ...l, hospitals: true }));
    try {
      const res = await api.get('/geo-admin/hospitals');
      setHospitals(res.data?.hospitals || []);
    } catch (e) { console.error(e); }
    finally { setLoading((l) => ({ ...l, hospitals: false })); }
  }, []);

  const loadDoctors = useCallback(async () => {
    setLoading((l) => ({ ...l, doctors: true }));
    try {
      const res = await api.get('/geo-admin/doctors');
      setDoctors(res.data?.doctors || []);
    } catch (e) { console.error(e); }
    finally { setLoading((l) => ({ ...l, doctors: false })); }
  }, []);

  const loadDemoRequests = useCallback(async () => {
    setLoading((l) => ({ ...l, demos: true }));
    try {
      const res = await api.get('/demo-requests');
      setDemoRequests(res.data?.requests || []);
    } catch (e) { console.error(e); }
    finally { setLoading((l) => ({ ...l, demos: false })); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { if (tab === 1) loadHospitals(); }, [tab, loadHospitals]);
  useEffect(() => { if (tab === 2) loadDoctors(); }, [tab, loadDoctors]);
  useEffect(() => { if (tab === 3) loadDemoRequests(); }, [tab, loadDemoRequests]);

  // Save hospital edit
  const handleSaveHospital = async (values) => {
    setSavingEdit(true);
    try {
      await api.put(`/geo-admin/hospitals/${editHospital.id}`, values);
      setEditHospital(null);
      notify('Hospital updated successfully');
      loadHospitals();
    } catch (e) {
      notify(e.response?.data?.error || 'Failed to update hospital');
    } finally { setSavingEdit(false); }
  };

  // Save doctor edit
  const handleSaveDoctor = async (values) => {
    setSavingEdit(true);
    try {
      await api.put(`/geo-admin/doctors/${editDoctor.id}`, values);
      setEditDoctor(null);
      notify('Doctor updated successfully');
      loadDoctors();
    } catch (e) {
      notify(e.response?.data?.error || 'Failed to update doctor');
    } finally { setSavingEdit(false); }
  };

  // Update demo request status
  const handleDemoStatusChange = async (id, status) => {
    try {
      await api.patch(`/demo-requests/${id}/status`, { status });
      setDemoRequests((prev) => prev.map((r) => r.id === id ? { ...r, status } : r));
      notify(`Demo request marked as "${status}"`);
    } catch (e) {
      notify(e.response?.data?.error || 'Failed to update status');
    }
  };

  return (
    <Container maxWidth="xl">
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <LocalHospitalIcon color="primary" sx={{ fontSize: 36 }} />
        <Box>
          <Typography variant="h4" fontWeight={700}>{t('geoAdmin.title')}</Typography>
          <Typography variant="body2" color="text.secondary">{t('geoAdmin.subtitle')}</Typography>
        </Box>
      </Box>

      {/* Snack feedback */}
      {snack && (
        <Paper sx={{ mb: 2, p: 1.5, bgcolor: 'success.light', color: 'success.contrastText' }}>
          <Typography variant="body2">{snack}</Typography>
        </Paper>
      )}

      {/* Stats row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<BusinessIcon fontSize="inherit" />} label={t('geoAdmin.stat.hospitals')}
            value={loading.stats ? undefined : stats?.hospitalsOnboarded} color="#1976d2" />
        </Grid>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<MedicalServicesIcon fontSize="inherit" />} label={t('geoAdmin.stat.doctors')}
            value={loading.stats ? undefined : stats?.doctorsOnboarded} color="#388e3c" />
        </Grid>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<PeopleIcon fontSize="inherit" />} label={t('geoAdmin.stat.patients')}
            value={loading.stats ? undefined : stats?.patientsServed} color="#f57c00" />
        </Grid>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<EventIcon fontSize="inherit" />} label={t('geoAdmin.stat.totalAppt')}
            value={loading.stats ? undefined : stats?.totalAppointments} color="#7b1fa2" />
        </Grid>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<AssignmentTurnedInIcon fontSize="inherit" />} label={t('geoAdmin.stat.apptServed')}
            value={loading.stats ? undefined : stats?.appointmentsServed} color="#00796b" />
        </Grid>
        <Grid item xs={12} sm={6} md={2}>
          <StatCard icon={<ContactMailIcon fontSize="inherit" />} label={t('geoAdmin.stat.demoReqs')}
            value={loading.stats ? undefined : stats?.demoRequestsCount} color="#c62828" />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label={t('geoAdmin.tab.overview')} />
          <Tab label={t('geoAdmin.tab.hospitals')} />
          <Tab label={t('geoAdmin.tab.doctors')} />
          <Tab label={t('geoAdmin.tab.demos')} icon={<ContactMailIcon fontSize="small" />} iconPosition="start" />
        </Tabs>

        {/* Tab 0 — Overview */}
        {tab === 0 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>{t('geoAdmin.overview.summary')}</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>{t('geoAdmin.overview.geoTitle')}</Typography>
                  <Typography variant="body2">
                    {t('geoAdmin.overview.desc')}
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  {stats && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant="body2">🏥 <strong>{stats.hospitalsOnboarded}</strong> hospitals actively onboarded</Typography>
                      <Typography variant="body2">👨‍⚕️ <strong>{stats.doctorsOnboarded}</strong> doctors registered across all hospitals</Typography>
                      <Typography variant="body2">🧑‍🤝‍🧑 <strong>{stats.patientsServed}</strong> patient accounts across the platform</Typography>
                      <Typography variant="body2">📅 <strong>{stats.totalAppointments}</strong> appointments logged (in-person + virtual)</Typography>
                      <Typography variant="body2">✅ <strong>{stats.appointmentsServed}</strong> appointments served / completed</Typography>
                      <Typography variant="body2">📬 <strong>{stats.demoRequestsCount}</strong> demo requests received from prospects</Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>{t('geoAdmin.overview.capabilities')}</Typography>
                  <Box component="ul" sx={{ pl: 2, m: 0 }}>
                    {[
                      'Onboard and manage hospitals',
                      'Edit hospital address, license & registration numbers',
                      'Reset hospital admin passwords',
                      'Edit doctor license, consultation fees & address',
                      'View patients served across all hospitals',
                      'Share patient records across hospitals (with consent)',
                      'Single root user — full authority over all modules',
                    ].map((cap) => (
                      <Typography key={cap} component="li" variant="body2" sx={{ mb: 0.5 }}>{cap}</Typography>
                    ))}
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Tab 1 — Hospitals */}
        {tab === 1 && (
          <Box sx={{ p: 0 }}>
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" variant="outlined" onClick={loadHospitals} disabled={loading.hospitals}>
                {loading.hospitals ? <CircularProgress size={16} /> : t('common.refresh')}
              </Button>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.name')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.email')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.phone')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.address')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.license')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.hospital.col.status')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">{t('geoAdmin.hospital.col.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.hospitals && (
                    <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                  )}
                  {!loading.hospitals && hospitals.length === 0 && (
                    <TableRow><TableCell colSpan={7} align="center">{t('geoAdmin.hospital.none')}</TableCell></TableRow>
                  )}
                  {hospitals.map((h) => (
                    <TableRow key={h.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{h.name}</TableCell>
                      <TableCell>{h.email || '—'}</TableCell>
                      <TableCell>{h.phone || '—'}</TableCell>
                      <TableCell>{[h.address, h.city, h.state, h.country].filter(Boolean).join(', ') || '—'}</TableCell>
                      <TableCell>{h.license_number || '—'}</TableCell>
                      <TableCell>
                        <Chip label={h.is_active ? 'Active' : 'Inactive'} size="small"
                          color={h.is_active ? 'success' : 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit hospital details">
                          <IconButton size="small" onClick={() => setEditHospital(h)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Reset admin password">
                          <IconButton size="small" color="warning"
                            onClick={() => setResetTarget({ userId: h.user_id || h.id, name: h.name })}>
                            <LockResetIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Box>
        )}

        {/* Tab 2 — Doctors */}
        {tab === 2 && (
          <Box sx={{ p: 0 }}>
            <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
              <TextField
                size="small"
                placeholder="Search by name, hospital or specialization…"
                value={doctorSearch}
                onChange={(e) => setDoctorSearch(e.target.value)}
                sx={{ flex: 1, maxWidth: 420 }}
              />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', whiteSpace: 'nowrap' }}>
                {doctors.filter(d => {
                  const q = doctorSearch.toLowerCase();
                  return !q || d.name?.toLowerCase().includes(q) || d.hospital_name?.toLowerCase().includes(q) || d.specialization?.toLowerCase().includes(q);
                }).length} doctors
              </Typography>
              <Button size="small" variant="outlined" onClick={loadDoctors} disabled={loading.doctors}>
                {loading.doctors ? <CircularProgress size={16} /> : t('common.refresh')}
              </Button>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.doctor.col.name')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Hospital / Clinic</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.doctor.col.email')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.doctor.col.specialization')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.doctor.col.fee')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>City / Country</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.doctor.col.status')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">{t('geoAdmin.doctor.col.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.doctors && (
                    <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                  )}
                  {!loading.doctors && doctors.length === 0 && (
                    <TableRow><TableCell colSpan={8} align="center">{t('geoAdmin.doctor.none')}</TableCell></TableRow>
                  )}
                  {doctors
                    .filter((d) => {
                      const q = doctorSearch.toLowerCase();
                      return !q || d.name?.toLowerCase().includes(q) || d.hospital_name?.toLowerCase().includes(q) || d.specialization?.toLowerCase().includes(q);
                    })
                    .map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{d.name}</TableCell>
                      <TableCell sx={{ color: 'primary.main', whiteSpace: 'nowrap' }}>{d.hospital_name || '—'}</TableCell>
                      <TableCell sx={{ fontSize: 12 }}>{d.email || '—'}</TableCell>
                      <TableCell>{d.specialization || '—'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{d.consultation_fee ? `₹${d.consultation_fee}` : '—'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{[d.city, d.country].filter(Boolean).join(', ') || '—'}</TableCell>
                      <TableCell>
                        <Chip label={d.is_active ? 'Active' : 'Inactive'} size="small"
                          color={d.is_active ? 'success' : 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit doctor details">
                          <IconButton size="small" onClick={() => setEditDoctor(d)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Box>
        )}

        {/* Tab 3 — Demo Requests */}
        {tab === 3 && (
          <Box sx={{ p: 0 }}>
            <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="subtitle2" color="text.secondary">
                {demoRequests.length} request{demoRequests.length !== 1 ? 's' : ''} total
              </Typography>
              <Button size="small" variant="outlined" onClick={loadDemoRequests} disabled={loading.demos}>
                {loading.demos ? <CircularProgress size={16} /> : t('common.refresh')}
              </Button>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.name')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.email')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.phone')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.org')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.role')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.message')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.submitted')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{t('geoAdmin.demo.col.status')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.demos && (
                    <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                  )}
                  {!loading.demos && demoRequests.length === 0 && (
                    <TableRow><TableCell colSpan={8} align="center">{t('geoAdmin.demo.none')}</TableCell></TableRow>
                  )}
                  {demoRequests.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.full_name}</TableCell>
                      <TableCell>{r.email}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{r.phone || '—'}</TableCell>
                      <TableCell>{r.organization || '—'}</TableCell>
                      <TableCell>{r.role || '—'}</TableCell>
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography variant="caption" sx={{ display: '-webkit-box', WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {r.message || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {new Date(r.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={r.status}
                          onChange={(e) => handleDemoStatusChange(r.id, e.target.value)}
                          sx={{ minWidth: 150 }}
                        >
                          <MenuItem value="new"><Chip label="New" size="small" color="info" /></MenuItem>
                          <MenuItem value="contacted"><Chip label="Contacted" size="small" color="warning" /></MenuItem>
                          <MenuItem value="demo_scheduled"><Chip label="Demo Scheduled" size="small" color="primary" /></MenuItem>
                          <MenuItem value="closed"><Chip label="Closed" size="small" color="success" /></MenuItem>
                        </TextField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Box>
        )}
      </Paper>

      {/* Edit Hospital Dialog */}
      <EditDialog
        open={!!editHospital}
        onClose={() => setEditHospital(null)}
        title={`Edit Hospital — ${editHospital?.name}`}
        saving={savingEdit}
        initialValues={editHospital ? {
          name: editHospital.name || '',
          address: editHospital.address || '',
          city: editHospital.city || '',
          state: editHospital.state || '',
          country: editHospital.country || '',
          phone: editHospital.phone || '',
          licenseNumber: editHospital.license_number || '',
          registrationNumber: editHospital.registration_number || '',
        } : {}}
        fields={[
          { key: 'name', label: 'Hospital Name' },
          { key: 'licenseNumber', label: 'License Number', xs: 6 },
          { key: 'registrationNumber', label: 'Registration Number', xs: 6 },
          { key: 'address', label: 'Address' },
          { key: 'location', type: 'location' },
          { key: 'phone', label: 'Phone', xs: 6 },
        ]}
        onSave={handleSaveHospital}
      />

      {/* Edit Doctor Dialog */}
      <EditDialog
        open={!!editDoctor}
        onClose={() => setEditDoctor(null)}
        title={`Edit Doctor — ${editDoctor?.name}`}
        saving={savingEdit}
        initialValues={editDoctor ? {
          name: editDoctor.name || '',
          email: editDoctor.email || '',
          specialization: editDoctor.specialization || '',
          licenseNumber: editDoctor.license_number || '',
          consultationFee: editDoctor.consultation_fee || '',
          experienceYears: editDoctor.experience_years || '',
          phone: editDoctor.phone || '',
          address: editDoctor.address || '',
          city: editDoctor.city || '',
          state: editDoctor.state || '',
          country: editDoctor.country || '',
        } : {}}
        fields={[
          { key: 'name', label: 'Full Name', xs: 6 },
          { key: 'email', label: 'Email', xs: 6, type: 'email' },
          { key: 'specialization', label: 'Specialization', xs: 6 },
          { key: 'licenseNumber', label: 'License Number', xs: 6 },
          { key: 'consultationFee', label: 'Consultation Fee', xs: 6, type: 'number' },
          { key: 'experienceYears', label: 'Experience (years)', xs: 6, type: 'number' },
          { key: 'phone', label: 'Phone', xs: 6 },
          { key: 'address', label: 'Address' },
          { key: 'location', type: 'location' },
        ]}
        onSave={handleSaveDoctor}
      />

      {/* Reset Password Dialog */}
      <ResetPasswordDialog
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        target={resetTarget}
        onReset={() => { notify('Password reset successfully'); loadHospitals(); }}
      />
    </Container>
  );
}
