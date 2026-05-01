// wire-labadmin-i18n.js — wire t() calls into LabAdmin.jsx
const fs = require('fs');
const FILE = './frontend/src/pages/LabAdmin.jsx';
let src = fs.readFileSync(FILE, 'utf8');

let count = 0;
function rep(oldStr, newStr, desc) {
  if (!src.includes(oldStr)) { console.log('NOT FOUND:', desc); return; }
  src = src.replace(oldStr, newStr);
  count++;
  console.log('OK:', desc);
}

// 1. Add useTranslation import
rep(
  `import { useAuth } from '../context/AuthContext';`,
  `import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';`,
  'add useTranslation import'
);

// 2. Remove label from VIEWS (use key only, translate at render)
rep(
  `  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'labs', label: 'Manage Labs', icon: '🏥' },
  { key: 'onboard', label: 'Onboard Lab', icon: '➕' },
  { key: 'users', label: 'Lab Users', icon: '👤' },
  { key: 'settings', label: 'Account Settings', icon: '⚙️' },`,
  `  { key: 'dashboard', icon: '📊' },
  { key: 'labs', icon: '🏥' },
  { key: 'onboard', icon: '➕' },
  { key: 'users', icon: '👤' },
  { key: 'settings', icon: '⚙️' },`,
  'strip label from VIEWS'
);

// 3. Add const { t } = useTranslation() inside LabAdmin component
rep(
  `  const { user, updateUser } = useAuth();
  const [view, setView] = useState('dashboard');`,
  `  const { user, updateUser } = useAuth();
  const { t } = useTranslation();
  const [view, setView] = useState('dashboard');`,
  'add const { t } = useTranslation()'
);

