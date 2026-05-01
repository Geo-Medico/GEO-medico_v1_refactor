import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Stack,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ScienceIcon from '@mui/icons-material/Science';
import BusinessIcon from '@mui/icons-material/Business';
import VerifiedIcon from '@mui/icons-material/Verified';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const LAB_CATEGORIES = [
  'Allergy', 'Biochemistry', 'Cardiology', 'Endocrinology', 'Gastroenterology',
  'Hematology', 'Immunology', 'Microbiology', 'Neurology', 'Obstetrics',
  'Oncology', 'Ophthalmology', 'Paediatrics', 'Pulmonology', 'Radiology',
  'Stool', 'Toxicology', 'Urinalysis', 'Vitals',
];

const CATEGORY_COLORS = {
  Allergy: 'warning', Biochemistry: 'primary', Cardiology: 'error',
  Endocrinology: 'secondary', Gastroenterology: 'success', Hematology: 'error',
  Immunology: 'primary', Microbiology: 'success', Neurology: 'secondary',
  Obstetrics: 'warning', Oncology: 'error', Ophthalmology: 'info',
  Paediatrics: 'success', Pulmonology: 'info', Radiology: 'default',
  Stool: 'default', Toxicology: 'warning', Urinalysis: 'info', Vitals: 'primary',
};

const VIEWS = [
  { key: 'dashboard', icon: '📊' },
  { key: 'labs', icon: '🏥' },
  { key: 'onboard', icon: '➕' },
  { key: 'users', icon: '👤' },
  { key: 'settings', icon: '⚙️' },
];

const empty = (o) => !o || !Object.values(o).some(Boolean);

