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
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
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
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import SearchIcon from '@mui/icons-material/Search';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import LinearProgress from '@mui/material/LinearProgress';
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
const MINUTES_PER_DAY = 24 * 60;
const calcHours = (start, end) => {
  if (!start || !end) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) mins += MINUTES_PER_DAY;
  return Math.round(mins / 60 * 10) / 10;
};

const HospitalAdmin = () => {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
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
  // extra department assignment rows keyed by "dr-{id}" or "nr-{nurseId}"
  const [deptAssignRows, setDeptAssignRows] = useState({});
  const [editDeptDialog, setEditDeptDialog] = useState({
    open: false, dept: null, name: '', newPassword: '', confirmPassword: '',
    deptUsers: [], userEdits: {}, // userId → { newEmail, newPassword, showPw, saving, status }
    status: { type: '', message: '' },
  });

  const [acctSettings, setAcctSettings] = useState({
    firstName: '', lastName: '',
    currentPassword: '', newPassword: '', confirmPassword: '',
    showCurrent: false, showNew: false, showConfirm: false,
    nameStatus: { type: '', message: '' },
    pwStatus: { type: '', message: '' },
  });

  // ── Billing & Subscriptions ──────────────────────────────────────────────
  const [billingData, setBillingData] = useState([]);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingReport, setBillingReport] = useState(null);
  const [subscribeDialog, setSubscribeDialog] = useState({
    open: false, departmentId: null, departmentName: '',
    plans: [], selectedTier: 'BASIC', billingCycle: 'MONTHLY',
    loading: false, status: { type: '', message: '' },
  });

  // Populate name fields once user is available
  useEffect(() => {
    if (user) {
      setAcctSettings((p) => ({
        ...p,
        firstName: user.firstName || user.first_name || '',
        lastName:  user.lastName  || user.last_name  || '',
      }));
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
      loadBilling(hospitalProviderId);
    }
  }, [hospitalProviderId]);

  // Populate extra dept rows from saved work_schedule.deptAssignments.
  // Only set rows for keys not already tracked so a local edit/deletion isn't overwritten.
  useEffect(() => {
    setDeptAssignRows((prev) => {
      const rows = { ...prev };
      staff.filter((p) => p.type === 'doctor').forEach((p) => {
        const key = `dr-${p.id}`;
        if (key in rows) return; // already managed locally — don't overwrite
        const assigns = p.work_schedule?.deptAssignments;
        if (Array.isArray(assigns) && assigns.length) {
          rows[key] = assigns.map((a, i) => ({ id: Date.now() + i, deptId: String(a.deptId || ''), date: a.date || '', startTime: a.startTime || '', endTime: a.endTime || '' }));
        }
      });
      return rows;
    });
  }, [staff]);

  useEffect(() => {
    setDeptAssignRows((prev) => {
      const rows = { ...prev };
      nurses.forEach((n) => {
        const key = `nr-${n.nurse_id}`;
        if (key in rows) return; // already managed locally — don't overwrite
        const assigns = n.work_schedule?.deptAssignments;
        if (Array.isArray(assigns) && assigns.length) {
          rows[key] = assigns.map((a, i) => ({ id: Date.now() + i, deptId: String(a.deptId || ''), date: a.date || '', startTime: a.startTime || '', endTime: a.endTime || '' }));
        }
      });
      return rows;
    });
  }, [nurses]);

  const addDeptRow = (key) =>
    setDeptAssignRows((prev) => ({ ...prev, [key]: [...(prev[key] || []), { id: Date.now(), deptId: '', date: '', startTime: '', endTime: '' }] }));

  const removeDeptRow = async (key, rowId) => {
    const remaining = (deptAssignRows[key] || []).filter((r) => r.id !== rowId);
    setDeptAssignRows((prev) => ({ ...prev, [key]: remaining }));

    // Persist deletion immediately so the row doesn't reappear on re-render
    const isNurse = key.startsWith('nr-');
    const personId = isNurse ? parseInt(key.slice(3)) : parseInt(key.slice(3));
    const person = isNurse
      ? nurses.find((n) => n.nurse_id === personId)
      : staff.find((p) => p.id === personId);
    if (!person) return;

    const ws = {
      ...(person.work_schedule || {}),
      deptAssignments: remaining.map(({ deptId, date, startTime, endTime }) => ({ deptId, date, startTime, endTime })),
    };
    try {
      if (isNurse) {
        await api.put(`/nurses/${personId}`, { workSchedule: ws, hospitalProviderId });
        setNurses((prev) => prev.map((n) => n.nurse_id === personId ? { ...n, work_schedule: ws } : n));
      } else {
        await api.put(`/providers/${personId}`, { workSchedule: ws });
        setStaff((prev) => prev.map((p) => p.id === personId ? { ...p, work_schedule: ws } : p));
      }
    } catch (err) {
      setStaffStatus({ type: 'error', message: err.response?.data?.error || 'Failed to remove assignment.' });
    }
  };

  const updateDeptRow = (key, rowId, field, value) =>
    setDeptAssignRows((prev) => ({ ...prev, [key]: (prev[key] || []).map((r) => r.id === rowId ? { ...r, [field]: value } : r) }));

  const saveDeptAssignments = async (key, personType, personId) => {
    const rows = deptAssignRows[key] || [];

    // ── Overlap validation ────────────────────────────────────────────────
    const toMins = (t) => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const a = rows[i], b = rows[j];
        if (!a.date || !b.date || a.date !== b.date) continue;
        const aS = toMins(a.startTime), aE = toMins(a.endTime);
        const bS = toMins(b.startTime), bE = toMins(b.endTime);
        if (aS === null || aE === null || bS === null || bE === null) {
          setStaffStatus({ type: 'error', message: `Two assignments on ${a.date} — please set start & end times for both to check for conflicts.` });
          return;
        }
        // handle overnight: if end <= start treat as next-day end
        const aEnd = aE <= aS ? aE + 1440 : aE;
        const bEnd = bE <= bS ? bE + 1440 : bE;
        if (aS < bEnd && bS < aEnd) {
          setStaffStatus({ type: 'error', message: `Timing conflict on ${a.date}: ${a.startTime}–${a.endTime} overlaps with ${b.startTime}–${b.endTime}. Please adjust the hours.` });
          return;
        }
      }
    }

    const person = personType === 'doctor'
      ? staff.find((p) => p.id === personId)
      : nurses.find((n) => n.nurse_id === personId);
    const ws = { ...(person?.work_schedule || {}), deptAssignments: rows.map(({ deptId, date, startTime, endTime }) => ({ deptId, date, startTime, endTime })) };
    try {
      if (personType === 'doctor') {
        await api.put(`/providers/${personId}`, { workSchedule: ws });
        setStaff((prev) => prev.map((p) => p.id === personId ? { ...p, work_schedule: ws } : p));
      } else {
        await api.put(`/nurses/${personId}`, { workSchedule: ws, hospitalProviderId });
        setNurses((prev) => prev.map((n) => n.nurse_id === personId ? { ...n, work_schedule: ws } : n));
      }
      setStaffStatus({ type: 'success', message: 'Department assignments saved.' });
    } catch (err) {
      setStaffStatus({ type: 'error', message: err.response?.data?.error || 'Failed to save department assignments.' });
    }
  };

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
      // Fetch doctors linked to this hospital + all unassigned doctors so admin can assign them
      const [linkedRes, allRes] = await Promise.all([
        api.get('/providers', { params: { hospitalId: hospitalProviderId } }),
        api.get('/providers', { params: { type: 'doctor' } }),
      ]);
      const linked = linkedRes.data?.providers || [];
      const all = allRes.data?.providers || [];
      // Merge: linked first, then all remaining doctors, deduped by id
      const seen = new Set(linked.map((p) => p.id));
      const rest = all.filter((p) => !seen.has(p.id));
      setStaff([...linked, ...rest]);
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

  const loadBilling = async (hospId) => {
    if (!hospId) return;
    setBillingLoading(true);
    try {
      const [summaryRes, reportRes] = await Promise.all([
        api.get(`/hospital-billing/summary/${hospId}`),
        api.get(`/hospital-billing/financial-report/${hospId}`),
      ]);
      setBillingData(summaryRes.data || []);
      setBillingReport(reportRes.data || null);
    } catch (err) {
      console.error('Failed to load billing summary', err);
    } finally {
      setBillingLoading(false);
    }
  };

  const openSubscribeDialog = async (dept) => {
    setSubscribeDialog({
      open: true, departmentId: dept.id, departmentName: dept.name,
      plans: [], selectedTier: 'BASIC', billingCycle: 'MONTHLY',
      loading: true, status: { type: '', message: '' },
    });
    try {
      const res = await api.get(`/hospital-billing/plans/${dept.id}`);
      setSubscribeDialog((p) => ({ ...p, plans: res.data || [], loading: false }));
    } catch {
      setSubscribeDialog((p) => ({ ...p, loading: false }));
    }
  };

  const handleSubscribe = async () => {
    const { departmentId, selectedTier, billingCycle } = subscribeDialog;
    setSubscribeDialog((p) => ({ ...p, loading: true, status: { type: '', message: '' } }));
    try {
      await api.post('/hospital-billing/subscribe', {
        departmentId, planTier: selectedTier, billingCycle, hospitalProviderId,
      });
      setSubscribeDialog((p) => ({ ...p, open: false }));
      await loadBilling(hospitalProviderId);
    } catch (err) {
      setSubscribeDialog((p) => ({
        ...p, loading: false,
        status: { type: 'error', message: err.response?.data?.error || 'Subscription failed' },
      }));
    }
  };

  const handleUpgrade = async (departmentId, newPlanTier, billingCycle = 'MONTHLY') => {
    try {
      await api.post(`/hospital-billing/upgrade/${departmentId}`, { newPlanTier, billingCycle });
      await loadBilling(hospitalProviderId);
    } catch (err) {
      console.error('Upgrade failed', err);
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
    const existingPerson = personType === 'doctor'
      ? staff.find((p) => p.id === personId)
      : nurses.find((n) => n.nurse_id === personId);
    const existingDeptAssigns = existingPerson?.work_schedule?.deptAssignments;
    const schedule = { shift, startTime, endTime, hoursPerDay, days,
      ...(Array.isArray(existingDeptAssigns) && existingDeptAssigns.length ? { deptAssignments: existingDeptAssigns } : {}),
    };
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

  const linkExisting = async (deptId) => {
    const id = deptId || selectedDeptId;
    if (!id || !hospitalProviderId) return;
    setStatus({ type: '', message: '' });
    try {
      const res = await api.post('/hospital-admin/departments', {
        hospitalProviderId,
        departmentId: Number(id),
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

  const openEditDept = async (dept) => {
    setEditDeptDialog({ open: true, dept, name: dept.name, newPassword: '', confirmPassword: '', deptUsers: [], userEdits: {}, status: { type: '', message: '' } });
    try {
      const res = await api.get(`/hospital-admin/departments/${dept.id}/users`, { params: { hospitalProviderId } });
      const users = res.data?.users || [];
      const userEdits = {};
      users.forEach((u) => { userEdits[u.id] = { newEmail: u.email, newPassword: '', showPw: false, saving: false, status: { type: '', message: '' } }; });
      setEditDeptDialog((p) => ({ ...p, deptUsers: users, userEdits }));
    } catch (_) {}
  };

  const saveEditDept = async () => {
    const { dept, name, newPassword, confirmPassword } = editDeptDialog;
    if (!name.trim()) {
      setEditDeptDialog((p) => ({ ...p, status: { type: 'error', message: 'Department name cannot be empty.' } }));
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setEditDeptDialog((p) => ({ ...p, status: { type: 'error', message: 'Password must be at least 6 characters.' } }));
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setEditDeptDialog((p) => ({ ...p, status: { type: 'error', message: 'Passwords do not match.' } }));
      return;
    }
    setEditDeptDialog((p) => ({ ...p, status: { type: '', message: '' } }));
    try {
      const res = await api.put(`/hospital-admin/departments/${dept.id}`, {
        hospitalProviderId,
        name: name.trim(),
        ...(newPassword ? { newPassword } : {}),
      });
      setLinked(res.data?.departments || []);
      setEditDeptDialog((p) => ({ ...p, open: false, dept: null, name: '', newPassword: '', confirmPassword: '', status: { type: '', message: '' } }));
      setStatus({ type: 'success', message: `Department "${name.trim()}" updated.` });
    } catch (err) {
      setEditDeptDialog((p) => ({ ...p, status: { type: 'error', message: err.response?.data?.error || 'Update failed.' } }));
    }
  };

  const saveDeptUserCredentials = async (userId) => {
    const edit = editDeptDialog.userEdits[userId];
    if (!edit) return;
    const { newEmail, newPassword } = edit;
    if (!newEmail.trim()) {
      setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [userId]: { ...p.userEdits[userId], status: { type: 'error', message: 'Email cannot be empty.' } } } }));
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [userId]: { ...p.userEdits[userId], status: { type: 'error', message: 'Password must be at least 6 characters.' } } } }));
      return;
    }
    setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [userId]: { ...p.userEdits[userId], saving: true, status: { type: '', message: '' } } } }));
    try {
      const res = await api.patch(`/hospital-admin/departments/${editDeptDialog.dept.id}/users/${userId}`, {
        hospitalProviderId,
        newEmail: newEmail.trim().toLowerCase(),
        ...(newPassword ? { newPassword } : {}),
      });
      const updatedUser = res.data?.user;
      setEditDeptDialog((p) => ({
        ...p,
        deptUsers: p.deptUsers.map((u) => u.id === userId ? { ...u, email: updatedUser.email } : u),
        userEdits: { ...p.userEdits, [userId]: { ...p.userEdits[userId], newEmail: updatedUser.email, newPassword: '', saving: false, status: { type: 'success', message: 'Saved.' } } },
      }));
    } catch (err) {
      setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [userId]: { ...p.userEdits[userId], saving: false, status: { type: 'error', message: err.response?.data?.error || 'Save failed.' } } } }));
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

  const saveAcctName = async () => {
    if (!user?.id) return;
    setAcctSettings((p) => ({ ...p, nameStatus: { type: '', message: '' } }));
    try {
      await api.put(`/users/${user.id}`, {
        firstName: acctSettings.firstName.trim(),
        lastName:  acctSettings.lastName.trim(),
      });
      updateUser({ ...user, firstName: acctSettings.firstName.trim(), lastName: acctSettings.lastName.trim(), first_name: acctSettings.firstName.trim(), last_name: acctSettings.lastName.trim() });
      setAcctSettings((p) => ({ ...p, nameStatus: { type: 'success', message: 'Name updated successfully.' } }));
    } catch (err) {
      setAcctSettings((p) => ({ ...p, nameStatus: { type: 'error', message: err.response?.data?.error || 'Failed to update name.' } }));
    }
  };

  const saveAcctPassword = async () => {
    if (!user?.id) return;
    const { currentPassword, newPassword, confirmPassword } = acctSettings;
    if (!currentPassword || !newPassword || !confirmPassword) {
      setAcctSettings((p) => ({ ...p, pwStatus: { type: 'error', message: 'All password fields are required.' } }));
      return;
    }
    if (newPassword.length < 6) {
      setAcctSettings((p) => ({ ...p, pwStatus: { type: 'error', message: 'New password must be at least 6 characters.' } }));
      return;
    }
    if (newPassword !== confirmPassword) {
      setAcctSettings((p) => ({ ...p, pwStatus: { type: 'error', message: 'Passwords do not match.' } }));
      return;
    }
    setAcctSettings((p) => ({ ...p, pwStatus: { type: '', message: '' } }));
    try {
      await api.post(`/users/${user.id}/change-password`, { currentPassword, newPassword });
      setAcctSettings((p) => ({ ...p, currentPassword: '', newPassword: '', confirmPassword: '', pwStatus: { type: 'success', message: 'Password changed successfully.' } }));
    } catch (err) {
      setAcctSettings((p) => ({ ...p, pwStatus: { type: 'error', message: err.response?.data?.error || 'Failed to change password.' } }));
    }
  };

  const linkedIds = useMemo(() => new Set((linked || []).map((d) => d.id)), [linked]);

  const departmentOptions = useMemo(() => linked.map((d) => ({ id: d.id, name: d.name })), [linked]);

  const handleStaffDepartmentChange = async (providerId, departmentId) => {
    setStaffStatus({ type: '', message: '' });
    const nextDept = departmentId ? Number(departmentId) : null;
    try {
      const payload = { departmentId: nextDept };
      if (hospitalProviderId) payload.hospitalId = hospitalProviderId;
      const res = await api.put(`/providers/${providerId}`, payload);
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
    if (!hospitalProviderId) {
      setStaffStatus({ type: 'error', message: 'Hospital provider record not loaded yet. Please refresh and try again.' });
      return;
    }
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
                          to={`/department/${(d.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/login`}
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
                        <Button size="small" variant="outlined" color="warning" startIcon={<EditIcon />} onClick={() => openEditDept(d)}>
                          Edit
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

        <Paper sx={{ p: 3, overflow: 'visible' }}>
          <Typography variant="h6" gutterBottom>
            {t('hospitalAdmin.assignStaff')}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Select a department for each doctor or nurse. Use ＋ to assign the same person to another department on a specific date with shift hours (overlap is blocked).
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
                .map((p) => {
                  const key = `dr-${p.id}`;
                  const extraRows = deptAssignRows[key] || [];
                  return (
                    <React.Fragment key={key}>
                      <TableRow hover>
                        <TableCell>{p.name || '—'}</TableCell>
                        <TableCell>
                          <Chip label={t('hospitalAdmin.chip.doctor')} size="small" color="primary" variant="outlined" />
                        </TableCell>
                        <TableCell>{p.email || '—'}</TableCell>
                        <TableCell>{p.phone || '—'}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TextField
                              select
                              size="small"
                              value={p.department_id || p.departmentId || ''}
                              onChange={(e) => handleStaffDepartmentChange(p.id, e.target.value)}
                              SelectProps={{ displayEmpty: true }}
                              inputProps={{ name: `doctor-dept-${p.id}` }}
                              sx={{ minWidth: 150 }}
                            >
                              <MenuItem value="">{t('hospitalAdmin.unassigned')}</MenuItem>
                              {departmentOptions.map((d) => (
                                <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                              ))}
                            </TextField>
                            <Tooltip title="Add this doctor to another department on a specific date">
                              <IconButton size="small" color="primary" onClick={() => addDeptRow(key)}>
                                <AddIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                        <TableCell>{renderScheduleCell(p.work_schedule, p.id, 'doctor')}</TableCell>
                      </TableRow>
                      {extraRows.map((row) => (
                        <TableRow key={`${key}-x-${row.id}`} sx={{ bgcolor: '#e8f4fd' }}>
                          <TableCell colSpan={6} sx={{ py: 1, pl: 5 }}>
                            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                              <Typography variant="caption" color="primary" fontWeight={700} sx={{ whiteSpace: 'nowrap', mr: 0.5 }}>↳ Also in:</Typography>
                              <TextField
                                select size="small"
                                label="Department"
                                value={row.deptId}
                                onChange={(e) => updateDeptRow(key, row.id, 'deptId', e.target.value)}
                                inputProps={{ name: `doctor-extra-dept-${row.id}` }}
                                sx={{ minWidth: 160 }}
                              >
                                <MenuItem value="">— Select dept —</MenuItem>
                                {departmentOptions.map((d) => (
                                  <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                                ))}
                              </TextField>
                              <TextField
                                type="date" size="small" label="Date"
                                value={row.date}
                                onChange={(e) => updateDeptRow(key, row.id, 'date', e.target.value)}
                                inputProps={{ name: `doctor-extra-date-${row.id}` }}
                                InputLabelProps={{ shrink: true }}
                                sx={{ width: 155 }}
                              />
                              <TextField
                                type="time" size="small" label="Start time"
                                value={row.startTime}
                                onChange={(e) => updateDeptRow(key, row.id, 'startTime', e.target.value)}
                                inputProps={{ name: `doctor-extra-start-${row.id}` }}
                                InputLabelProps={{ shrink: true }}
                                sx={{ width: 120 }}
                              />
                              <TextField
                                type="time" size="small" label="End time"
                                value={row.endTime}
                                onChange={(e) => updateDeptRow(key, row.id, 'endTime', e.target.value)}
                                inputProps={{ name: `doctor-extra-end-${row.id}` }}
                                InputLabelProps={{ shrink: true }}
                                sx={{ width: 120 }}
                              />
                              <Tooltip title="Save all assignments for this person">
                                <IconButton size="small" color="success" onClick={() => saveDeptAssignments(key, 'doctor', p.id)}>
                                  <Box component="span" sx={{ fontWeight: 700, fontSize: 16, lineHeight: 1 }}>✓</Box>
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Remove this row">
                                <IconButton size="small" color="error" onClick={() => removeDeptRow(key, row.id)}>
                                  <CloseIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </React.Fragment>
                  );
                })}
              {nurses.map((n) => {
                const key = `nr-${n.nurse_id}`;
                const extraRows = deptAssignRows[key] || [];
                return (
                  <React.Fragment key={key}>
                    <TableRow hover>
                      <TableCell>{`${n.first_name || ''} ${n.last_name || ''}`.trim() || '—'}</TableCell>
                      <TableCell>
                        <Chip label={t('hospitalAdmin.chip.nurse')} size="small" color="secondary" variant="outlined" />
                      </TableCell>
                      <TableCell>{n.email || '—'}</TableCell>
                      <TableCell>{n.user_phone || '—'}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <TextField
                            select size="small"
                            value={n.department_id || ''}
                            onChange={(e) => handleNurseDepartmentChange(n.nurse_id, e.target.value)}
                            SelectProps={{ displayEmpty: true }}
                            inputProps={{ name: `nurse-dept-${n.nurse_id}` }}
                            sx={{ minWidth: 150 }}
                          >
                            <MenuItem value="">{t('hospitalAdmin.unassigned')}</MenuItem>
                            {departmentOptions.map((d) => (
                              <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                            ))}
                          </TextField>
                          <Tooltip title="Add this nurse to another department on a specific date">
                            <IconButton size="small" color="primary" onClick={() => addDeptRow(key)}>
                              <AddIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                      <TableCell>{renderScheduleCell(n.work_schedule, n.nurse_id, 'nurse')}</TableCell>
                    </TableRow>
                    {extraRows.map((row) => (
                      <TableRow key={`${key}-x-${row.id}`} sx={{ bgcolor: '#f0fff0' }}>
                        <TableCell colSpan={6} sx={{ py: 1, pl: 5 }}>
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                            <Typography variant="caption" color="secondary" fontWeight={700} sx={{ whiteSpace: 'nowrap', mr: 0.5 }}>↳ Also in:</Typography>
                            <TextField
                              select size="small"
                              label="Department"
                              value={row.deptId}
                              onChange={(e) => updateDeptRow(key, row.id, 'deptId', e.target.value)}
                              inputProps={{ name: `nurse-extra-dept-${row.id}` }}
                              sx={{ minWidth: 160 }}
                            >
                              <MenuItem value="">— Select dept —</MenuItem>
                              {departmentOptions.map((d) => (
                                <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                              ))}
                            </TextField>
                            <TextField
                              type="date" size="small" label="Date"
                              value={row.date}
                              onChange={(e) => updateDeptRow(key, row.id, 'date', e.target.value)}
                              inputProps={{ name: `nurse-extra-date-${row.id}` }}
                              InputLabelProps={{ shrink: true }}
                              sx={{ width: 155 }}
                            />
                            <TextField
                              type="time" size="small" label="Start time"
                              value={row.startTime}
                              onChange={(e) => updateDeptRow(key, row.id, 'startTime', e.target.value)}
                              inputProps={{ name: `nurse-extra-start-${row.id}` }}
                              InputLabelProps={{ shrink: true }}
                              sx={{ width: 120 }}
                            />
                            <TextField
                              type="time" size="small" label="End time"
                              value={row.endTime}
                              onChange={(e) => updateDeptRow(key, row.id, 'endTime', e.target.value)}
                              inputProps={{ name: `nurse-extra-end-${row.id}` }}
                              InputLabelProps={{ shrink: true }}
                              sx={{ width: 120 }}
                            />
                            <Tooltip title="Save all assignments for this person">
                              <IconButton size="small" color="success" onClick={() => saveDeptAssignments(key, 'nurse', n.nurse_id)}>
                                <Box component="span" sx={{ fontWeight: 700, fontSize: 16, lineHeight: 1 }}>✓</Box>
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Remove this row">
                              <IconButton size="small" color="error" onClick={() => removeDeptRow(key, row.id)}>
                                <CloseIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                );
              })}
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

        {/* ── Department Catalog ─────────────────────────────────────────── */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Available Departments</Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Click <strong>+ Link</strong> on any department to add it to your hospital. Already-linked departments show a green badge.
          </Typography>

          {/* search */}
          <TextField
            id="admin-dept-search"
            name="dept-search"
            size="small"
            placeholder="Search departments…"
            value={selectedDeptId}
            onChange={(e) => setSelectedDeptId(e.target.value)}
            sx={{ mb: 2, maxWidth: 320 }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
            }}
          />

          {status.message && (
            <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }} onClose={() => setStatus({ type: '', message: '' })}>
              {status.message}
            </Alert>
          )}

          {departments.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No departments in the system catalog yet.</Typography>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 2 }}>
              {departments
                .filter((d) => !selectedDeptId || d.name.toLowerCase().includes(selectedDeptId.toLowerCase()))
                .map((d) => {
                  const isLinked = linkedIds.has(d.id);
                  return (
                    <Paper key={d.id} variant="outlined" sx={{
                      p: 2, borderRadius: 2, position: 'relative',
                      borderColor: isLinked ? 'success.main' : 'divider',
                      bgcolor: isLinked ? 'success.50' : 'background.paper',
                      transition: 'border-color .15s',
                    }}>
                      {isLinked && (
                        <Chip label="Linked" size="small" color="success"
                          sx={{ position: 'absolute', top: 8, right: 8, fontSize: 10, height: 20 }} />
                      )}
                      <Typography variant="subtitle2" fontWeight={700} sx={{ pr: isLinked ? 6 : 0 }}>
                        {d.name}
                      </Typography>
                      {d.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontSize: 12,
                          overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {d.description}
                        </Typography>
                      )}
                      <Box sx={{ mt: 1.5, display: 'flex', gap: 1 }}>
                        {!isLinked ? (
                          <Button size="small" variant="contained" color="primary"
                            disabled={!hospitalProviderId}
                            onClick={() => linkExisting(d.id)}
                            sx={{ fontSize: 11, py: 0.4 }}>
                            + Link
                          </Button>
                        ) : (
                          <Button size="small" variant="outlined" color="error"
                            onClick={() => unlink(d.id)}
                            sx={{ fontSize: 11, py: 0.4 }}>
                            Remove
                          </Button>
                        )}
                      </Box>
                    </Paper>
                  );
                })}
            </Box>
          )}
        </Paper>

        {/* ── Billing & Subscriptions ──────────────────────────────── */}
        <Paper sx={{ p: 3 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <CreditCardIcon color="primary" />
            <Typography variant="h6">Billing &amp; Subscriptions</Typography>
            <Box sx={{ flex: 1 }} />
            <Button size="small" variant="outlined" startIcon={<TrendingUpIcon />}
              onClick={() => loadBilling(hospitalProviderId)} disabled={billingLoading}>
              Refresh
            </Button>
          </Stack>

          {/* Summary cards */}
          {billingReport && (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2, mb: 3 }}>
              {[
                { label: 'Total Revenue', value: billingReport.total_revenue, color: 'success.main' },
                { label: 'Collected', value: billingReport.collected_revenue, color: 'primary.main' },
                { label: 'Pending', value: billingReport.pending_revenue, color: 'warning.main' },
                { label: 'Net Profit', value: billingReport.net_profit, color: billingReport.net_profit >= 0 ? 'success.main' : 'error.main' },
                { label: 'Active Depts', value: billingReport.active_departments, color: 'text.primary', isCnt: true },
              ].map((card) => (
                <Paper key={card.label} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">{card.label}</Typography>
                  <Typography variant="h6" sx={{ color: card.color, fontWeight: 700 }}>
                    {card.isCnt ? card.value : `₹${Number(card.value || 0).toLocaleString('en-IN')}`}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )}

          {/* Expiry alerts */}
          {billingData.filter((d) => d.subscription_expiry && new Date(d.subscription_expiry) <= new Date(Date.now() + 7 * 86400000)).map((d) => (
            <Alert key={d.department_id} severity="warning" sx={{ mb: 1 }}>
              ⚠ <strong>{d.department_name}</strong> — {d.plan_name || d.plan_tier || 'Subscription'} expires on{' '}
              {new Date(d.subscription_expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Alert>
          ))}

          {/* Department billing table */}
          {billingLoading ? (
            <Typography variant="body2" color="text.secondary">Loading billing data…</Typography>
          ) : billingData.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No departments linked yet.</Typography>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Department</strong></TableCell>
                    <TableCell align="right"><strong>Revenue (MTD)</strong></TableCell>
                    <TableCell align="right"><strong>Collected</strong></TableCell>
                    <TableCell align="right"><strong>Pending</strong></TableCell>
                    <TableCell><strong>Plan</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {billingData.map((d) => (
                    <TableRow key={d.department_id} hover>
                      <TableCell>{d.department_name}</TableCell>
                      <TableCell align="right">₹{Number(d.revenue || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell align="right">₹{Number(d.collected || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell align="right">₹{Number(d.pending || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell>
                        {d.plan_tier ? (
                          <Chip
                            label={d.plan_tier}
                            size="small"
                            color={d.plan_tier === 'ENTERPRISE' ? 'secondary' : d.plan_tier === 'PREMIUM' ? 'primary' : d.plan_tier === 'STANDARD' ? 'info' : 'default'}
                          />
                        ) : <Typography variant="caption" color="text.secondary">—</Typography>}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={d.subscription_status || 'No Plan'}
                          size="small"
                          color={d.subscription_status === 'ACTIVE' ? 'success' : d.subscription_status === 'EXPIRED' ? 'error' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant={d.subscription_status === 'ACTIVE' ? 'outlined' : 'contained'}
                          color={d.subscription_status === 'ACTIVE' ? 'primary' : 'success'}
                          onClick={() => openSubscribeDialog({ id: d.department_id, name: d.department_name })}
                          sx={{ fontSize: 11, py: 0.3 }}
                        >
                          {d.subscription_status === 'ACTIVE' ? 'Change Plan' : 'Subscribe'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </Paper>
      </Stack>

      {/* ── Subscribe / Change Plan Dialog ─────────────────── */}
      <Dialog open={subscribeDialog.open} onClose={() => setSubscribeDialog((p) => ({ ...p, open: false }))} maxWidth="sm" fullWidth>
        <DialogTitle>Subscribe Department — {subscribeDialog.departmentName}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {subscribeDialog.status.message && (
              <Alert severity={subscribeDialog.status.type === 'error' ? 'error' : 'success'}>
                {subscribeDialog.status.message}
              </Alert>
            )}
            {subscribeDialog.loading && subscribeDialog.plans.length === 0 ? (
              <Typography variant="body2" color="text.secondary">Loading plans…</Typography>
            ) : (
              <>
                <TextField
                  select
                  id="admin-subscribe-plan-tier"
                  label="Plan Tier"
                  size="small"
                  fullWidth
                  SelectProps={{ native: true }}
                  value={subscribeDialog.selectedTier}
                  onChange={(e) => setSubscribeDialog((p) => ({ ...p, selectedTier: e.target.value }))}
                  inputProps={{ name: 'plan-tier' }}
                >
                  {subscribeDialog.plans.map((p) => (
                    <option key={p.plan_tier} value={p.plan_tier}>
                      {p.plan_name} — ₹{Number(p.monthly_fee).toLocaleString('en-IN')}/mo
                    </option>
                  ))}
                </TextField>
                <TextField
                  select
                  id="admin-subscribe-billing-cycle"
                  label="Billing Cycle"
                  size="small"
                  fullWidth
                  SelectProps={{ native: true }}
                  value={subscribeDialog.billingCycle}
                  onChange={(e) => setSubscribeDialog((p) => ({ ...p, billingCycle: e.target.value }))}
                  inputProps={{ name: 'billing-cycle' }}
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly (3 months)</option>
                  <option value="YEARLY">Yearly (save ~17%)</option>
                </TextField>
                {subscribeDialog.plans.length > 0 && (() => {
                  const sel = subscribeDialog.plans.find((p) => p.plan_tier === subscribeDialog.selectedTier);
                  if (!sel) return null;
                  const amt = subscribeDialog.billingCycle === 'YEARLY'
                    ? (sel.yearly_fee || sel.monthly_fee * 12)
                    : sel.monthly_fee;
                  const gst = Math.round(amt * 0.18 * 100) / 100;
                  return (
                    <Box sx={{ bgcolor: 'action.hover', p: 1.5, borderRadius: 1 }}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2">Base fee:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{Number(amt).toLocaleString('en-IN')}</Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2">GST (18%):</Typography>
                        <Typography variant="body2">₹{Number(gst).toLocaleString('en-IN')}</Typography>
                      </Stack>
                      <Divider sx={{ my: 0.5 }} />
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" fontWeight={700}>Total:</Typography>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          ₹{Number(amt + gst).toLocaleString('en-IN')}
                        </Typography>
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        Modules: {(sel.modules_included || []).join(', ')}
                      </Typography>
                    </Box>
                  );
                })()}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSubscribeDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubscribe}
            disabled={subscribeDialog.loading || subscribeDialog.plans.length === 0}
          >
            {subscribeDialog.loading ? 'Processing…' : 'Confirm Subscription'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Edit Department Dialog ──────────────────────────────── */}
      <Dialog open={editDeptDialog.open} onClose={() => setEditDeptDialog((p) => ({ ...p, open: false }))} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Department — {editDeptDialog.dept?.name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {editDeptDialog.status.message && (
              <Alert severity={editDeptDialog.status.type === 'error' ? 'error' : 'success'}>
                {editDeptDialog.status.message}
              </Alert>
            )}

            {/* ── Department name ─────────────────────────────────────── */}
            <Typography variant="subtitle2">Department Name</Typography>
            <TextField
              label="Department Name"
              required
              fullWidth
              size="small"
              value={editDeptDialog.name}
              onChange={(e) => setEditDeptDialog((p) => ({ ...p, name: e.target.value }))}
            />

            <Divider />

            {/* ── Per-user credentials ───────────────────────────────── */}
            <Typography variant="subtitle2">Portal User Credentials</Typography>
            <Typography variant="caption" color="text.secondary">
              Change the login username (email) and/or password for each department portal user.
            </Typography>
            {editDeptDialog.deptUsers.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>No portal users registered yet.</Typography>
            )}
            {editDeptDialog.deptUsers.map((u) => {
              const edit = editDeptDialog.userEdits[u.id] || {};
              return (
                <Paper key={u.id} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip label={u.role} size="small" variant="outlined" />
                      <Typography variant="body2" color="text.secondary">Current: <strong>{u.email}</strong></Typography>
                    </Stack>
                    {edit.status?.message && (
                      <Alert severity={edit.status.type === 'error' ? 'error' : 'success'} sx={{ py: 0 }}>
                        {edit.status.message}
                      </Alert>
                    )}
                    <TextField
                      label="Username (Email)"
                      size="small"
                      fullWidth
                      type="email"
                      value={edit.newEmail || ''}
                      onChange={(e) => setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [u.id]: { ...p.userEdits[u.id], newEmail: e.target.value } } }))}
                    />
                    <TextField
                      label="New Password"
                      size="small"
                      fullWidth
                      type={edit.showPw ? 'text' : 'password'}
                      value={edit.newPassword || ''}
                      placeholder="Leave blank to keep current"
                      onChange={(e) => setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [u.id]: { ...p.userEdits[u.id], newPassword: e.target.value } } }))}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setEditDeptDialog((p) => ({ ...p, userEdits: { ...p.userEdits, [u.id]: { ...p.userEdits[u.id], showPw: !p.userEdits[u.id]?.showPw } } }))}>
                              {edit.showPw ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <Button
                      variant="contained"
                      size="small"
                      disabled={edit.saving}
                      onClick={() => saveDeptUserCredentials(u.id)}
                      sx={{ alignSelf: 'flex-start' }}
                    >
                      {edit.saving ? 'Saving…' : 'Update Credentials'}
                    </Button>
                  </Stack>
                </Paper>
              );
            })}

            <Divider />

            {/* ── Bulk-reset password (all users) ─────────────────────── */}
            <Typography variant="subtitle2">Bulk Password Reset</Typography>
            <Typography variant="caption" color="text.secondary">
              Force-reset the password for <strong>all</strong> portal users of this department at once.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="New Password (all users)"
                type="password"
                size="small"
                fullWidth
                value={editDeptDialog.newPassword}
                onChange={(e) => setEditDeptDialog((p) => ({ ...p, newPassword: e.target.value }))}
              />
              <TextField
                label="Confirm Password"
                type="password"
                size="small"
                fullWidth
                value={editDeptDialog.confirmPassword}
                onChange={(e) => setEditDeptDialog((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDeptDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
          <Button variant="contained" onClick={saveEditDept}>Save Name / Bulk Reset</Button>
        </DialogActions>
      </Dialog>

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
            <Box sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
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
            </Box>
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
