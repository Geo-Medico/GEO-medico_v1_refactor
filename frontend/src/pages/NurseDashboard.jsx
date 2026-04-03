import React, { useState, useEffect } from 'react';
import {
  Box, Container, Grid, Paper, Typography, Chip, Button,
  Table, TableHead, TableRow, TableCell, TableBody,
  LinearProgress, Alert, Divider, Stack, Tab, Tabs,
  TextField, MenuItem, CircularProgress,
} from '@mui/material';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import StarIcon from '@mui/icons-material/Star';
import BadgeIcon from '@mui/icons-material/Badge';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { useTranslation } from 'react-i18next';

// ---- helpers ----------------------------------------------------------------
const priorityColor = (p) => ({ URGENT: 'error', HIGH: 'warning', MEDIUM: 'info', LOW: 'default' }[p] || 'default');
const statusColor = (s) => ({
  PENDING: 'warning', IN_PROGRESS: 'info', COMPLETED: 'success',
  OVERDUE: 'error', CANCELLED: 'default',
}[s] || 'default');
const shiftColor = (s) => ({ SCHEDULED: 'info', ACTIVE: 'success', COMPLETED: 'default', ABSENT: 'error' }[s] || 'default');

const StatCard = ({ icon, label, value, color = 'primary.main' }) => (
  <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
    <Box sx={{ color, fontSize: 36 }}>{icon}</Box>
    <Box>
      <Typography variant="h5" fontWeight={700}>{value ?? '—'}</Typography>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Box>
  </Paper>
);

