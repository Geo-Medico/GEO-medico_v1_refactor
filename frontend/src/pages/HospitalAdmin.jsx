import React, { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Checkbox,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Tooltip,
  Typography,
  Stack,
  Button,
  TextField,
  MenuItem,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Box,
  Chip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CloseIcon from '@mui/icons-material/Close';
import api from '../utils/api';
import deptApi from '../utils/deptApi';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import DeptRoleMatrix from '../components/DeptRoleMatrix';

const SHIFT_PRESETS = {
  MORNING:   { startTime: '06:00', endTime: '14:00' },
  AFTERNOON: { startTime: '14:00', endTime: '22:00' },
  EVENING:   { startTime: '16:00', endTime: '00:00' },
  NIGHT:     { startTime: '22:00', endTime: '06:00' },
  CUSTOM:    { startTime: '', endTime: '' },
};
const SHIFT_LABELS = { MORNING: 'Morning', AFTERNOON: 'Afternoon', EVENING: 'Evening', NIGHT: 'Night', CUSTOM: 'Custom' };
const WEEK_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const BED_TYPE_COLORS = { GENERAL: 'default', ICU: 'error', HDU: 'warning', ISOLATION: 'secondary', PAEDIATRIC: 'info' };
const calcHours = (start, end) => {
  if (!start || !end) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) mins += 1440;
  return Math.round(mins / 60 * 10) / 10;
};