export default function LabAdmin() {
  const { user, updateUser } = useAuth();
  const { t } = useTranslation();
  const [view, setView] = useState('dashboard');

  // Labs list
  const [labs, setLabs] = useState([]);
  const [labsLoading, setLabsLoading] = useState(false);
  const [labsError, setLabsError] = useState('');

  // Onboard form
  const [onboardForm, setOnboardForm] = useState({
    name: '', email: '', phone: '', address: '', city: '', state: '',
    zip_code: '', license_number: '', bio: '', categories: [],
    userEmail: '', userPassword: '', userFirstName: '', userLastName: '',
    showPw: false,
  });
  const [onboardStatus, setOnboardStatus] = useState({ type: '', message: '' });
  const [onboardLoading, setOnboardLoading] = useState(false);

  // Edit dialog
  const [editDialog, setEditDialog] = useState({ open: false, lab: null });
  const [editForm, setEditForm] = useState({});
  const [editStatus, setEditStatus] = useState({ type: '', message: '' });
  const [editLoading, setEditLoading] = useState(false);

  // Add user to lab dialog
  const [userDialog, setUserDialog] = useState({ open: false, lab: null });
  const [userForm, setUserForm] = useState({ email: '', password: '', firstName: '', lastName: '', showPw: false });
  const [userStatus, setUserStatus] = useState({ type: '', message: '' });
  const [userLoading, setUserLoading] = useState(false);

  // Lab users list
  const [labUsers, setLabUsers] = useState([]);
  const [labUsersLoading, setLabUsersLoading] = useState(false);

  // Account settings
  const [acct, setAcct] = useState({
    firstName: user?.first_name || user?.firstName || '',
    lastName: user?.last_name || user?.lastName || '',
    currentPassword: '', newPassword: '', confirmPassword: '',
    showCurrent: false, showNew: false, showConfirm: false,
    nameStatus: { type: '', message: '' },
    pwStatus: { type: '', message: '' },
  });

  // Stats
  const [stats, setStats] = useState({ total: 0, active: 0, verified: 0 });

  useEffect(() => {
    if (view === 'dashboard' || view === 'labs') fetchLabs();
    if (view === 'users') fetchLabUsers();
  }, [view]);

  const fetchLabs = async () => {
    setLabsLoading(true);
    setLabsError('');
    try {
      const res = await api.get('/providers?type=lab');
      const data = res.data?.providers || res.data || [];
      setLabs(data);
      setStats({
        total: data.length,
        active: data.filter((l) => l.is_active).length,
        verified: data.filter((l) => l.is_verified || l.is_lab_verified).length,
      });
    } catch {
      setLabsError(t('la.loadFail'));
    } finally {
      setLabsLoading(false);
    }
  };

  const fetchLabUsers = async () => {
    setLabUsersLoading(true);
    try {
      const res = await api.get('/users?role=lab');
      setLabUsers(res.data?.users || res.data || []);
    } catch {
      setLabUsers([]);
    } finally {
      setLabUsersLoading(false);
    }
  };

  const handleOnboard = async (e) => {
    e.preventDefault();
    const { name, email, phone, address, city, state, zip_code, license_number, bio, categories,
      userEmail, userPassword, userFirstName, userLastName } = onboardForm;
    if (!name || !userEmail || !userPassword || !userFirstName || !userLastName) {
      setOnboardStatus({ type: 'error', message: t('la.onboard.required') });
      return;
    }
    setOnboardLoading(true);
    setOnboardStatus({ type: '', message: '' });
    try {
      // Step 1: Create lab provider
      const provRes = await api.post('/providers', {
        name, email, phone, address, city, state, zip_code, license_number, bio,
        type: 'lab',
        specialization: categories.join(', '),
        is_active: true,
        is_lab_verified: false,
      });
      const providerId = provRes.data?.provider?.id;

      // Step 2: Create lab user account
      await api.post('/auth/register', {
        email: userEmail,
        password: userPassword,
        firstName: userFirstName,
        lastName: userLastName,
        role: 'lab',
        phone,
        providerId,
      });

      setOnboardStatus({ type: 'success', message: `Lab "${name}" onboarded successfully! User account created for ${userEmail}.` });
      setOnboardForm({
        name: '', email: '', phone: '', address: '', city: '', state: '',
        zip_code: '', license_number: '', bio: '', categories: [],
        userEmail: '', userPassword: '', userFirstName: '', userLastName: '', showPw: false,
      });
      fetchLabs();
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || t('la.onboard.fail');
      setOnboardStatus({ type: 'error', message: msg });
    } finally {
      setOnboardLoading(false);
    }
  };

  const toggleCategory = (cat) => {
    setOnboardForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const toggleEditCategory = (cat) => {
    setEditForm((prev) => {
      const cats = parseCategories(prev.specialization || '');
      const next = cats.includes(cat) ? cats.filter((c) => c !== cat) : [...cats, cat];
      return { ...prev, specialization: next.join(', ') };
    });
  };

  const parseCategories = (str) => str ? str.split(',').map((s) => s.trim()).filter(Boolean) : [];

  const openEdit = (lab) => {
    setEditForm({
      name: lab.name || '',
      email: lab.email || '',
      phone: lab.phone || '',
      address: lab.address || '',
      city: lab.city || '',
      state: lab.state || '',
      zip_code: lab.zip_code || '',
      license_number: lab.license_number || '',
      bio: lab.bio || '',
      specialization: lab.specialization || '',
      is_active: lab.is_active !== false,
      is_verified: lab.is_verified || false,
      is_lab_verified: lab.is_lab_verified || false,
      discount_percent: lab.discount_percent || 0,
    });
    setEditStatus({ type: '', message: '' });
    setEditDialog({ open: true, lab });
  };

  const handleEditSave = async () => {
    setEditLoading(true);
    setEditStatus({ type: '', message: '' });
    try {
      await api.put(`/providers/${editDialog.lab.id}`, editForm);
      setEditStatus({ type: 'success', message: t('la.edit.success') });
      fetchLabs();
      setTimeout(() => setEditDialog({ open: false, lab: null }), 1000);
    } catch (err) {
      setEditStatus({ type: 'error', message: err.response?.data?.error || t('la.edit.fail') });
    } finally {
      setEditLoading(false);
    }
  };

  const toggleActive = async (lab) => {
    try {
      await api.put(`/providers/${lab.id}`, { is_active: !lab.is_active });
      fetchLabs();
    } catch {
      // ignore
    }
  };

  const toggleVerified = async (lab) => {
    try {
      await api.put(`/providers/${lab.id}`, { is_lab_verified: !lab.is_lab_verified, is_verified: !lab.is_verified });
      fetchLabs();
    } catch {
      // ignore
    }
  };

  const openAddUser = (lab) => {
    setUserForm({ email: '', password: '', firstName: '', lastName: '', showPw: false });
    setUserStatus({ type: '', message: '' });
    setUserDialog({ open: true, lab });
  };

  const handleAddUser = async () => {
    const { email, password, firstName, lastName } = userForm;
    if (!email || !password || !firstName || !lastName) {
      setUserStatus({ type: 'error', message: t('la.addUser.required') });
      return;
    }
    setUserLoading(true);
    setUserStatus({ type: '', message: '' });
    try {
      await api.post('/auth/register', {
        email, password, firstName, lastName, role: 'lab',
        phone: userDialog.lab?.phone,
        providerId: userDialog.lab?.id,
      });
      setUserStatus({ type: 'success', message: t('la.addUser.success', { email }) });
      setUserForm({ email: '', password: '', firstName: '', lastName: '', showPw: false });
      fetchLabUsers();
    } catch (err) {
      setUserStatus({ type: 'error', message: err.response?.data?.error || t('la.addUser.fail') });
    } finally {
      setUserLoading(false);
    }
  };

  const handleNameSave = async () => {
    setAcct((prev) => ({ ...prev, nameStatus: { type: '', message: '' } }));
    try {
      await api.put(`/users/${user.id}`, { firstName: acct.firstName, lastName: acct.lastName });
      updateUser({ ...user, first_name: acct.firstName, last_name: acct.lastName });
      setAcct((prev) => ({ ...prev, nameStatus: { type: 'success', message: t('la.settings.nameSaved') } }));
    } catch {
      setAcct((prev) => ({ ...prev, nameStatus: { type: 'error', message: t('la.settings.nameFail') } }));
    }
  };

  const handlePwSave = async () => {
    if (acct.newPassword !== acct.confirmPassword) {
      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: t('la.settings.pwMismatch') } }));
      return;
    }
    if (acct.newPassword.length < 8) {
      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: t('la.settings.pwShort') } }));
      return;
    }
    try {
      await api.post(`/users/${user.id}/change-password`, {
        currentPassword: acct.currentPassword, newPassword: acct.newPassword,
      });
      setAcct((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '', pwStatus: { type: 'success', message: t('la.settings.pwSaved') } }));
    } catch (err) {
      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: err.response?.data?.error || t('la.settings.pwFail') } }));
    }
  };

  // ── Sidebar ──────────────────────────────────────────────────────────────
  const Sidebar = () => (
    <Paper elevation={2} sx={{ width: 220, minHeight: '100%', borderRadius: 3, p: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <ScienceIcon color="primary" />
        <Typography variant="subtitle1" fontWeight={700} color="primary.main">{t('la.sidebar.title')}</Typography>
      </Box>
      {VIEWS.map((v) => (
        <Button
          key={v.key}
          onClick={() => setView(v.key)}
          variant={view === v.key ? 'contained' : 'text'}
          color={view === v.key ? 'primary' : 'inherit'}
          sx={{ justifyContent: 'flex-start', borderRadius: 2, textTransform: 'none', fontWeight: view === v.key ? 700 : 400 }}
          startIcon={<Typography>{v.icon}</Typography>}
          fullWidth
        >
          {t('la.nav.' + v.key)}
        </Button>
      ))}
      <Box sx={{ flexGrow: 1 }} />
      <Typography variant="caption" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
        {user?.email}
      </Typography>
    </Paper>
  );

  // ── Dashboard ──────────────────────────────────────────────────────────
  const Dashboard = () => (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.dash.title')}</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={4}>
        {[
          { label: t('la.dash.totalLabs'), value: stats.total, icon: '🏥', color: '#1565C0' },
          { label: t('la.dash.activeLabs'), value: stats.active, icon: '✅', color: '#2E7D32' },
          { label: t('la.dash.verifiedLabs'), value: stats.verified, icon: '✔️', color: '#6A1B9A' },
          { label: t('la.dash.pendingVerif'), value: stats.total - stats.verified, icon: '⏳', color: '#E65100' },
        ].map((s) => (
          <Paper key={s.label} elevation={2} sx={{ flex: 1, p: 3, borderRadius: 3, borderLeft: `4px solid ${s.color}` }}>
            <Typography variant="h3" fontWeight={800} color={s.color}>{s.value}</Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>{s.icon} {s.label}</Typography>
          </Paper>
        ))}
      </Stack>

      <Typography variant="h6" fontWeight={700} mb={2}>{t('la.dash.recentLabs')}</Typography>
      {labsLoading ? <Typography>{t('la.loading')}</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (
        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                {[t('la.col.labName'), t('la.col.city'), t('la.col.categories'), t('la.col.status')].map((h) => (
                  <TableCell key={h} sx={{ color: 'white', fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {labs.slice(0, 5).map((lab) => (
                <TableRow key={lab.id} hover>
                  <TableCell>{lab.name}</TableCell>
                  <TableCell>{lab.city || '—'}</TableCell>
                  <TableCell>
                    <Stack direction="row" flexWrap="wrap" gap={0.5}>
                      {parseCategories(lab.specialization).slice(0, 3).map((c) => (
                        <Chip key={c} label={c} size="small" color={CATEGORY_COLORS[c] || 'default'} />
                      ))}
                      {parseCategories(lab.specialization).length > 3 && (
                        <Chip label={`+${parseCategories(lab.specialization).length - 3}`} size="small" />
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={lab.is_active ? t('la.status.active') : t('la.status.inactive')}
                      color={lab.is_active ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
              {labs.length === 0 && (
                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.dash.noLabs')}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}
      {labs.length > 5 && (
        <Button sx={{ mt: 1 }} onClick={() => setView('labs')}>{t('la.dash.viewAll', { count: labs.length })}</Button>
      )}
    </Box>
  );

  // ── Manage Labs ────────────────────────────────────────────────────────
  const ManageLabs = () => (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>{t('la.manage.title')}</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setView('onboard')}>
          {t('la.manage.onboardBtn')}
        </Button>
      </Stack>
      {labsLoading ? <Typography>{t('la.loading')}</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (
        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <Table>
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                {[t('la.col.labName'), t('la.col.email'), t('la.col.phone'), t('la.col.city'), t('la.col.categories'), t('la.col.status'), t('la.col.verified'), t('la.col.actions')].map((h) => (
                  <TableCell key={h} sx={{ color: 'white', fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {labs.map((lab) => (
                <TableRow key={lab.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{lab.name}</TableCell>
                  <TableCell>{lab.email || '—'}</TableCell>
                  <TableCell>{lab.phone || '—'}</TableCell>
                  <TableCell>{lab.city || '—'}</TableCell>
                  <TableCell>
                    <Stack direction="row" flexWrap="wrap" gap={0.5}>
                      {parseCategories(lab.specialization).slice(0, 2).map((c) => (
                        <Chip key={c} label={c} size="small" color={CATEGORY_COLORS[c] || 'default'} />
                      ))}
                      {parseCategories(lab.specialization).length > 2 && (
                        <Chip label={`+${parseCategories(lab.specialization).length - 2}`} size="small" />
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <FormControlLabel
                      control={<Switch size="small" checked={!!lab.is_active} onChange={() => toggleActive(lab)} />}
                      label={lab.is_active ? t('la.status.active') : t('la.status.inactive')}
                      sx={{ m: 0 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Tooltip title={lab.is_lab_verified ? t('la.tip.verifiedOn') : t('la.tip.verifiedOff')}>
                      <IconButton size="small" onClick={() => toggleVerified(lab)} color={lab.is_lab_verified ? 'success' : 'default'}>
                        <VerifiedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title={t('la.tip.editLab')}>
                        <IconButton size="small" onClick={() => openEdit(lab)} color="primary"><EditIcon fontSize="small" /></IconButton>
                      </Tooltip>
                      <Tooltip title={t('la.tip.addUser')}>
                        <IconButton size="small" onClick={() => openAddUser(lab)} color="secondary"><PersonAddIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {labs.length === 0 && (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.manage.noLabs')}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );

  // ── Onboard Lab ─────────────────────────────────────────────────────────
  const OnboardLab = () => (
    <Box maxWidth={700}>
      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.onboard.title')}</Typography>
      {onboardStatus.message && (
        <Alert severity={onboardStatus.type || 'info'} sx={{ mb: 2 }} onClose={() => setOnboardStatus({ type: '', message: '' })}>
          {onboardStatus.message}
        </Alert>
      )}
      <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" fontWeight={700} mb={2}><BusinessIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.labDetails')}</Typography>
        <Stack spacing={2}>
          <TextField label={t('la.onboard.labName')} value={onboardForm.name} onChange={(e) => setOnboardForm((p) => ({ ...p, name: e.target.value }))} fullWidth />
          <Stack direction="row" spacing={2}>
            <TextField label={t('la.col.email')} type="email" value={onboardForm.email} onChange={(e) => setOnboardForm((p) => ({ ...p, email: e.target.value }))} fullWidth />
            <TextField label={t('la.col.phone')} value={onboardForm.phone} onChange={(e) => setOnboardForm((p) => ({ ...p, phone: e.target.value }))} fullWidth />
          </Stack>
          <TextField label={t('la.onboard.address')} value={onboardForm.address} onChange={(e) => setOnboardForm((p) => ({ ...p, address: e.target.value }))} fullWidth />
          <Stack direction="row" spacing={2}>
            <TextField label={t('la.col.city')} value={onboardForm.city} onChange={(e) => setOnboardForm((p) => ({ ...p, city: e.target.value }))} fullWidth />
            <TextField label={t('la.onboard.state')} value={onboardForm.state} onChange={(e) => setOnboardForm((p) => ({ ...p, state: e.target.value }))} fullWidth />
            <TextField label={t('la.onboard.zip')} value={onboardForm.zip_code} onChange={(e) => setOnboardForm((p) => ({ ...p, zip_code: e.target.value }))} sx={{ width: 160 }} />
          </Stack>
          <TextField label={t('la.onboard.license')} value={onboardForm.license_number} onChange={(e) => setOnboardForm((p) => ({ ...p, license_number: e.target.value }))} fullWidth />
          <TextField label={t('la.onboard.bio')} value={onboardForm.bio} onChange={(e) => setOnboardForm((p) => ({ ...p, bio: e.target.value }))} multiline rows={2} fullWidth />
        </Stack>

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" fontWeight={700} mb={1}><ScienceIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.categories')}</Typography>
        <Typography variant="body2" color="text.secondary" mb={1.5}>{t('la.onboard.catHelper')}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {LAB_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              onClick={() => toggleCategory(cat)}
              color={onboardForm.categories.includes(cat) ? (CATEGORY_COLORS[cat] || 'primary') : 'default'}
              variant={onboardForm.categories.includes(cat) ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer', fontWeight: onboardForm.categories.includes(cat) ? 700 : 400 }}
            />
          ))}
        </Box>

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" fontWeight={700} mb={2}><PersonAddIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.loginAccount')}</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          {t('la.onboard.loginHelper')}
        </Typography>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField label={t('la.onboard.firstName')} value={onboardForm.userFirstName} onChange={(e) => setOnboardForm((p) => ({ ...p, userFirstName: e.target.value }))} fullWidth />
            <TextField label={t('la.onboard.lastName')} value={onboardForm.userLastName} onChange={(e) => setOnboardForm((p) => ({ ...p, userLastName: e.target.value }))} fullWidth />
          </Stack>
          <TextField label={t('la.onboard.loginEmail')} type="email" value={onboardForm.userEmail} onChange={(e) => setOnboardForm((p) => ({ ...p, userEmail: e.target.value }))} fullWidth />
          <TextField
            label={t('la.onboard.password')}
            type={onboardForm.showPw ? 'text' : 'password'}
            value={onboardForm.userPassword}
            onChange={(e) => setOnboardForm((p) => ({ ...p, userPassword: e.target.value }))}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setOnboardForm((p) => ({ ...p, showPw: !p.showPw }))}>
                    {onboardForm.showPw ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Stack>

        <Button
          variant="contained"
          size="large"
          onClick={handleOnboard}
          disabled={onboardLoading}
          sx={{ mt: 3, borderRadius: 2 }}
          startIcon={<AddIcon />}
          fullWidth
        >
          {onboardLoading ? t('la.onboard.submitting') : t('la.onboard.submit')}
        </Button>
      </Paper>
    </Box>
  );

  // ── Lab Users ────────────────────────────────────────────────────────────
  const LabUsers = () => (
    <Box>
      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.users.title')}</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        {t('la.users.hint')}
        <PersonAddIcon sx={{ fontSize: 16, mx: 0.5, verticalAlign: 'middle' }} />
        {t('la.users.hintEnd')}
      </Typography>
      {labUsersLoading ? <Typography>{t('la.loading')}</Typography> : (
        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <Table>
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                {[t('la.col.name'), t('la.col.email'), t('la.col.status'), t('la.col.created')].map((h) => (
                  <TableCell key={h} sx={{ color: 'white', fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {labUsers.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell>{[u.first_name, u.last_name].filter(Boolean).join(' ') || '—'}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Chip label={u.is_active ? t('la.status.active') : t('la.status.inactive')} color={u.is_active ? 'success' : 'default'} size="small" />
                  </TableCell>
                  <TableCell>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                </TableRow>
              ))}
              {labUsers.length === 0 && (
                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.users.noData')}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );

  // ── Account Settings ─────────────────────────────────────────────────────
  const AccountSettings = () => (
    <Box maxWidth={500}>
      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.settings.title')}</Typography>

      <Paper elevation={2} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={700} mb={2}>{t('la.settings.profile')}</Typography>
        {acct.nameStatus.message && (
          <Alert severity={acct.nameStatus.type || 'info'} sx={{ mb: 2 }}>{acct.nameStatus.message}</Alert>
        )}
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField label={t('la.settings.firstName')} value={acct.firstName} onChange={(e) => setAcct((p) => ({ ...p, firstName: e.target.value }))} fullWidth />
            <TextField label={t('la.settings.lastName')} value={acct.lastName} onChange={(e) => setAcct((p) => ({ ...p, lastName: e.target.value }))} fullWidth />
          </Stack>
          <TextField label={t('la.col.email')} value={user?.email || ''} fullWidth disabled />
          <Button variant="contained" onClick={handleNameSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>{t('la.settings.saveName')}</Button>
        </Stack>
      </Paper>

      <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" fontWeight={700} mb={2}>{t('la.settings.changePw')}</Typography>
        {acct.pwStatus.message && (
          <Alert severity={acct.pwStatus.type || 'info'} sx={{ mb: 2 }}>{acct.pwStatus.message}</Alert>
        )}
        <Stack spacing={2}>
          <TextField
            label={t('la.settings.currentPw')}
            type={acct.showCurrent ? 'text' : 'password'}
            value={acct.currentPassword}
            onChange={(e) => setAcct((p) => ({ ...p, currentPassword: e.target.value }))}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setAcct((p) => ({ ...p, showCurrent: !p.showCurrent }))}>
                    {acct.showCurrent ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label={t('la.settings.newPw')}
            type={acct.showNew ? 'text' : 'password'}
            value={acct.newPassword}
            onChange={(e) => setAcct((p) => ({ ...p, newPassword: e.target.value }))}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setAcct((p) => ({ ...p, showNew: !p.showNew }))}>
                    {acct.showNew ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label={t('la.settings.confirmPw')}
            type={acct.showConfirm ? 'text' : 'password'}
            value={acct.confirmPassword}
            onChange={(e) => setAcct((p) => ({ ...p, confirmPassword: e.target.value }))}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setAcct((p) => ({ ...p, showConfirm: !p.showConfirm }))}>
                    {acct.showConfirm ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Button variant="contained" onClick={handlePwSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>{t('la.settings.changePw')}</Button>
        </Stack>
      </Paper>
    </Box>
  );

  const viewMap = {
    dashboard: <Dashboard />,
    labs: <ManageLabs />,
    onboard: <OnboardLab />,
    users: <LabUsers />,
    settings: <AccountSettings />,
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack direction="row" spacing={3} alignItems="flex-start">
        <Sidebar />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {viewMap[view] || <Dashboard />}
        </Box>
      </Stack>

      {/* Edit Lab Dialog */}
      <Dialog open={editDialog.open} onClose={() => setEditDialog({ open: false, lab: null })} maxWidth="sm" fullWidth>
        <DialogTitle>{t('la.edit.title', { name: editDialog.lab?.name })}</DialogTitle>
        <DialogContent>
          {editStatus.message && <Alert severity={editStatus.type || 'info'} sx={{ mb: 2 }}>{editStatus.message}</Alert>}
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label={t('la.col.labName')} value={editForm.name || ''} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} fullWidth />
            <Stack direction="row" spacing={2}>
              <TextField label={t('la.col.email')} value={editForm.email || ''} onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))} fullWidth />
              <TextField label={t('la.col.phone')} value={editForm.phone || ''} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} fullWidth />
            </Stack>
            <TextField label={t('la.onboard.address')} value={editForm.address || ''} onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))} fullWidth />
            <Stack direction="row" spacing={2}>
              <TextField label={t('la.col.city')} value={editForm.city || ''} onChange={(e) => setEditForm((p) => ({ ...p, city: e.target.value }))} fullWidth />
              <TextField label={t('la.onboard.state')} value={editForm.state || ''} onChange={(e) => setEditForm((p) => ({ ...p, state: e.target.value }))} fullWidth />
              <TextField label={t('la.onboard.zip')} value={editForm.zip_code || ''} onChange={(e) => setEditForm((p) => ({ ...p, zip_code: e.target.value }))} sx={{ width: 120 }} />
            </Stack>
            <TextField label={t('la.onboard.license')} value={editForm.license_number || ''} onChange={(e) => setEditForm((p) => ({ ...p, license_number: e.target.value }))} fullWidth />
            <TextField label={t('la.edit.discount')} type="number" value={editForm.discount_percent || 0} onChange={(e) => setEditForm((p) => ({ ...p, discount_percent: e.target.value }))} sx={{ width: 160 }} />
            <Box>
              <Typography variant="body2" fontWeight={700} mb={1}>{t('la.edit.catLabel')}</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {LAB_CATEGORIES.map((cat) => {
                  const selected = parseCategories(editForm.specialization || '').includes(cat);
                  return (
                    <Chip
                      key={cat}
                      label={cat}
                      onClick={() => toggleEditCategory(cat)}
                      color={selected ? (CATEGORY_COLORS[cat] || 'primary') : 'default'}
                      variant={selected ? 'filled' : 'outlined'}
                      size="small"
                      sx={{ cursor: 'pointer' }}
                    />
                  );
                })}
              </Box>
            </Box>
            <Stack direction="row" spacing={2} alignItems="center">
              <FormControlLabel
                control={<Switch checked={!!editForm.is_active} onChange={(e) => setEditForm((p) => ({ ...p, is_active: e.target.checked }))} />}
                label={t('la.status.active')}
              />
              <FormControlLabel
                control={<Switch checked={!!editForm.is_lab_verified} onChange={(e) => setEditForm((p) => ({ ...p, is_lab_verified: e.target.checked, is_verified: e.target.checked }))} />}
                label={t('la.col.verified')}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog({ open: false, lab: null })}>{t('la.cancel')}</Button>
          <Button variant="contained" onClick={handleEditSave} disabled={editLoading}>
            {editLoading ? t('la.edit.saving') : t('la.edit.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add User Dialog */}
      <Dialog open={userDialog.open} onClose={() => setUserDialog({ open: false, lab: null })} maxWidth="xs" fullWidth>
        <DialogTitle>{t('la.addUser.title', { name: userDialog.lab?.name })}</DialogTitle>
        <DialogContent>
          {userStatus.message && <Alert severity={userStatus.type || 'info'} sx={{ mb: 2 }}>{userStatus.message}</Alert>}
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction="row" spacing={2}>
              <TextField label={t('la.settings.firstName')} value={userForm.firstName} onChange={(e) => setUserForm((p) => ({ ...p, firstName: e.target.value }))} fullWidth />
              <TextField label={t('la.settings.lastName')} value={userForm.lastName} onChange={(e) => setUserForm((p) => ({ ...p, lastName: e.target.value }))} fullWidth />
            </Stack>
            <TextField label={t('la.col.email')} type="email" value={userForm.email} onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))} fullWidth />
            <TextField
              label={t('la.onboard.password')}
              type={userForm.showPw ? 'text' : 'password'}
              value={userForm.password}
              onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
              fullWidth
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setUserForm((p) => ({ ...p, showPw: !p.showPw }))}>
                      {userForm.showPw ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialog({ open: false, lab: null })}>{t('la.cancel')}</Button>
          <Button variant="contained" onClick={handleAddUser} disabled={userLoading}>
            {userLoading ? t('la.addUser.adding') : t('la.addUser.add')}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
