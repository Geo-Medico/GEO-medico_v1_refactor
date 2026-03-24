import React, { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Card, CardContent, Chip, CircularProgress,
  Container, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Grid, IconButton, InputAdornment, Paper,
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
import api from '../utils/api';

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
          {fields.map((f) => (
            <Grid item xs={f.xs || 12} key={f.key}>
              <TextField
                label={f.label}
                fullWidth
                size="small"
                type={f.type || 'text'}
                value={values[f.key] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                inputProps={f.inputProps}
              />
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
          disabled={saving}
          onClick={() => onSave(values)}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Reset Password Dialog ────────────────────────────────────────────────────
function ResetPasswordDialog({ open, onClose, target, onReset }) {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    if (pw.length < 8) { setError('Password must be at least 8 characters'); return; }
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
          label="New Password"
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
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" color="warning" disabled={saving || pw.length < 8} onClick={handleReset}
          startIcon={saving ? <CircularProgress size={16} /> : <LockResetIcon />}>
          Reset
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function GeoAdmin() {
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState({ stats: true, hospitals: false, doctors: false });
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

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { if (tab === 1) loadHospitals(); }, [tab, loadHospitals]);
  useEffect(() => { if (tab === 2) loadDoctors(); }, [tab, loadDoctors]);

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

  return (
    <Container maxWidth="xl">
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <LocalHospitalIcon color="primary" sx={{ fontSize: 36 }} />
        <Box>
          <Typography variant="h4" fontWeight={700}>GEOMEDICO Admin</Typography>
          <Typography variant="body2" color="text.secondary">Root administrator — full platform control</Typography>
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
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<BusinessIcon fontSize="inherit" />} label="Hospitals Onboarded"
            value={loading.stats ? undefined : stats?.hospitalsOnboarded} color="#1976d2" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<MedicalServicesIcon fontSize="inherit" />} label="Doctors Onboarded"
            value={loading.stats ? undefined : stats?.doctorsOnboarded} color="#388e3c" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<PeopleIcon fontSize="inherit" />} label="Patients Served"
            value={loading.stats ? undefined : stats?.patientsServed} color="#f57c00" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<EventIcon fontSize="inherit" />} label="Total Appointments"
            value={loading.stats ? undefined : stats?.totalAppointments} color="#7b1fa2" />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label="Platform Overview" />
          <Tab label="Hospitals" />
          <Tab label="Doctors" />
        </Tabs>

        {/* Tab 0 — Overview */}
        {tab === 0 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Platform Summary</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>GEOMEDICO Overview</Typography>
                  <Typography variant="body2">
                    GEOMEDICO is a unified healthcare platform connecting hospitals, doctors, and patients.
                    As the root administrator, you have full control over all modules.
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  {stats && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant="body2">🏥 <strong>{stats.hospitalsOnboarded}</strong> hospitals actively onboarded</Typography>
                      <Typography variant="body2">👨‍⚕️ <strong>{stats.doctorsOnboarded}</strong> doctors registered across all hospitals</Typography>
                      <Typography variant="body2">🧑‍🤝‍🧑 <strong>{stats.patientsServed}</strong> patient accounts across the platform</Typography>
                      <Typography variant="body2">📅 <strong>{stats.totalAppointments}</strong> appointments logged (in-person + virtual)</Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>Admin Capabilities</Typography>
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
                {loading.hospitals ? <CircularProgress size={16} /> : 'Refresh'}
              </Button>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Hospital</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Address</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>License #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.hospitals && (
                    <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                  )}
                  {!loading.hospitals && hospitals.length === 0 && (
                    <TableRow><TableCell colSpan={7} align="center">No hospitals found.</TableCell></TableRow>
                  )}
                  {hospitals.map((h) => (
                    <TableRow key={h.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{h.name}</TableCell>
                      <TableCell>{h.email || '—'}</TableCell>
                      <TableCell>{h.phone || '—'}</TableCell>
                      <TableCell>{[h.address, h.city, h.state].filter(Boolean).join(', ') || '—'}</TableCell>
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
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" variant="outlined" onClick={loadDoctors} disabled={loading.doctors}>
                {loading.doctors ? <CircularProgress size={16} /> : 'Refresh'}
              </Button>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Specialization</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>License #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Consult Fee</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Address</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading.doctors && (
                    <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                  )}
                  {!loading.doctors && doctors.length === 0 && (
                    <TableRow><TableCell colSpan={8} align="center">No doctors found.</TableCell></TableRow>
                  )}
                  {doctors.map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{d.name}</TableCell>
                      <TableCell>{d.email || '—'}</TableCell>
                      <TableCell>{d.specialization || '—'}</TableCell>
                      <TableCell>{d.license_number || '—'}</TableCell>
                      <TableCell>{d.consultation_fee ? `₹${d.consultation_fee}` : '—'}</TableCell>
                      <TableCell>{[d.address, d.city, d.state].filter(Boolean).join(', ') || '—'}</TableCell>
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
          phone: editHospital.phone || '',
          licenseNumber: editHospital.license_number || '',
          registrationNumber: editHospital.registration_number || '',
        } : {}}
        fields={[
          { key: 'name', label: 'Hospital Name' },
          { key: 'licenseNumber', label: 'License Number', xs: 6 },
          { key: 'registrationNumber', label: 'Registration Number', xs: 6 },
          { key: 'address', label: 'Address' },
          { key: 'city', label: 'City', xs: 6 },
          { key: 'state', label: 'State', xs: 6 },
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
          specialization: editDoctor.specialization || '',
          licenseNumber: editDoctor.license_number || '',
          consultationFee: editDoctor.consultation_fee || '',
          address: editDoctor.address || '',
          city: editDoctor.city || '',
          state: editDoctor.state || '',
          phone: editDoctor.phone || '',
        } : {}}
        fields={[
          { key: 'name', label: 'Full Name' },
          { key: 'specialization', label: 'Specialization', xs: 6 },
          { key: 'licenseNumber', label: 'License Number', xs: 6 },
          { key: 'consultationFee', label: 'Consultation Fee (₹)', xs: 6, type: 'number' },
          { key: 'phone', label: 'Phone', xs: 6 },
          { key: 'address', label: 'Address' },
          { key: 'city', label: 'City', xs: 6 },
          { key: 'state', label: 'State', xs: 6 },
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