// ---- component --------------------------------------------------------------
const NurseDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [caseload, setCaseload] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Profile edit state
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saveStatus, setSaveStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [caseRes, profileRes] = await Promise.all([
        api.get('/nurses/me/caseload'),
        api.get('/nurses/me'),
      ]);
      setCaseload(caseRes.data);
      setProfile(profileRes.data.nurse);
      setEditForm({
        specialization: profileRes.data.nurse.specialization || '',
        qualification: profileRes.data.nurse.qualification || '',
        licenseNumber: profileRes.data.nurse.license_number || '',
        licenseIssuingAuthority: profileRes.data.nurse.license_issuing_authority || '',
        licenseValidFrom: profileRes.data.nurse.license_valid_from ? profileRes.data.nurse.license_valid_from.split('T')[0] : '',
        licenseValidUntil: profileRes.data.nurse.license_valid_until ? profileRes.data.nurse.license_valid_until.split('T')[0] : '',
        employmentType: profileRes.data.nurse.employment_type || '',
        preferredShift: profileRes.data.nurse.preferred_shift || '',
        maxHoursPerWeek: profileRes.data.nurse.max_hours_per_week ?? 40,
        availabilityStatus: profileRes.data.nurse.availability_status || 'AVAILABLE',
        availableForTelehealth: profileRes.data.nurse.available_for_telehealth ?? true,
        availableForHomeVisits: profileRes.data.nurse.available_for_home_visits ?? false,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load nurse data');
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    setSaveStatus({ type: '', message: '' });
    try {
      await api.put(`/nurses/${profile.nurse_id}`, editForm);
      setSaveStatus({ type: 'success', message: 'Profile updated successfully' });
      setEditMode(false);
      await loadData();
    } catch (err) {
      setSaveStatus({ type: 'error', message: err.response?.data?.error || 'Failed to save' });
    }
  };

  if (loading) return <Box sx={{ p: 4 }}><LinearProgress /></Box>;

  if (error) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
        <Button sx={{ mt: 2 }} onClick={loadData}>Retry</Button>
      </Container>
    );
  }

  const tasks = caseload?.tasks || [];
  const assignments = caseload?.assignments || [];
  const shifts = caseload?.upcoming_shifts || [];
  const perf = caseload?.latest_performance;

  const overdueTasks = tasks.filter((t) => t.status === 'OVERDUE').length;
  const urgentTasks = tasks.filter((t) => t.priority === 'URGENT').length;

  return (
    <Container maxWidth="lg" sx={{ mt: 2 }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            {t('nurse.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Welcome, {user?.firstName || profile?.first_name || user?.email}
            {profile?.specialization ? ` · ${profile.specialization}` : ''}
          </Typography>
        </Box>
        <Chip
          label={profile?.availability_status?.replace(/_/g, ' ') || 'Unknown'}
          color={
            profile?.availability_status === 'AVAILABLE' ? 'success'
              : profile?.availability_status === 'ON_DUTY' ? 'primary'
              : profile?.availability_status === 'ON_LEAVE' ? 'warning'
              : 'default'
          }
          sx={{ fontWeight: 700, fontSize: 14, px: 1 }}
        />
      </Box>

      {/* Summary cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <StatCard icon={<PeopleIcon fontSize="inherit" />} label={t('nurse.stat.activePatients')} value={assignments.length} color="primary.main" />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard icon={<AssignmentIcon fontSize="inherit" />} label={t('nurse.stat.pendingTasks')} value={tasks.length} color="info.main" />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard icon={<WarningAmberIcon fontSize="inherit" />} label={t('nurse.stat.overdue')} value={overdueTasks} color={overdueTasks > 0 ? 'error.main' : 'success.main'} />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard icon={<AccessTimeIcon fontSize="inherit" />} label={t('nurse.stat.upcomingShifts')} value={shifts.length} color="secondary.main" />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label={t('nurse.tab.tasks')} />
          <Tab label={t('nurse.tab.myPatients')} />
          <Tab label={t('nurse.tab.shifts')} />
          <Tab label={t('nurse.tab.performance')} />
          <Tab label={t('nurse.tab.profile')} />
        </Tabs>
      </Paper>

      {/* ── Tab 0: Tasks ─────────────────────────────────────────── */}
      {tab === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('nurse.tasks.heading')}
            {urgentTasks > 0 && (
              <Chip size="small" label={`${urgentTasks} ${t('nurse.tasks.urgent')}`} color="error" sx={{ ml: 1 }} />
            )}
          </Typography>
          {tasks.length === 0 ? (
            <Typography color="text.secondary">{t('nurse.tasks.none')}</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Task</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Due</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.task_id} hover sx={{ bgcolor: t.status === 'OVERDUE' ? 'error.50' : undefined }}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{t.title}</Typography>
                      {t.description && (
                        <Typography variant="caption" color="text.secondary">{t.description}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {t.patient_first ? `${t.patient_first} ${t.patient_last}` : '—'}
                    </TableCell>
                    <TableCell>{t.task_type?.replace(/_/g, ' ')}</TableCell>
                    <TableCell>
                      <Chip size="small" label={t.priority} color={priorityColor(t.priority)} />
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={t.status} color={statusColor(t.status)} />
                    </TableCell>
                    <TableCell>
                      {t.due_at ? new Date(t.due_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>
      )}

      {/* ── Tab 1: My Patients ───────────────────────────────────── */}
      {tab === 1 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>{t('nurse.patients.heading')}</Typography>
          {assignments.length === 0 ? (
            <Typography color="text.secondary">{t('nurse.patients.none')}</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Patient</TableCell>
                  <TableCell>Gender</TableCell>
                  <TableCell>Blood Group</TableCell>
                  <TableCell>Assignment Type</TableCell>
                  <TableCell>Assigned</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assignments.map((a) => (
                  <TableRow key={a.assignment_id} hover>
                    <TableCell fontWeight={500}>{a.first_name} {a.last_name}</TableCell>
                    <TableCell>{a.gender || '—'}</TableCell>
                    <TableCell>{a.blood_group || '—'}</TableCell>
                    <TableCell>
                      <Chip size="small" label={a.assignment_type} color={a.assignment_type === 'PRIMARY' ? 'primary' : 'default'} />
                    </TableCell>
                    <TableCell>
                      {a.assigned_at ? new Date(a.assigned_at).toLocaleDateString('en-IN') : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>
      )}

      {/* ── Tab 2: Shifts ────────────────────────────────────────── */}
      {tab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>{t('nurse.shifts.heading')}</Typography>
          {shifts.length === 0 ? (
            <Typography color="text.secondary">{t('nurse.shifts.none')}</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Start</TableCell>
                  <TableCell>End</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shifts.map((s) => (
                  <TableRow key={s.shift_id} hover>
                    <TableCell>{new Date(s.shift_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</TableCell>
                    <TableCell>{s.shift_type}</TableCell>
                    <TableCell>{s.start_time}</TableCell>
                    <TableCell>{s.end_time}</TableCell>
                    <TableCell><Chip size="small" label={s.status} color={shiftColor(s.status)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>
      )}

      {/* ── Tab 3: Performance ───────────────────────────────────── */}
      {tab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>{t('nurse.perf.heading')}</Typography>
          {!perf ? (
            <Typography color="text.secondary">{t('nurse.perf.none')}</Typography>
          ) : (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">{t('nurse.perf.period')}</Typography>
                <Typography>
                  {new Date(perf.evaluation_period_start).toLocaleDateString('en-IN')} –{' '}
                  {new Date(perf.evaluation_period_end).toLocaleDateString('en-IN')}
                </Typography>
              </Grid>
              {[
                { id: 'overall', label: t('nurse.perf.overall'), value: perf.overall_rating, max: 5 },
                { id: 'care', label: t('nurse.perf.patientCare'), value: perf.patient_care_rating, max: 5 },
                { id: 'sat', label: t('nurse.perf.satisfaction'), value: perf.patient_satisfaction_score, max: 5 },
              ].map(({ id, label, value, max }) => (
                <Grid item xs={12} sm={4} key={id}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <StarIcon fontSize="small" sx={{ color: 'warning.main' }} />
                    <Typography fontWeight={700}>{value ?? '—'} / {max}</Typography>
                  </Box>
                  {value != null && (
                    <LinearProgress variant="determinate" value={(value / max) * 100} sx={{ mt: 0.5, height: 6, borderRadius: 3 }} />
                  )}
                </Grid>
              ))}
              <Grid item xs={6} sm={3}>
                <Typography variant="body2" color="text.secondary">{t('nurse.perf.tasksCompleted')}</Typography>
                <Typography fontWeight={700}>{perf.tasks_completed ?? '—'}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="body2" color="text.secondary">{t('nurse.perf.onTime')}</Typography>
                <Typography fontWeight={700}>
                  {perf.tasks_completed ? Math.round((perf.tasks_on_time / perf.tasks_completed) * 100) : '—'}%
                </Typography>
              </Grid>
            </Grid>
          )}
        </Paper>
      )}

      {/* ── Tab 4: My Profile ────────────────────────────────────── */}
      {tab === 4 && profile && (
        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6">{t('nurse.tab.profile')}</Typography>
            {!editMode ? (
              <Button variant="outlined" onClick={() => setEditMode(true)}>{t('nurse.editProfile')}</Button>
            ) : (
              <Stack direction="row" spacing={1}>
                <Button variant="contained" onClick={saveProfile}>{t('common.save')}</Button>
                <Button variant="text" onClick={() => { setEditMode(false); setSaveStatus({ type: '', message: '' }); }}>{t('common.cancel')}</Button>
              </Stack>
            )}
          </Box>

          {saveStatus.message && (
            <Alert severity={saveStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
              {saveStatus.message}
            </Alert>
          )}

          {/* Read-only fields */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">{t('nurse.profile.regNum')}</Typography>
              <Typography fontWeight={500}>{profile.registration_number || '—'}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">{t('nurse.profile.council')}</Typography>
              <Typography fontWeight={500}>{profile.nursing_council_registration || '—'}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">{t('nurse.profile.licVerified')}</Typography>
              <Chip size="small" label={profile.license_verified ? 'Verified' : 'Pending'} color={profile.license_verified ? 'success' : 'warning'} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">{t('nurse.profile.profileVerified')}</Typography>
              <Chip size="small" label={profile.is_verified ? 'Verified' : 'Pending'} color={profile.is_verified ? 'success' : 'warning'} />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          {/* Editable fields */}
          {editMode ? (
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label={t('nurse.qualification')} fullWidth
                  value={editForm.qualification}
                  onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                  placeholder="B.Sc Nursing, GNM, ANM"
                />
                <TextField
                  label={t('nurse.specialization')} fullWidth
                  value={editForm.specialization}
                  onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label={t('nurse.licenseNumber')} fullWidth
                  value={editForm.licenseNumber}
                  onChange={(e) => setEditForm({ ...editForm, licenseNumber: e.target.value })}
                />
                <TextField
                  label={t('nurse.profile.authority')} fullWidth
                  value={editForm.licenseIssuingAuthority}
                  onChange={(e) => setEditForm({ ...editForm, licenseIssuingAuthority: e.target.value })}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label={t('nurse.profile.licenseFrom')} type="date" fullWidth
                  value={editForm.licenseValidFrom}
                  onChange={(e) => setEditForm({ ...editForm, licenseValidFrom: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label={t('nurse.profile.licenseUntil')} type="date" fullWidth
                  value={editForm.licenseValidUntil}
                  onChange={(e) => setEditForm({ ...editForm, licenseValidUntil: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select label={t('nurse.employmentType')} fullWidth
                  value={editForm.employmentType}
                  onChange={(e) => setEditForm({ ...editForm, employmentType: e.target.value })}>
                  {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (
                    <MenuItem key={v} value={v}>{v.replace('_', ' ')}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select label={t('nurse.shift')} fullWidth
                  value={editForm.preferredShift}
                  onChange={(e) => setEditForm({ ...editForm, preferredShift: e.target.value })}>
                  {['DAY','NIGHT','ROTATING','FLEXIBLE'].map((v) => (
                    <MenuItem key={v} value={v}>{v}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select label={t('nurse.availability')} fullWidth
                  value={editForm.availabilityStatus}
                  onChange={(e) => setEditForm({ ...editForm, availabilityStatus: e.target.value })}>
                  {['AVAILABLE','ON_DUTY','ON_BREAK','OFF_DUTY','ON_LEAVE','UNAVAILABLE'].map((v) => (
                    <MenuItem key={v} value={v}>{v.replace(/_/g, ' ')}</MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          ) : (
            <Grid container spacing={2}>
              {[
                { id: 'qual', label: t('nurse.qualification'), value: profile.qualification },
                { id: 'spec', label: t('nurse.specialization'), value: profile.specialization },
                { id: 'exp', label: t('nurse.profile.experience'), value: profile.experience_years != null ? `${profile.experience_years} yrs` : null },
                { id: 'emp', label: t('nurse.employmentType'), value: profile.employment_type?.replace('_', ' ') },
                { id: 'shift', label: t('nurse.shift'), value: profile.preferred_shift },
                { id: 'hrs', label: t('nurse.profile.maxHours'), value: profile.max_hours_per_week },
                { id: 'lic', label: t('nurse.licenseNumber'), value: profile.license_number },
                { id: 'auth', label: t('nurse.profile.authority'), value: profile.license_issuing_authority },
                { id: 'from', label: t('nurse.profile.licenseFrom'), value: profile.license_valid_from ? new Date(profile.license_valid_from).toLocaleDateString('en-IN') : null },
                { id: 'until', label: t('nurse.profile.licenseUntil'), value: profile.license_valid_until ? new Date(profile.license_valid_until).toLocaleDateString('en-IN') : null },
                { id: 'tel', label: t('nurse.profile.telehealth'), value: profile.available_for_telehealth ? 'Available' : 'Not available' },
                { id: 'home', label: t('nurse.profile.homeVisits'), value: profile.available_for_home_visits ? 'Available' : 'Not available' },
              ].map(({ id, label, value }) => (
                <Grid item xs={12} sm={6} md={4} key={id}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography fontWeight={500}>{value || '—'}</Typography>
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>
      )}
    </Container>
  );
};

export default NurseDashboard;