// 4. Error strings in functions
rep(`setLabsError('Failed to load labs');`, `setLabsError(t('la.loadFail'));`, 'fetchLabs error');
rep(
  `      setOnboardStatus({ type: 'error', message: 'Please fill in all required fields.' });`,
  `      setOnboardStatus({ type: 'error', message: t('la.onboard.required') });`,
  'onboard required fields'
);
rep(
  `      const msg = err.response?.data?.error || err.response?.data?.message || 'Failed to onboard lab';`,
  `      const msg = err.response?.data?.error || err.response?.data?.message || t('la.onboard.fail');`,
  'onboard fail msg'
);
rep(
  `      setEditStatus({ type: 'success', message: 'Lab updated successfully.' });`,
  `      setEditStatus({ type: 'success', message: t('la.edit.success') });`,
  'edit success'
);
rep(
  `      setEditStatus({ type: 'error', message: err.response?.data?.error || 'Update failed' });`,
  `      setEditStatus({ type: 'error', message: err.response?.data?.error || t('la.edit.fail') });`,
  'edit fail'
);
rep(
  `      setUserStatus({ type: 'error', message: 'All fields are required.' });`,
  `      setUserStatus({ type: 'error', message: t('la.addUser.required') });`,
  'addUser required'
);
rep(
  `      setUserStatus({ type: 'success', message: \`Lab user \${email} created successfully.\` });`,
  `      setUserStatus({ type: 'success', message: t('la.addUser.success', { email }) });`,
  'addUser success'
);
rep(
  `      setUserStatus({ type: 'error', message: err.response?.data?.error || 'Failed to create user' });`,
  `      setUserStatus({ type: 'error', message: err.response?.data?.error || t('la.addUser.fail') });`,
  'addUser fail'
);
rep(
  `      setAcct((prev) => ({ ...prev, nameStatus: { type: 'success', message: 'Name updated.' } }));`,
  `      setAcct((prev) => ({ ...prev, nameStatus: { type: 'success', message: t('la.settings.nameSaved') } }));`,
  'nameSaved'
);
rep(
  `      setAcct((prev) => ({ ...prev, nameStatus: { type: 'error', message: 'Failed to update name.' } }));`,
  `      setAcct((prev) => ({ ...prev, nameStatus: { type: 'error', message: t('la.settings.nameFail') } }));`,
  'nameFail'
);
rep(
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: 'Passwords do not match.' } }));`,
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: t('la.settings.pwMismatch') } }));`,
  'pwMismatch'
);
rep(
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: 'Password must be at least 8 characters.' } }));`,
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: t('la.settings.pwShort') } }));`,
  'pwShort'
);
rep(
  `      setAcct((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '', pwStatus: { type: 'success', message: 'Password changed.' } }));`,
  `      setAcct((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '', pwStatus: { type: 'success', message: t('la.settings.pwSaved') } }));`,
  'pwSaved'
);
rep(
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: err.response?.data?.error || 'Failed to change password.' } }));`,
  `      setAcct((prev) => ({ ...prev, pwStatus: { type: 'error', message: err.response?.data?.error || t('la.settings.pwFail') } }));`,
  'pwFail'
);

// 5. Sidebar
rep(
  `        <ScienceIcon color="primary" />
        <Typography variant="subtitle1" fontWeight={700} color="primary.main">Lab Admin</Typography>`,
  `        <ScienceIcon color="primary" />
        <Typography variant="subtitle1" fontWeight={700} color="primary.main">{t('la.sidebar.title')}</Typography>`,
  'sidebar title'
);
rep(
  `          {VIEWS.map((v) => (
        <Button
          key={v.key}
          onClick={() => setView(v.key)}
          variant={view === v.key ? 'contained' : 'text'}
          color={view === v.key ? 'primary' : 'inherit'}
          sx={{ justifyContent: 'flex-start', borderRadius: 2, textTransform: 'none', fontWeight: view === v.key ? 700 : 400 }}
          startIcon={<Typography>{v.icon}</Typography>}
          fullWidth
        >
          {v.label}
        </Button>`,
  `          {VIEWS.map((v) => (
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
        </Button>`,
  'sidebar nav labels'
);

// 6. Dashboard section
rep(
  `      <Typography variant="h5" fontWeight={700} mb={3}>Lab Admin Dashboard</Typography>`,
  `      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.dash.title')}</Typography>`,
  'dash title'
);
rep(
  `          { label: 'Total Labs', value: stats.total, icon: '🏥', color: '#1565C0' },
          { label: 'Active Labs', value: stats.active, icon: '✅', color: '#2E7D32' },
          { label: 'Verified Labs', value: stats.verified, icon: '✔️', color: '#6A1B9A' },
          { label: 'Pending Verification', value: stats.total - stats.verified, icon: '⏳', color: '#E65100' },`,
  `          { label: t('la.dash.totalLabs'), value: stats.total, icon: '🏥', color: '#1565C0' },
          { label: t('la.dash.activeLabs'), value: stats.active, icon: '✅', color: '#2E7D32' },
          { label: t('la.dash.verifiedLabs'), value: stats.verified, icon: '✔️', color: '#6A1B9A' },
          { label: t('la.dash.pendingVerif'), value: stats.total - stats.verified, icon: '⏳', color: '#E65100' },`,
  'dash stat labels'
);
rep(
  `      <Typography variant="h6" fontWeight={700} mb={2}>Recent Labs</Typography>
      {labsLoading ? <Typography>Loading...</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (`,
  `      <Typography variant="h6" fontWeight={700} mb={2}>{t('la.dash.recentLabs')}</Typography>
      {labsLoading ? <Typography>{t('la.loading')}</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (`,
  'dash recent labs + loading'
);
rep(
  `                {['Lab Name', 'City', 'Categories', 'Status'].map((h) => (`,
  `                {[t('la.col.labName'), t('la.col.city'), t('la.col.categories'), t('la.col.status')].map((h) => (`,
  'dash table headers'
);
rep(
  `                    <Chip
                      label={lab.is_active ? 'Active' : 'Inactive'}
                      color={lab.is_active ? 'success' : 'default'}
                      size="small"
                    />`,
  `                    <Chip
                      label={lab.is_active ? t('la.status.active') : t('la.status.inactive')}
                      color={lab.is_active ? 'success' : 'default'}
                      size="small"
                    />`,
  'dash status chip'
);
rep(
  `                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>No labs onboarded yet.</TableCell></TableRow>`,
  `                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.dash.noLabs')}</TableCell></TableRow>`,
  'dash no labs'
);
rep(
  `        <Button sx={{ mt: 1 }} onClick={() => setView('labs')}>View all {labs.length} labs →</Button>`,
  `        <Button sx={{ mt: 1 }} onClick={() => setView('labs')}>{t('la.dash.viewAll', { count: labs.length })}</Button>`,
  'dash view all'
);

// 7. Manage Labs section
rep(
  `        <Typography variant="h5" fontWeight={700}>Manage Labs</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setView('onboard')}>
          Onboard New Lab
        </Button>`,
  `        <Typography variant="h5" fontWeight={700}>{t('la.manage.title')}</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setView('onboard')}>
          {t('la.manage.onboardBtn')}
        </Button>`,
  'manage title + onboard btn'
);
rep(
  `      {labsLoading ? <Typography>Loading...</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (
        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <Table>
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                {['Lab Name', 'Email', 'Phone', 'City', 'Categories', 'Status', 'Verified', 'Actions'].map((h) => (`,
  `      {labsLoading ? <Typography>{t('la.loading')}</Typography> : labsError ? <Alert severity="error">{labsError}</Alert> : (
        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <Table>
            <TableHead sx={{ bgcolor: 'primary.main' }}>
              <TableRow>
                {[t('la.col.labName'), t('la.col.email'), t('la.col.phone'), t('la.col.city'), t('la.col.categories'), t('la.col.status'), t('la.col.verified'), t('la.col.actions')].map((h) => (`,
  'manage table headers + loading'
);
rep(
  `                    <FormControlLabel
                      control={<Switch size="small" checked={!!lab.is_active} onChange={() => toggleActive(lab)} />}
                      label={lab.is_active ? 'Active' : 'Inactive'}`,
  `                    <FormControlLabel
                      control={<Switch size="small" checked={!!lab.is_active} onChange={() => toggleActive(lab)} />}
                      label={lab.is_active ? t('la.status.active') : t('la.status.inactive')}`,
  'manage active switch label'
);
rep(
  `                      <Tooltip title={lab.is_lab_verified ? 'Verified — click to unverify' : 'Not verified — click to verify'}>`,
  `                      <Tooltip title={lab.is_lab_verified ? t('la.tip.verifiedOn') : t('la.tip.verifiedOff')}>`,
  'manage verified tooltip'
);
rep(
  `                      <Tooltip title="Edit lab">`,
  `                      <Tooltip title={t('la.tip.editLab')}>`,
  'manage edit tooltip'
);
rep(
  `                      <Tooltip title="Add user account for this lab">`,
  `                      <Tooltip title={t('la.tip.addUser')}>`,
  'manage add user tooltip'
);
rep(
  `                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>No labs found. Onboard a lab to get started.</TableCell></TableRow>`,
  `                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.manage.noLabs')}</TableCell></TableRow>`,
  'manage no labs'
);

// 8. Onboard Lab section
rep(
  `      <Typography variant="h5" fontWeight={700} mb={3}>Onboard New Lab</Typography>`,
  `      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.onboard.title')}</Typography>`,
  'onboard title'
);
rep(
  `        <Typography variant="h6" fontWeight={700} mb={2}><BusinessIcon sx={{ mr: 1, verticalAlign: 'middle' }} />Lab Details</Typography>`,
  `        <Typography variant="h6" fontWeight={700} mb={2}><BusinessIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.labDetails')}</Typography>`,
  'onboard lab details heading'
);
rep(
  `          <TextField label="Lab Name *" value={onboardForm.name}`,
  `          <TextField label={t('la.onboard.labName')} value={onboardForm.name}`,
  'onboard labName field'
);
rep(
  `            <TextField label="Email" type="email" value={onboardForm.email} onChange={(e) => setOnboardForm((p) => ({ ...p, email: e.target.value }))} fullWidth />
            <TextField label="Phone" value={onboardForm.phone}`,
  `            <TextField label={t('la.col.email')} type="email" value={onboardForm.email} onChange={(e) => setOnboardForm((p) => ({ ...p, email: e.target.value }))} fullWidth />
            <TextField label={t('la.col.phone')} value={onboardForm.phone}`,
  'onboard email+phone fields'
);
rep(
  `          <TextField label="Address" value={onboardForm.address}`,
  `          <TextField label={t('la.onboard.address')} value={onboardForm.address}`,
  'onboard address field'
);
rep(
  `            <TextField label="City" value={onboardForm.city} onChange={(e) => setOnboardForm((p) => ({ ...p, city: e.target.value }))} fullWidth />
            <TextField label="State" value={onboardForm.state} onChange={(e) => setOnboardForm((p) => ({ ...p, state: e.target.value }))} fullWidth />
            <TextField label="Zip Code" value={onboardForm.zip_code}`,
  `            <TextField label={t('la.col.city')} value={onboardForm.city} onChange={(e) => setOnboardForm((p) => ({ ...p, city: e.target.value }))} fullWidth />
            <TextField label={t('la.onboard.state')} value={onboardForm.state} onChange={(e) => setOnboardForm((p) => ({ ...p, state: e.target.value }))} fullWidth />
            <TextField label={t('la.onboard.zip')} value={onboardForm.zip_code}`,
  'onboard city/state/zip fields'
);
rep(
  `          <TextField label="License Number" value={onboardForm.license_number}`,
  `          <TextField label={t('la.onboard.license')} value={onboardForm.license_number}`,
  'onboard license field'
);
rep(
  `          <TextField label="Bio / Description" value={onboardForm.bio}`,
  `          <TextField label={t('la.onboard.bio')} value={onboardForm.bio}`,
  'onboard bio field'
);
rep(
  `        <Typography variant="h6" fontWeight={700} mb={1}><ScienceIcon sx={{ mr: 1, verticalAlign: 'middle' }} />Test Categories</Typography>
        <Typography variant="body2" color="text.secondary" mb={1.5}>Select all categories this lab handles:</Typography>`,
  `        <Typography variant="h6" fontWeight={700} mb={1}><ScienceIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.categories')}</Typography>
        <Typography variant="body2" color="text.secondary" mb={1.5}>{t('la.onboard.catHelper')}</Typography>`,
  'onboard categories heading'
);
rep(
  `        <Typography variant="h6" fontWeight={700} mb={2}><PersonAddIcon sx={{ mr: 1, verticalAlign: 'middle' }} />Lab Portal Login Account</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Create login credentials for the lab staff to access the Lab Portal.
        </Typography>`,
  `        <Typography variant="h6" fontWeight={700} mb={2}><PersonAddIcon sx={{ mr: 1, verticalAlign: 'middle' }} />{t('la.onboard.loginAccount')}</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          {t('la.onboard.loginHelper')}
        </Typography>`,
  'onboard login account heading'
);
rep(
  `            <TextField label="First Name *" value={onboardForm.userFirstName}`,
  `            <TextField label={t('la.onboard.firstName')} value={onboardForm.userFirstName}`,
  'onboard firstName field'
);
rep(
  `            <TextField label="Last Name *" value={onboardForm.userLastName}`,
  `            <TextField label={t('la.onboard.lastName')} value={onboardForm.userLastName}`,
  'onboard lastName field'
);
rep(
  `          <TextField label="Login Email *" type="email" value={onboardForm.userEmail}`,
  `          <TextField label={t('la.onboard.loginEmail')} type="email" value={onboardForm.userEmail}`,
  'onboard loginEmail field'
);
rep(
  `            label="Password *"`,
  `            label={t('la.onboard.password')}`,
  'onboard password label'
);
rep(
  `          {onboardLoading ? 'Onboarding...' : 'Onboard Lab'}`,
  `          {onboardLoading ? t('la.onboard.submitting') : t('la.onboard.submit')}`,
  'onboard submit btn'
);

// 9. Lab Users
rep(
  `      <Typography variant="h5" fontWeight={700} mb={3}>Lab Users</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        All user accounts with the Lab Portal role. To add a new user to a lab, go to Manage Labs and click the
        <PersonAddIcon sx={{ fontSize: 16, mx: 0.5, verticalAlign: 'middle' }} />
        icon next to the lab.
      </Typography>
      {labUsersLoading ? <Typography>Loading...</Typography> : (`,
  `      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.users.title')}</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        {t('la.users.hint')}
        <PersonAddIcon sx={{ fontSize: 16, mx: 0.5, verticalAlign: 'middle' }} />
        {t('la.users.hintEnd')}
      </Typography>
      {labUsersLoading ? <Typography>{t('la.loading')}</Typography> : (`,
  'labUsers title + hint + loading'
);
rep(
  `                {['Name', 'Email', 'Status', 'Created'].map((h) => (`,
  `                {[t('la.col.name'), t('la.col.email'), t('la.col.status'), t('la.col.created')].map((h) => (`,
  'labUsers table headers'
);
rep(
  `                    <Chip label={u.is_active ? 'Active' : 'Inactive'} color={u.is_active ? 'success' : 'default'} size="small" />`,
  `                    <Chip label={u.is_active ? t('la.status.active') : t('la.status.inactive')} color={u.is_active ? 'success' : 'default'} size="small" />`,
  'labUsers status chip'
);
rep(
  `                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>No lab users found.</TableCell></TableRow>`,
  `                <TableRow><TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>{t('la.users.noData')}</TableCell></TableRow>`,
  'labUsers no data'
);

// 10. Account Settings
rep(
  `      <Typography variant="h5" fontWeight={700} mb={3}>Account Settings</Typography>`,
  `      <Typography variant="h5" fontWeight={700} mb={3}>{t('la.settings.title')}</Typography>`,
  'settings title'
);
rep(
  `        <Typography variant="h6" fontWeight={700} mb={2}>Profile</Typography>`,
  `        <Typography variant="h6" fontWeight={700} mb={2}>{t('la.settings.profile')}</Typography>`,
  'settings profile heading'
);
rep(
  `            <TextField label="First Name" value={acct.firstName}`,
  `            <TextField label={t('la.settings.firstName')} value={acct.firstName}`,
  'settings firstName field'
);
rep(
  `            <TextField label="Last Name" value={acct.lastName}`,
  `            <TextField label={t('la.settings.lastName')} value={acct.lastName}`,
  'settings lastName field'
);
rep(
  `          <TextField label="Email" value={user?.email || ''} fullWidth disabled />
          <Button variant="contained" onClick={handleNameSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>Save Name</Button>`,
  `          <TextField label={t('la.col.email')} value={user?.email || ''} fullWidth disabled />
          <Button variant="contained" onClick={handleNameSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>{t('la.settings.saveName')}</Button>`,
  'settings email + save name btn'
);
rep(
  `        <Typography variant="h6" fontWeight={700} mb={2}>Change Password</Typography>`,
  `        <Typography variant="h6" fontWeight={700} mb={2}>{t('la.settings.changePw')}</Typography>`,
  'settings changePw heading'
);
rep(
  `            label="Current Password"`,
  `            label={t('la.settings.currentPw')}`,
  'settings currentPw label'
);
rep(
  `            label="New Password"
            type={acct.showNew ? 'text' : 'password'}`,
  `            label={t('la.settings.newPw')}
            type={acct.showNew ? 'text' : 'password'}`,
  'settings newPw label'
);
rep(
  `            label="Confirm New Password"`,
  `            label={t('la.settings.confirmPw')}`,
  'settings confirmPw label'
);
rep(
  `          <Button variant="contained" onClick={handlePwSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>Change Password</Button>`,
  `          <Button variant="contained" onClick={handlePwSave} sx={{ borderRadius: 2, alignSelf: 'flex-start' }}>{t('la.settings.changePw')}</Button>`,
  'settings changePw button'
);

// 11. Edit Lab Dialog
rep(
  `        <DialogTitle>Edit Lab — {editDialog.lab?.name}</DialogTitle>`,
  `        <DialogTitle>{t('la.edit.title', { name: editDialog.lab?.name })}</DialogTitle>`,
  'edit dialog title'
);
rep(
  `            <TextField label="Lab Name" value={editForm.name || ''}`,
  `            <TextField label={t('la.col.labName')} value={editForm.name || ''}`,
  'edit labName field'
);
rep(
  `              <TextField label="Email" value={editForm.email || ''}`,
  `              <TextField label={t('la.col.email')} value={editForm.email || ''}`,
  'edit email field'
);
rep(
  `              <TextField label="Phone" value={editForm.phone || ''}`,
  `              <TextField label={t('la.col.phone')} value={editForm.phone || ''}`,
  'edit phone field'
);
rep(
  `            <TextField label="Address" value={editForm.address || ''}`,
  `            <TextField label={t('la.onboard.address')} value={editForm.address || ''}`,
  'edit address field'
);
rep(
  `              <TextField label="City" value={editForm.city || ''}`,
  `              <TextField label={t('la.col.city')} value={editForm.city || ''}`,
  'edit city field'
);
rep(
  `              <TextField label="State" value={editForm.state || ''}`,
  `              <TextField label={t('la.onboard.state')} value={editForm.state || ''}`,
  'edit state field'
);
rep(
  `              <TextField label="Zip" value={editForm.zip_code || ''}`,
  `              <TextField label={t('la.onboard.zip')} value={editForm.zip_code || ''}`,
  'edit zip field'
);
rep(
  `            <TextField label="License Number" value={editForm.license_number || ''}`,
  `            <TextField label={t('la.onboard.license')} value={editForm.license_number || ''}`,
  'edit license field'
);
rep(
  `            <TextField label="Discount %" type="number"`,
  `            <TextField label={t('la.edit.discount')} type="number"`,
  'edit discount field'
);
rep(
  `              <Typography variant="body2" fontWeight={700} mb={1}>Test Categories:</Typography>`,
  `              <Typography variant="body2" fontWeight={700} mb={1}>{t('la.edit.catLabel')}</Typography>`,
  'edit catLabel'
);
rep(
  `              <FormControlLabel
                control={<Switch checked={!!editForm.is_active} onChange={(e) => setEditForm((p) => ({ ...p, is_active: e.target.checked }))} />}
                label="Active"
              />
              <FormControlLabel
                control={<Switch checked={!!editForm.is_lab_verified} onChange={(e) => setEditForm((p) => ({ ...p, is_lab_verified: e.target.checked, is_verified: e.target.checked }))} />}
                label="Verified"
              />`,
  `              <FormControlLabel
                control={<Switch checked={!!editForm.is_active} onChange={(e) => setEditForm((p) => ({ ...p, is_active: e.target.checked }))} />}
                label={t('la.status.active')}
              />
              <FormControlLabel
                control={<Switch checked={!!editForm.is_lab_verified} onChange={(e) => setEditForm((p) => ({ ...p, is_lab_verified: e.target.checked, is_verified: e.target.checked }))} />}
                label={t('la.col.verified')}
              />`,
  'edit active/verified switches'
);

// 12. Edit dialog actions (Cancel + Save) - find in edit dialog
rep(
  `          <Button onClick={() => setEditDialog({ open: false, lab: null })}>Cancel</Button>`,
  `          <Button onClick={() => setEditDialog({ open: false, lab: null })}>{t('la.cancel')}</Button>`,
  'edit cancel btn'
);

fs.writeFileSync(FILE, src, 'utf8');
console.log(`\nTotal replacements: ${count}`);
