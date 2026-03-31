import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Stack,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Box,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Divider,
  IconButton,
  Tooltip,
} from '@mui/material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const CRITICALITY_COLOR = { LOW: 'default', MEDIUM: 'info', HIGH: 'warning', CRITICAL: 'error' };
const CRITICALITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const HospitalDepartment = () => {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [department, setDepartment] = useState(null);
  const [hospitalProviderId, setHospitalProviderId] = useState(null);
  const [linked, setLinked] = useState([]);
  const [providers, setProviders] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [beds, setBeds] = useState({ beds: [], total: 0, occupied: 0, available: 0 });
  const [patients, setPatients] = useState([]);
  const [bedStatus, setBedStatus] = useState({ type: '', message: '' });
  const [admitDialog, setAdmitDialog] = useState({
    open: false, bedId: null, bedNumber: '', patientId: '', admittingProviderId: '', criticality: 'MEDIUM', appointmentId: '',
  });
  const [dischargeDialog, setDischargeDialog] = useState({
    open: false, admissionId: null, admissionNumber: '', bedNumber: '', patientName: '',
    dischargedByProviderId: '', dischargeDiagnosis: '', dischargeNotes: '',
    dischargeMedications: [{ name: '', dosage: '', frequency: '', duration: '' }],
    dischargeInstructions: '', followUpDate: '',
  });

  const hospitalEmail = useMemo(() => (user?.email || '').toLowerCase(), [user?.email]);

  useEffect(() => {
    if (!departmentId || !hospitalEmail) return; // wait for user email and department id
    loadDepartment();
    ensureHospitalProvider();
  }, [departmentId, hospitalEmail]);

  useEffect(() => {
    if (hospitalProviderId) {
      loadLinked();
      loadProviders();
      loadNurses();
      loadBeds();
    }
  }, [hospitalProviderId, departmentId]);

  const loadDepartment = async () => {
    try {
      const res = await api.get('/departments');
      const match = (res.data?.departments || []).find((d) => String(d.id) === String(departmentId));
      if (match) setDepartment(match);
      else setStatus({ type: 'error', message: 'Department not found in catalog.' });
    } catch (err) {
      console.error('Failed to load department catalog', err);
      setStatus({ type: 'error', message: 'Unable to load department.' });
    }
  };

  const ensureHospitalProvider = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      const list = res.data?.providers || [];
      const match = list.find((p) => p.email && p.email.toLowerCase() === hospitalEmail);
      if (match) {
        setHospitalProviderId(match.id);
        return match.id;
      }

      const nameFromUser = `${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`.trim();
      const payload = {
        name: nameFromUser || user?.email || 'Hospital Account',
        type: 'hospital',
        email: user?.email,
        phone: user?.phone || user?.phoneNumber || '',
      };
      const createRes = await api.post('/providers', payload);
      const createdId = createRes.data?.provider?.id || createRes.data?.id;
      if (createdId) {
        setHospitalProviderId(createdId);
        setStatus({ type: 'success', message: 'Hospital provider record auto-created for this account.' });
        return createdId;
      }
      setStatus({ type: 'error', message: 'Could not create hospital provider record.' });
      return null;
    } catch (err) {
      console.error('Failed to load/create hospital provider', err);
      const msg = err.response?.data?.error || 'Unable to load hospital provider.';
      setStatus({ type: 'error', message: msg });
      return null;
    }
  };

  const loadLinked = async () => {
    try {
      const res = await api.get('/hospital-admin/departments', { params: { hospitalProviderId } });
      setLinked(res.data || []);
      const linkedIds = new Set((res.data || []).map((d) => String(d.id)));
      if (!linkedIds.has(String(departmentId))) {
        setStatus({ type: 'error', message: 'This department is not linked to your hospital.' });
      }
    } catch (err) {
      console.error('Failed to load hospital departments', err);
      setStatus({ type: 'error', message: 'Unable to load linked departments.' });
    }
  };

  const loadProviders = async () => {
    if (!hospitalProviderId) return;
    try {
      const res = await api.get('/providers', {
        params: { hospitalId: hospitalProviderId, departmentId },
      });
      setProviders(res.data?.providers || res.data || []);
    } catch (err) {
      console.error('Failed to load providers for department', err);
      setStatus({ type: 'error', message: 'Unable to load providers for this department.' });
    }
  };

  const loadNurses = async () => {
    if (!hospitalProviderId) return;
    try {
      const res = await api.get('/nurses', { params: { hospitalProviderId } });
      const all = res.data?.nurses || [];
      setNurses(all.filter((n) => String(n.department_id) === String(departmentId)));
    } catch (err) {
      console.error('Failed to load nurses for department', err);
    }
  };

  const loadBeds = async () => {
    if (!hospitalProviderId || !departmentId) return;
    try {
      const res = await api.get('/beds', { params: { departmentId, hospitalProviderId } });
      setBeds({ beds: res.data?.beds || [], total: res.data?.total || 0, occupied: res.data?.occupied || 0, available: res.data?.available || 0 });
    } catch (err) {
      console.error('Failed to load beds', err);
    }
  };

  // Auto-refresh bed queue every 30 s and on tab focus so discharges from the
  // department portal appear without a manual page reload.
  useEffect(() => {
    if (!hospitalProviderId || !departmentId) return;
    const refresh = () => {
      if (hospitalProviderId && departmentId) {
        api.get('/beds', { params: { departmentId, hospitalProviderId } })
          .then((res) => setBeds({ beds: res.data?.beds || [], total: res.data?.total || 0, occupied: res.data?.occupied || 0, available: res.data?.available || 0 }))
          .catch(() => {});
      }
    };
    const interval = setInterval(refresh, 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [hospitalProviderId, departmentId]);

  const loadPatients = async () => {
    if (patients.length > 0) return;
    try {
      const res = await api.get('/users', { params: { role: 'patient', limit: 200 } });
      setPatients(res.data?.users || []);
    } catch (err) {
      console.error('Failed to load patients', err);
    }
  };

  const openAdmitDialog = (bed) => {
    loadPatients();
    const doctors = (providers || []).filter((p) => p.type === 'doctor');
    setAdmitDialog({
      open: true, bedId: bed.id, bedNumber: bed.bed_number,
      patientId: '', admittingProviderId: doctors[0]?.id || '', criticality: 'MEDIUM', appointmentId: '', appointmentLabel: '',
    });
    setBedStatus({ type: '', message: '' });
  };

  const handlePatientSelectChange = async (patientUuid) => {
    setAdmitDialog((d) => ({ ...d, patientId: patientUuid, appointmentId: '', appointmentLabel: '' }));
    if (!patientUuid) return;
    try {
      // Get the integer id from the already-loaded patients list
      const patient = patients.find((p) => String(p.user_id || p.id) === String(patientUuid));
      const intId = patient?.id;
      if (!intId) return;
      const apptRes = await api.get('/appointments', { params: { patientId: intId, departmentId } });
      const appts = (apptRes.data?.appointments || [])
        .filter((a) => a.status === 'scheduled' || a.status === 'pending');
      // Pick the most recent scheduled appointment
      const latest = appts.sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date))[0];
      if (latest) {
        const dateStr = latest.appointment_date
          ? new Date(latest.appointment_date).toLocaleString()
          : `#${latest.id}`;
        setAdmitDialog((d) => ({
          ...d,
          appointmentId: String(latest.id),
          appointmentLabel: `#${latest.id} — ${dateStr}`,
        }));
      }
    } catch (_) {}
  };

  const openDischargeDialog = (bed) => {
    const doctors = (providers || []).filter((p) => p.type === 'doctor');
    setDischargeDialog({
      open: true, admissionId: bed.admission_id, admissionNumber: bed.admission_number,
      bedNumber: bed.bed_number,
      patientName: `${bed.patient_first_name || ''} ${bed.patient_last_name || ''}`.trim() || bed.patient_email || '—',
      dischargedByProviderId: doctors[0]?.id || '',
      dischargeDiagnosis: '', dischargeNotes: '',
      dischargeMedications: [{ name: '', dosage: '', frequency: '', duration: '' }],
      dischargeInstructions: '', followUpDate: '',
    });
    setBedStatus({ type: '', message: '' });
  };

  const handleAdmit = async () => {
    const { bedId, patientId, admittingProviderId, criticality, appointmentId } = admitDialog;
    if (!patientId || !admittingProviderId) {
      setBedStatus({ type: 'error', message: 'Patient and admitting doctor are required.' });
      return;
    }
    try {
      await api.post(`/beds/${bedId}/admit`, { patientId, admittingProviderId, appointmentId: appointmentId || null, criticality });
      setAdmitDialog((d) => ({ ...d, open: false }));
      setBedStatus({ type: 'success', message: 'Patient admitted successfully.' });
      loadBeds();
    } catch (err) {
      setBedStatus({ type: 'error', message: err.response?.data?.error || 'Failed to admit patient.' });
    }
  };

  const handleDischarge = async () => {
    const { admissionId, dischargedByProviderId, dischargeDiagnosis, dischargeNotes, dischargeMedications, dischargeInstructions, followUpDate } = dischargeDialog;
    if (!dischargedByProviderId) {
      setBedStatus({ type: 'error', message: 'Discharging doctor is required.' });
      return;
    }
    const meds = dischargeMedications.filter((m) => m.name.trim());
    try {
      await api.post(`/beds/admissions/${admissionId}/discharge`, {
        dischargedByProviderId, dischargeDiagnosis, dischargeNotes,
        dischargeMedications: meds.length ? meds : null,
        dischargeInstructions, followUpDate: followUpDate || null,
      });
      setDischargeDialog((d) => ({ ...d, open: false }));
      setBedStatus({ type: 'success', message: 'Patient discharged. Discharge summary saved to medical records.' });
      loadBeds();
    } catch (err) {
      setBedStatus({ type: 'error', message: err.response?.data?.error || 'Failed to discharge patient.' });
    }
  };

  const updateMed = (idx, field, val) => setDischargeDialog((d) => {
    const meds = d.dischargeMedications.map((m, i) => i === idx ? { ...m, [field]: val } : m);
    return { ...d, dischargeMedications: meds };
  });
  const addMed = () => setDischargeDialog((d) => ({ ...d, dischargeMedications: [...d.dischargeMedications, { name: '', dosage: '', frequency: '', duration: '' }] }));
  const removeMed = (idx) => setDischargeDialog((d) => ({ ...d, dischargeMedications: d.dischargeMedications.filter((_, i) => i !== idx) }));

  const linkedDepartmentsText = () => {
    if (!linked || !linked.length) return 'No linked departments';
    return linked.map((d) => d.name).join(', ');
  };

  const renderStaff = () => {
    const filteredDoctors = (providers || []).filter(
      (p) => String(p.department_id || p.departmentId || '') === String(departmentId) && p.type === 'doctor'
    );
    const rows = [
      ...filteredDoctors.map((p) => (
        <TableRow key={`dr-${p.id}`} hover>
          <TableCell>{p.name || '—'}</TableCell>
          <TableCell><Chip label="Doctor" size="small" color="primary" variant="outlined" /></TableCell>
          <TableCell>{p.email || '—'}</TableCell>
          <TableCell>{p.phone || '—'}</TableCell>
        </TableRow>
      )),
      ...nurses.map((n) => (
        <TableRow key={`nr-${n.nurse_id}`} hover>
          <TableCell>{`${n.first_name || ''} ${n.last_name || ''}`.trim() || '—'}</TableCell>
          <TableCell><Chip label="Nurse" size="small" color="secondary" variant="outlined" /></TableCell>
          <TableCell>{n.email || '—'}</TableCell>
          <TableCell>{n.user_phone || '—'}</TableCell>
        </TableRow>
      )),
    ];
    if (rows.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center">
            <Typography variant="body2" color="text.secondary">
              No doctors or nurses assigned to this department yet.
            </Typography>
          </TableCell>
        </TableRow>
      );
    }
    return rows;
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            {department?.name || 'Department'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {department?.description || 'No description provided.'}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Chip label={`ID: ${departmentId}`} size="small" />
            {department?.phone && <Chip label={`Phone: ${department.phone}`} size="small" />}
          </Stack>
        </Box>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>
        )}

        {!hospitalProviderId && (
          <Alert severity="warning">
            We could not match this account to a hospital provider record. Create one via Admin &gt; Users if needed.
          </Alert>
        )}

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Doctors &amp; Nurses in this Department
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>{renderStaff()}</TableBody>
          </Table>
        </Paper>

        {bedStatus.message && (
          <Alert severity={bedStatus.type === 'error' ? 'error' : 'success'} onClose={() => setBedStatus({ type: '', message: '' })}>{bedStatus.message}</Alert>
        )}

        <Paper sx={{ p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6">Bed Management</Typography>
            <Button size="small" variant="outlined" onClick={loadBeds}>Refresh</Button>
          </Stack>
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Chip label={`Total: ${beds.total}`} variant="outlined" />
            <Chip label={`Available: ${beds.available}`} color="success" variant="outlined" />
            <Chip label={`Occupied: ${beds.occupied}`} color="error" variant="outlined" />
          </Stack>
          {beds.beds.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No beds configured. Use the “Beds” button on the Hospital Admin page to set up beds for this department.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Bed</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Criticality</TableCell>
                  <TableCell>Admitted At</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {beds.beds.map((bed) => {
                  const occupied = Boolean(bed.admission_id);
                  return (
                    <TableRow key={bed.id} hover>
                      <TableCell><strong>{bed.bed_number}</strong></TableCell>
                      <TableCell><Chip label={bed.bed_type} size="small" variant="outlined" /></TableCell>
                      <TableCell>
                        <Chip label={occupied ? 'OCCUPIED' : 'AVAILABLE'} size="small" color={occupied ? 'error' : 'success'} />
                      </TableCell>
                      <TableCell>
                        {occupied ? `${bed.patient_first_name || ''} ${bed.patient_last_name || ''}`.trim() || bed.patient_email || '—' : '—'}
                      </TableCell>
                      <TableCell>
                        {occupied ? <Chip label={bed.criticality} size="small" color={CRITICALITY_COLOR[bed.criticality] || 'default'} /> : '—'}
                      </TableCell>
                      <TableCell>
                        {occupied && bed.admitted_at ? new Date(bed.admitted_at).toLocaleString() : '—'}
                      </TableCell>
                      <TableCell>
                        {occupied ? (
                          <Button size="small" color="warning" variant="outlined" onClick={() => openDischargeDialog(bed)}>Discharge</Button>
                        ) : (
                          <Button size="small" color="primary" variant="outlined" onClick={() => openAdmitDialog(bed)}>Admit Patient</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notes
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This is a department-specific view for your hospital. Manage assignments from the Hospital Admin page; any providers
            linked with department ID {departmentId} will appear here.
          </Typography>
        </Paper>
      </Stack>

      {/* ── Admit Patient Dialog ────────────────────────────────────── */}
      <Dialog open={admitDialog.open} onClose={() => setAdmitDialog((d) => ({ ...d, open: false }))} maxWidth="sm" fullWidth>
        <DialogTitle>Admit Patient to Bed {admitDialog.bedNumber}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {bedStatus.type === 'error' && bedStatus.message && <Alert severity="error">{bedStatus.message}</Alert>}
            <TextField
              select
              label="Patient"
              size="small"
              value={admitDialog.patientId}
              onChange={(e) => handlePatientSelectChange(e.target.value)}
              fullWidth
              required
            >
              {patients.length === 0 && <MenuItem value="">Loading patients…</MenuItem>}
              {patients.map((p) => (
                <MenuItem key={p.user_id || p.id} value={p.user_id || p.id}>
                  {`${p.first_name || ''} ${p.last_name || ''}`.trim() || p.email}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Admitting Doctor"
              size="small"
              value={admitDialog.admittingProviderId}
              onChange={(e) => setAdmitDialog((d) => ({ ...d, admittingProviderId: e.target.value }))}
              fullWidth
              required
            >
              {(providers || []).filter((p) => p.type === 'doctor').map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Criticality"
              size="small"
              value={admitDialog.criticality}
              onChange={(e) => setAdmitDialog((d) => ({ ...d, criticality: e.target.value }))}
              fullWidth
            >
              {CRITICALITY_LEVELS.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </TextField>
            <TextField
              label="Linked Appointment"
              size="small"
              value={admitDialog.appointmentLabel || (admitDialog.appointmentId ? `#${admitDialog.appointmentId}` : 'None found \u2014 will auto-link on save')}
              fullWidth
              InputProps={{ readOnly: true }}
              helperText="Auto-detected from patient's scheduled appointments"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdmitDialog((d) => ({ ...d, open: false }))}>Cancel</Button>
          <Button variant="contained" onClick={handleAdmit}>Admit</Button>
        </DialogActions>
      </Dialog>

      {/* ── Discharge Patient Dialog ─────────────────────────────────── */}
      <Dialog open={dischargeDialog.open} onClose={() => setDischargeDialog((d) => ({ ...d, open: false }))} maxWidth="sm" fullWidth>
        <DialogTitle>Discharge — {dischargeDialog.patientName} (Bed {dischargeDialog.bedNumber})</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {bedStatus.type === 'error' && bedStatus.message && <Alert severity="error">{bedStatus.message}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Admission: <strong>{dischargeDialog.admissionNumber}</strong>
            </Typography>
            <TextField
              select
              label="Discharging Doctor"
              size="small"
              value={dischargeDialog.dischargedByProviderId}
              onChange={(e) => setDischargeDialog((d) => ({ ...d, dischargedByProviderId: e.target.value }))}
              fullWidth
              required
            >
              {(providers || []).filter((p) => p.type === 'doctor').map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              label="Discharge Diagnosis"
              size="small"
              multiline
              rows={2}
              value={dischargeDialog.dischargeDiagnosis}
              onChange={(e) => setDischargeDialog((d) => ({ ...d, dischargeDiagnosis: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Clinical Notes"
              size="small"
              multiline
              rows={3}
              value={dischargeDialog.dischargeNotes}
              onChange={(e) => setDischargeDialog((d) => ({ ...d, dischargeNotes: e.target.value }))}
              fullWidth
            />
            <Divider />
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">Discharge Medications</Typography>
              <Button size="small" onClick={addMed}>+ Add Medication</Button>
            </Stack>
            {dischargeDialog.dischargeMedications.map((med, idx) => (
              <Stack key={idx} direction="row" spacing={1} alignItems="flex-start">
                <TextField size="small" label="Name" value={med.name} onChange={(e) => updateMed(idx, 'name', e.target.value)} sx={{ flex: 2 }} />
                <TextField size="small" label="Dosage" value={med.dosage} onChange={(e) => updateMed(idx, 'dosage', e.target.value)} sx={{ flex: 1 }} />
                <TextField size="small" label="Frequency" value={med.frequency} onChange={(e) => updateMed(idx, 'frequency', e.target.value)} sx={{ flex: 1 }} />
                <TextField size="small" label="Duration" value={med.duration} onChange={(e) => updateMed(idx, 'duration', e.target.value)} sx={{ flex: 1 }} />
                {dischargeDialog.dischargeMedications.length > 1 && (
                  <Button size="small" color="error" onClick={() => removeMed(idx)} sx={{ minWidth: 0, px: 0.5 }}>✕</Button>
                )}
              </Stack>
            ))}
            <Divider />
            <TextField
              label="Discharge Instructions"
              size="small"
              multiline
              rows={2}
              value={dischargeDialog.dischargeInstructions}
              onChange={(e) => setDischargeDialog((d) => ({ ...d, dischargeInstructions: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Follow-up Date"
              type="date"
              size="small"
              value={dischargeDialog.followUpDate}
              onChange={(e) => setDischargeDialog((d) => ({ ...d, followUpDate: e.target.value }))}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDischargeDialog((d) => ({ ...d, open: false }))}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleDischarge}>Discharge Patient</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default HospitalDepartment;