const HospitalAdmin = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [hospitalProviderId, setHospitalProviderId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [linked, setLinked] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [newDept, setNewDept] = useState({ name: '', description: '', phone: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [deptUserStatus, setDeptUserStatus] = useState({ type: '', message: '' });
  const [deptUserForm, setDeptUserForm] = useState({ departmentId: '', email: '', password: '', name: '' });
  const [staffStatus, setStaffStatus] = useState({ type: '', message: '' });
  const [nurses, setNurses] = useState([]);
  const [scheduleDialog, setScheduleDialog] = useState({
    open: false, personId: null, personType: 'doctor',
    shift: 'MORNING', startTime: '08:00', endTime: '16:00', days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  });
  const [bedConfigDialog, setBedConfigDialog] = useState({
    open: false, departmentId: null, departmentName: '', existingBeds: [],
    groups: [{ count: 10, prefix: 'BED', bedType: 'GENERAL' }],
  });
  const [bedConfigStatus, setBedConfigStatus] = useState({ type: '', message: '' });
  const BED_TYPES = ['GENERAL', 'ICU', 'HDU', 'ISOLATION', 'PAEDIATRIC'];

  const hospitalEmail = useMemo(() => (user?.email || '').toLowerCase(), [user?.email]);

  useEffect(() => {
    if (!hospitalEmail) return; // wait for user to load
    loadCatalog();
    ensureHospitalProvider();
  }, [hospitalEmail]);

  useEffect(() => {
    if (hospitalProviderId) {
      loadLinked();
      loadStaff();
      loadNurses();
    }
  }, [hospitalProviderId]);

  const loadCatalog = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (err) {
      console.error('Failed to load department catalog', err);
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

      // Auto-create a hospital provider record for this account if missing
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
    } catch (err) {
      console.error('Failed to load hospital departments', err);
      setStatus({ type: 'error', message: 'Unable to load linked departments.' });
    }
  };

  const loadStaff = async () => {
    try {
      const res = await api.get('/providers', { params: { hospitalId: hospitalProviderId } });
      setStaff(res.data?.providers || res.data || []);
    } catch (err) {
      console.error('Failed to load staff providers', err);
      setStaffStatus({ type: 'error', message: 'Unable to load doctors for this hospital.' });
    }
  };

  const loadNurses = async () => {
    try {
      const res = await api.get('/nurses', { params: { hospitalProviderId } });
      setNurses(res.data?.nurses || []);
    } catch (err) {
      console.error('Failed to load nurses', err);
    }
  };

  const openScheduleDialog = (personId, personType, existingSchedule) => {
    const s = existingSchedule || {};
    setScheduleDialog({
      open: true, personId, personType,
      shift: s.shift || 'MORNING',
      startTime: s.startTime || '08:00',
      endTime: s.endTime || '16:00',
      days: s.days || ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    });
  };

  const closeScheduleDialog = () => setScheduleDialog((d) => ({ ...d, open: false }));

  const openBedConfig = async (dept) => {
    try {
      const res = await api.get('/beds', { params: { departmentId: dept.id, hospitalProviderId } });
      const existing = res.data.beds || [];
      let groups;
      if (existing.length > 0) {
        const byType = {};
        existing.forEach((b) => {
          const t = b.bed_type || 'GENERAL';
          if (!byType[t]) byType[t] = [];
          byType[t].push(b);
        });
        groups = Object.entries(byType).map(([bedType, beds]) => {
          const prefix = (beds[0].bed_number || '').replace(/-\d+$/, '').toUpperCase() || bedType.slice(0, 3);
          return { count: beds.length, prefix, bedType };
        });
      } else {
        groups = [{ count: 10, prefix: 'BED', bedType: 'GENERAL' }];
      }
      setBedConfigDialog({ open: true, departmentId: dept.id, departmentName: dept.name, existingBeds: existing, groups });
    } catch {
      setBedConfigDialog({ open: true, departmentId: dept.id, departmentName: dept.name, existingBeds: [], groups: [{ count: 10, prefix: 'BED', bedType: 'GENERAL' }] });
    }
  };

  const saveBedConfig = async () => {
    const { departmentId, groups } = bedConfigDialog;
    const beds = groups.flatMap(({ count, prefix, bedType }) =>
      Array.from({ length: count }, (_, i) => ({
        bedNumber: `${prefix}-${String(i + 1).padStart(2, '0')}`,
        bedType,
      }))
    );
    const totalCount = beds.length;
    try {
      await api.post('/beds/configure', { departmentId, hospitalProviderId, beds });
      setBedConfigDialog((d) => ({ ...d, open: false }));
      setBedConfigStatus({ type: 'success', message: `${totalCount} beds configured for ${bedConfigDialog.departmentName}.` });
    } catch (err) {
      setBedConfigStatus({ type: 'error', message: err.response?.data?.error || 'Failed to configure beds.' });
    }
  };

  const saveSchedule = async () => {
    const { personId, personType, shift, startTime, endTime, days } = scheduleDialog;
    const hoursPerDay = calcHours(startTime, endTime);
    const schedule = { shift, startTime, endTime, hoursPerDay, days };
    try {
      if (personType === 'doctor') {
        await api.put(`/providers/${personId}`, { workSchedule: schedule });
        setStaff((prev) => prev.map((p) => p.id === personId ? { ...p, work_schedule: schedule } : p));
      } else {
        await api.put(`/nurses/${personId}`, { workSchedule: schedule, hospitalProviderId });
        setNurses((prev) => prev.map((n) => n.nurse_id === personId ? { ...n, work_schedule: schedule } : n));
      }
      setStaffStatus({ type: 'success', message: 'Schedule saved.' });
      closeScheduleDialog();
    } catch (err) {
      setStaffStatus({ type: 'error', message: err.response?.data?.error || 'Failed to save schedule.' });
    }
  };

  const renderScheduleCell = (ws, personId, personType) => {
    if (!ws) {
      return (
        <Tooltip title="Set work schedule">
          <IconButton size="small" onClick={() => openScheduleDialog(personId, personType, null)}>
            <AccessTimeIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      );
    }
    const h = ws.hoursPerDay ?? calcHours(ws.startTime, ws.endTime);
    return (
      <Tooltip title={`${ws.days?.join(', ') || '—'} · ${ws.startTime || ''}–${ws.endTime || ''}`}>
        <Chip
          size="small"
          label={`${SHIFT_LABELS[ws.shift] || ws.shift}${h ? ` · ${h}h/day` : ''}`}
          variant="outlined"
          onClick={() => openScheduleDialog(personId, personType, ws)}
          icon={<AccessTimeIcon />}
          clickable
        />
      </Tooltip>
    );
  };

  const linkExisting = async () => {
    if (!selectedDeptId || !hospitalProviderId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.post('/hospital-admin/departments', {
        hospitalProviderId,
        departmentId: Number(selectedDeptId),
      });
      setLinked(res.data || []);
      setSelectedDeptId('');
      setStatus({ type: 'success', message: 'Department linked.' });
    } catch (err) {
      console.error('Failed to link department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Link failed' });
    }
  };

  const createAndLink = async () => {
    if (!newDept.name || !hospitalProviderId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.post('/hospital-admin/departments', {
        hospitalProviderId,
        name: newDept.name,
        description: newDept.description,
        phone: newDept.phone,
      });
      setLinked(res.data || []);
      setNewDept({ name: '', description: '', phone: '' });
      setStatus({ type: 'success', message: 'Department created and linked.' });
    } catch (err) {
      console.error('Failed to create/link department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Create/link failed' });
    }
  };

  const unlink = async (departmentId) => {
    if (!hospitalProviderId || !departmentId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.delete(`/hospital-admin/departments/${departmentId}`, {
        params: { hospitalProviderId },
      });
      setLinked(res.data || []);
      setStatus({ type: 'success', message: 'Department removed.' });
    } catch (err) {
      console.error('Failed to unlink department', err);
      setStatus({ type: 'error', message: err.response?.data?.error || 'Remove failed' });
    }
  };

  const createDeptUser = async () => {
    if (!deptUserForm.departmentId || !deptUserForm.email || !deptUserForm.password) return;
    setDeptUserStatus({ type: '', message: '' });
    try {
      await deptApi.post('/department-auth/register', {
        departmentId: deptUserForm.departmentId,
        email: deptUserForm.email,
        password: deptUserForm.password,
        name: deptUserForm.name,
      });
      setDeptUserForm({ ...deptUserForm, email: '', password: '', name: '' });
      setDeptUserStatus({ type: 'success', message: 'Department user created.' });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to create department user';
      setDeptUserStatus({ type: 'error', message });
    }
  };

  const linkedIds = useMemo(() => new Set((linked || []).map((d) => d.id)), [linked]);

  const departmentOptions = useMemo(() => linked.map((d) => ({ id: d.id, name: d.name })), [linked]);

  const handleStaffDepartmentChange = async (providerId, departmentId) => {
    setStaffStatus({ type: '', message: '' });
    const nextDept = departmentId ? Number(departmentId) : null;
    try {
      const res = await api.put(`/providers/${providerId}`, {
        departmentId: nextDept,
        hospitalId: hospitalProviderId,
      });
      const updated = res.data?.provider || res.data;
      if (updated) {
        setStaff((prev) => prev.map((p) => (p.id === providerId ? updated : p)));
        setStaffStatus({ type: 'success', message: 'Department assignment updated.' });
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update department assignment.';
      setStaffStatus({ type: 'error', message: msg });
    }
  };

  const handleNurseDepartmentChange = async (nurseId, departmentId) => {
    setStaffStatus({ type: '', message: '' });
    const nextDept = departmentId ? Number(departmentId) : null;
    try {
      await api.put(`/nurses/${nurseId}`, {
        departmentId: nextDept,
        hospitalProviderId,
      });
      setNurses((prev) =>
        prev.map((n) => (n.nurse_id === nurseId ? { ...n, department_id: nextDept } : n))
      );
      setStaffStatus({ type: 'success', message: 'Nurse department assignment updated.' });
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update nurse department assignment.';
      setStaffStatus({ type: 'error', message: msg });
    }
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" gutterBottom>
            {t('hospitalAdmin.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('hospitalAdmin.subtitle')}
          </Typography>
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
            {t('hospitalAdmin.linkedDepts')}
          </Typography>
          {(linked || []).length === 0 ? (
            <Typography variant="body2" color="text.secondary">{t('hospitalAdmin.noLinked')}</Typography>
          ) : (
            <Stack spacing={1}>
              {(linked || []).map((d) => (
                <Accordion key={d.id} disableGutters variant="outlined">
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} flexWrap="wrap" sx={{ width: '100%', mr: 1 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" fontWeight={700}>{d.name}</Typography>
                        {d.phone && <Chip label={d.phone} size="small" variant="outlined" />}
                        {d.description && <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1 }}>{d.description}</Typography>}
                      </Stack>
                      <Stack direction="row" spacing={1} onClick={(e) => e.stopPropagation()}>
                        <Button component={RouterLink} to={`/hospital/departments/${d.id}`} size="small" variant="outlined">
                          View
                        </Button>
                        <Button
                          component={RouterLink}
                          to={`/department/${d.id}/login`}
                          size="small"
                          variant="outlined"
                          color="secondary"
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              localStorage.setItem('deptDepartmentId', String(d.id));
                              localStorage.setItem('deptDepartmentName', d.name || 'Department');
                              localStorage.setItem('deptHospitalName', (user?.firstName || user?.first_name || user?.name || user?.email || 'Hospital'));
                            }
                          }}
                        >
                          Dept Portal
                        </Button>
                        <Button size="small" variant="outlined" color="info" onClick={() => openBedConfig(d)}>
                          🛏 Beds
                        </Button>
                        <Button size="small" color="error" onClick={() => unlink(d.id)}>
                          Remove
                        </Button>
                      </Stack>
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0 }}>
                    <DeptRoleMatrix
                      departmentName={d.name}
                      departmentId={d.id}
                      hospitalProviderId={hospitalProviderId}
                      editable
                    />
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('hospitalAdmin.assignStaff')}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Select a department for each doctor or nurse belonging to this hospital.
          </Typography>
          {staffStatus.message && (
            <Alert severity={staffStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
              {staffStatus.message}
            </Alert>
          )}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('hospitalAdmin.col.name')}</TableCell>
                <TableCell>{t('hospitalAdmin.col.type')}</TableCell>
                <TableCell>{t('hospitalAdmin.col.email')}</TableCell>
                <TableCell>{t('hospitalAdmin.col.phone')}</TableCell>
                <TableCell>{t('hospitalAdmin.col.dept')}</TableCell>
                <TableCell>{t('hospitalAdmin.col.schedule')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {staff
                .filter((p) => p.type === 'doctor')
                .map((p) => (
                  <TableRow key={`dr-${p.id}`} hover>
                    <TableCell>{p.name || '—'}</TableCell>
                    <TableCell>
                      <Chip label={t('hospitalAdmin.chip.doctor')} size="small" color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell>{p.email || '—'}</TableCell>
                    <TableCell>{p.phone || '—'}</TableCell>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        value={p.department_id || p.departmentId || ''}
                        onChange={(e) => handleStaffDepartmentChange(p.id, e.target.value)}
                        SelectProps={{ displayEmpty: true }}
                        sx={{ minWidth: 160 }}
                      >
                        <MenuItem value="">{t('hospitalAdmin.unassigned')}</MenuItem>
                        {departmentOptions.map((d) => (
                          <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>{renderScheduleCell(p.work_schedule, p.id, 'doctor')}</TableCell>
                  </TableRow>
                ))}
              {nurses.map((n) => (
                <TableRow key={`nr-${n.nurse_id}`} hover>
                  <TableCell>{`${n.first_name || ''} ${n.last_name || ''}`.trim() || '—'}</TableCell>
                  <TableCell>
                      <Chip label={t('hospitalAdmin.chip.nurse')} size="small" color="secondary" variant="outlined" />
                  </TableCell>
                  <TableCell>{n.email || '—'}</TableCell>
                  <TableCell>{n.user_phone || '—'}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={n.department_id || ''}
                      onChange={(e) => handleNurseDepartmentChange(n.nurse_id, e.target.value)}
                      SelectProps={{ displayEmpty: true }}
                      sx={{ minWidth: 160 }}
                    >
                      <MenuItem value="">{t('hospitalAdmin.unassigned')}</MenuItem>
                      {departmentOptions.map((d) => (
                        <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>{renderScheduleCell(n.work_schedule, n.nurse_id, 'nurse')}</TableCell>
                </TableRow>
              ))}
              {staff.filter((p) => p.type === 'doctor').length === 0 && nurses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography variant="body2" color="text.secondary">
                        {t('hospitalAdmin.noStaff')}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('hospitalAdmin.linkExisting')}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
            <TextField
              select
              label="Department"
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              helperText="Choose a department to link"
              fullWidth
            >
              {departments
                .filter((d) => !linkedIds.has(d.id))
                .map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
            </TextField>
            <Button variant="contained" onClick={linkExisting} disabled={!selectedDeptId || !hospitalProviderId}>
              {t('hospitalAdmin.linkBtn')}
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('hospitalAdmin.createDept')}
          </Typography>
          <Stack spacing={2}>
            <TextField
              required
              label="Name"
              value={newDept.name}
              onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
            />
            <TextField
              label="Description"
              value={newDept.description}
              onChange={(e) => setNewDept({ ...newDept, description: e.target.value })}
            />
            <TextField
              label="Phone"
              value={newDept.phone}
              onChange={(e) => setNewDept({ ...newDept, phone: e.target.value })}
            />
            <Button variant="contained" onClick={createAndLink} disabled={!newDept.name || !hospitalProviderId}>
              {t('hospitalAdmin.createDept')}
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('hospitalAdmin.deptCreds')}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Issue a department portal user for one of your linked departments.
          </Typography>
          {deptUserStatus.message && (
            <Alert severity={deptUserStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
              {deptUserStatus.message}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              select
              required
              label="Department"
              value={deptUserForm.departmentId}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, departmentId: e.target.value })}
              helperText="Select a linked department"
            >
              {linked.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Name (optional)"
              value={deptUserForm.name}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, name: e.target.value })}
            />
            <TextField
              required
              label="Email"
              type="email"
              value={deptUserForm.email}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, email: e.target.value })}
            />
            <TextField
              required
              label="Password"
              type="password"
              value={deptUserForm.password}
              onChange={(e) => setDeptUserForm({ ...deptUserForm, password: e.target.value })}
            />
            <Button
              variant="contained"
              onClick={createDeptUser}
              disabled={!deptUserForm.departmentId || !deptUserForm.email || !deptUserForm.password}
            >
              {t('hospitalAdmin.createPortalUser')}
            </Button>
          </Stack>
        </Paper>
      </Stack>

      <Dialog open={scheduleDialog.open} onClose={closeScheduleDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {t('hospitalAdmin.dialog.schedule')}
          <Typography variant="body2" color="text.secondary" component="span" sx={{ ml: 1 }}>
            ({scheduleDialog.personType === 'doctor' ? 'Doctor' : 'Nurse'})
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Shift Type"
              size="small"
              value={scheduleDialog.shift}
              onChange={(e) => {
                const preset = SHIFT_PRESETS[e.target.value];
                setScheduleDialog((d) => ({
                  ...d,
                  shift: e.target.value,
                  ...(preset.startTime ? { startTime: preset.startTime, endTime: preset.endTime } : {}),
                }));
              }}
            >
              {Object.entries(SHIFT_LABELS).map(([k, v]) => (
                <MenuItem key={k} value={k}>{v}</MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Start Time"
                type="time"
                size="small"
                value={scheduleDialog.startTime}
                onChange={(e) => setScheduleDialog((d) => ({ ...d, startTime: e.target.value, shift: 'CUSTOM' }))}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
              <TextField
                label="End Time"
                type="time"
                size="small"
                value={scheduleDialog.endTime}
                onChange={(e) => setScheduleDialog((d) => ({ ...d, endTime: e.target.value, shift: 'CUSTOM' }))}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
            </Stack>
            {scheduleDialog.startTime && scheduleDialog.endTime && (
              <Typography variant="body2" color="text.secondary">
                Hours per day: <strong>{calcHours(scheduleDialog.startTime, scheduleDialog.endTime)}</strong>
                {scheduleDialog.days.length > 0 && (
                  <> &nbsp;·&nbsp; Hours per week: <strong>{Math.round((calcHours(scheduleDialog.startTime, scheduleDialog.endTime) || 0) * scheduleDialog.days.length * 10) / 10}</strong></>
                )}
              </Typography>
            )}
            <Box>
              <Typography variant="body2" gutterBottom>Working Days</Typography>
              <Stack direction="row" flexWrap="wrap" gap={0}>
                {WEEK_DAYS.map((day) => (
                  <FormControlLabel
                    key={day}
                    label={day}
                    sx={{ mr: 0.5 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={scheduleDialog.days.includes(day)}
                        onChange={(e) => {
                          const days = e.target.checked
                            ? [...scheduleDialog.days, day]
                            : scheduleDialog.days.filter((d) => d !== day);
                          setScheduleDialog((d) => ({ ...d, days }));
                        }}
                      />
                    }
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeScheduleDialog}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={saveSchedule}>{t('hospitalAdmin.dialog.saveSchedule')}</Button>
        </DialogActions>
      </Dialog>

      {/* ── Bed Configuration Dialog ─────────────────────────────────────── */}
      <Dialog open={bedConfigDialog.open} onClose={() => setBedConfigDialog((d) => ({ ...d, open: false }))} maxWidth="md" fullWidth>
        <DialogTitle>Configure Beds — {bedConfigDialog.departmentName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {bedConfigStatus.message && (
              <Alert severity={bedConfigStatus.type === 'error' ? 'error' : 'success'}>{bedConfigStatus.message}</Alert>
            )}
            {bedConfigDialog.existingBeds.length > 0 && (
              <Alert severity="info">
                {bedConfigDialog.existingBeds.length} bed(s) already configured —{' '}
                {bedConfigDialog.existingBeds.filter((b) => b.admission_id).length} occupied.
                Saving will merge with existing beds.
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">
              Add one row per bed type. Each row generates numbered beds with the given prefix.
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Count</TableCell>
                  <TableCell>Prefix</TableCell>
                  <TableCell>Bed Type</TableCell>
                  <TableCell>Preview</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {bedConfigDialog.groups.map((g, idx) => (
                  <TableRow key={idx}>
                    <TableCell sx={{ width: 90 }}>
                      <TextField
                        type="number"
                        size="small"
                        value={g.count}
                        onChange={(e) => {
                          const groups = bedConfigDialog.groups.map((x, i) =>
                            i === idx ? { ...x, count: Math.max(1, parseInt(e.target.value) || 1) } : x
                          );
                          setBedConfigDialog((d) => ({ ...d, groups }));
                        }}
                        inputProps={{ min: 1, max: 200 }}
                        sx={{ width: 75 }}
                      />
                    </TableCell>
                    <TableCell sx={{ width: 110 }}>
                      <TextField
                        size="small"
                        value={g.prefix}
                        placeholder="BED"
                        onChange={(e) => {
                          const groups = bedConfigDialog.groups.map((x, i) =>
                            i === idx ? { ...x, prefix: e.target.value.toUpperCase() } : x
                          );
                          setBedConfigDialog((d) => ({ ...d, groups }));
                        }}
                        sx={{ width: 90 }}
                      />
                    </TableCell>
                    <TableCell sx={{ width: 150 }}>
                      <TextField
                        select
                        size="small"
                        value={g.bedType}
                        onChange={(e) => {
                          const groups = bedConfigDialog.groups.map((x, i) =>
                            i === idx ? { ...x, bedType: e.target.value } : x
                          );
                          setBedConfigDialog((d) => ({ ...d, groups }));
                        }}
                        sx={{ width: 130 }}
                      >
                        {BED_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {Array.from({ length: Math.min(g.count, 3) }, (_, i) => (
                          <Chip
                            key={i}
                            size="small"
                            label={`${g.prefix || '?'}-${String(i + 1).padStart(2, '0')}`}
                            color={BED_TYPE_COLORS[g.bedType] || 'default'}
                            variant="outlined"
                          />
                        ))}
                        {g.count > 3 && <Chip size="small" label={`+${g.count - 3}`} />}
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ width: 48 }}>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={bedConfigDialog.groups.length === 1}
                        onClick={() =>
                          setBedConfigDialog((d) => ({
                            ...d,
                            groups: d.groups.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Button
              size="small"
              variant="outlined"
              onClick={() =>
                setBedConfigDialog((d) => ({
                  ...d,
                  groups: [...d.groups, { count: 5, prefix: '', bedType: 'GENERAL' }],
                }))
              }
            >
              + Add bed type
            </Button>
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Total: <strong>{bedConfigDialog.groups.reduce((s, g) => s + g.count, 0)}</strong> beds across{' '}
                <strong>{bedConfigDialog.groups.length}</strong> type(s)
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBedConfigDialog((d) => ({ ...d, open: false }))}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={saveBedConfig}>{t('hospitalAdmin.dialog.saveBeds')}</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default HospitalAdmin;
