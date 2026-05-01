#!/usr/bin/env python3
"""
Patch AdminUsers.jsx:
1. Add resetPassword handler + resetPwdState
2. Add LockResetIcon import + Dialog/DialogTitle/etc
3. Replace tabs + full JSX with per-role tabs + reset password on every row
"""
FILE = '/opt/healthcare/frontend/src/pages/AdminUsers.jsx'
with open(FILE, 'r') as f:
    src = f.read()

# ── 1. Extend MUI imports ─────────────────────────────────────────────────
OLD_MUI = """import {
  Container, Box, TextField, Button, Typography, Paper, Alert,
  MenuItem, Stack, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, Divider, InputAdornment, Tabs, Tab, Avatar, Tooltip,
  IconButton, TableContainer,
} from '@mui/material';"""
NEW_MUI = """import {
  Container, Box, TextField, Button, Typography, Paper, Alert,
  MenuItem, Stack, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, Divider, InputAdornment, Tabs, Tab, Avatar, Tooltip,
  IconButton, TableContainer, Dialog, DialogTitle, DialogContent,
  DialogActions, CircularProgress,
} from '@mui/material';"""
if OLD_MUI in src:
    src = src.replace(OLD_MUI, NEW_MUI, 1); print('OK: MUI imports')
else: print('MISS: MUI imports')

# ── 2. Add LockResetIcon import ───────────────────────────────────────────
OLD_SYNC = "import SyncIcon from '@mui/icons-material/Sync';"
NEW_SYNC = OLD_SYNC + "\nimport LockResetIcon from '@mui/icons-material/LockReset';\nimport AirportShuttleIcon from '@mui/icons-material/AirportShuttle';\nimport ScienceIcon from '@mui/icons-material/Science';"
if OLD_SYNC in src:
    src = src.replace(OLD_SYNC, NEW_SYNC, 1); print('OK: icon imports')
else: print('MISS: SyncIcon import')

# ── 3. Add resetPassword state + handler after handleDeleteUser ───────────
OLD_RETURN = "  return ("
NEW_BEFORE_RETURN = """  // ── Reset Password ────────────────────────────────────────────────────
  const [resetPwdDialog, setResetPwdDialog] = useState(null); // { id, email }
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [resetPwdStatus, setResetPwdStatus] = useState({ type: '', message: '' });
  const [resetPwdLoading, setResetPwdLoading] = useState(false);

  const openResetPwd = (u) => {
    setResetPwdDialog({ id: u.id, email: u.email });
    setResetPwdValue('');
    setResetPwdStatus({ type: '', message: '' });
  };

  const doResetPwd = async () => {
    if (!resetPwdValue || resetPwdValue.length < 6) {
      setResetPwdStatus({ type: 'error', message: 'Password must be at least 6 characters.' });
      return;
    }
    setResetPwdLoading(true);
    setResetPwdStatus({ type: '', message: '' });
    try {
      await api.put(`/users/${resetPwdDialog.id}`, { password: resetPwdValue });
      setResetPwdStatus({ type: 'success', message: 'Password reset successfully.' });
      setTimeout(() => { setResetPwdDialog(null); setResetPwdLoading(false); }, 1200);
    } catch (err) {
      setResetPwdStatus({ type: 'error', message: err.response?.data?.error || 'Failed to reset password.' });
      setResetPwdLoading(false);
    }
  };

  // ── User-type filter helpers ───────────────────────────────────────────
  const [userSearch, setUserSearch] = useState('');
  const byRole = (role) => allUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    const name = `${u.first_name||''} ${u.last_name||''}`.toLowerCase();
    const matches = !q || name.includes(q) || (u.email||'').toLowerCase().includes(q);
    if (role === 'all') return matches;
    if (role === 'ambulance') return matches && (u.role === 'ambulance' || u.role === 'driver' || u.role === 'ambulance_staff');
    if (role === 'lab') return matches && (u.role === 'lab' || u.role === 'lab_admin');
    if (role === 'hospital') return matches && (u.role === 'hospital');
    return matches && u.role === role;
  });

  return (
"""
if OLD_RETURN in src:
    src = src.replace(OLD_RETURN, NEW_BEFORE_RETURN, 1); print('OK: reset password handler added')
else: print('MISS: return marker')

# ── 4. Replace tabs JSX (from first <Tabs to end of file) ─────────────────
import re
TABS_START = re.search(r'\s+{/\* .*?Tabs.*?\*/}', src)
# Find the Tabs Paper block start
tabs_paper_start = src.find('        {/* ═══════════ */}\n        {/* TAB 0')
if tabs_paper_start == -1:
    # Try different marker
    tabs_paper_start = src.find("        {/* ═══════")
    if tabs_paper_start == -1:
        tabs_paper_start = src.find("        {activeTab === 0 &&")

# Find where the old tabs section begins (the Paper with Tabs)
tabs_begin = src.find("        {/* ── Tabs ──")
if tabs_begin == -1:
    tabs_begin = src.find("        <Paper sx={{ borderRadius: 3, overflow: 'hidden', mb: 3")

print(f'Tabs begin at char: {tabs_begin}')

# Everything from tabs_begin to end of return/component
# Find end: last ); before export
end_marker = "\n  );\n};\n\nexport default AdminUsers;"
end_pos = src.rfind(end_marker)
if end_pos == -1:
    end_marker = "\n  );\n};\n\nexport default AdminUsers;"
    end_pos = len(src) - len("export default AdminUsers;") - 10

print(f'End marker at char: {end_pos}')

NEW_JSX = r"""        {/* ── Tabs ─────────────────────────────────────────────────── */}
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', mb: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => { setActiveTab(v); setUserSearch(''); }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              bgcolor: '#1a237e',
              '& .MuiTab-root': { color: 'rgba(255,255,255,0.6)', fontWeight: 600, textTransform: 'none', minHeight: 52, fontSize: 13 },
              '& .Mui-selected': { color: '#fff !important' },
              '& .MuiTabs-indicator': { bgcolor: '#00bcd4', height: 3 },
            }}
          >
            <Tab icon={<PersonAddIcon />} iconPosition="start" label="Create User" />
            {[
              { label: 'Patients', role: 'patient', color: '#0097a7' },
              { label: 'Doctors', role: 'doctor', color: '#1565c0' },
              { label: 'Nurses', role: 'nurse', color: '#6a1b9a' },
              { label: 'Hospital', role: 'hospital', color: '#b71c1c' },
              { label: 'Lab', role: 'lab', color: '#e65100' },
              { label: 'Ambulance', role: 'ambulance', color: '#2e7d32' },
              { label: 'All Users', role: 'all', color: '#37474f' },
            ].map(({ label, role }) => {
              const count = byRole(role).length;
              return (
                <Tab key={role} label={
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <span>{label}</span>
                    {count > 0 && <Chip label={count} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', height: 18, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }} />}
                  </Stack>
                } />
              );
            })}
          </Tabs>
        </Paper>

        {/* ═══════════════════════════════════════════════════ */}
        {/* TAB 0 — Create User                               */}
        {/* ═══════════════════════════════════════════════════ */}
        {activeTab === 0 && (
          <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
            <SH icon={<PersonAddIcon />} title="Create New User" color="#1a237e" />
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  {formData.role === 'hospital' ? (
                    <TextField required fullWidth label="Hospital Name" name="name" value={formData.name} onChange={handleChange} />
                  ) : (
                    <>
                      <TextField required fullWidth label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} />
                      <TextField required fullWidth label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} />
                    </>
                  )}
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField required fullWidth label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
                  <TextField required fullWidth label="Password" name="password" type="password" autoComplete="current-password" value={formData.password} onChange={handleChange} />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField fullWidth label="Phone" name="phone" value={formData.phone} onChange={handleChange} />
                  <TextField required fullWidth select label="Role" name="role" value={formData.role} onChange={handleChange}>
                    <MenuItem value="patient">Patient</MenuItem>
                    <MenuItem value="doctor">Doctor</MenuItem>
                    <MenuItem value="nurse">Nurse</MenuItem>
                    <MenuItem value="hospital">Hospital</MenuItem>
                    <MenuItem value="staff">Staff</MenuItem>
                    <MenuItem value="lab">Diagnostic Lab</MenuItem>
                    <MenuItem value="lab_admin">Lab Admin</MenuItem>
                    <MenuItem value="ambulance">Ambulance Staff</MenuItem>
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="virtualcare_admin">Virtual Care Admin</MenuItem>
                    <MenuItem value="virtualhome_admin">Virtual Home Admin</MenuItem>
                  </TextField>
                </Stack>
                {SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role] && (
                  <Alert severity="warning">
                    {formData.role === 'admin' ? 'Super Admin' : formData.role === 'virtualcare_admin' ? 'Virtual Care Admin' : 'Virtual Home Admin'} already exists. Only one account allowed.
                  </Alert>
                )}
                {formData.role === 'doctor' && (
                  <>
                    <TextField fullWidth label="Specialization" name="specialization" value={formData.specialization} onChange={handleChange} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField fullWidth label="City" name="city" value={formData.city} onChange={handleChange} />
                      <TextField fullWidth label="State" name="state" value={formData.state} onChange={handleChange} />
                    </Stack>
                  </>
                )}
                {formData.role === 'hospital' && (
                  <>
                    <TextField fullWidth label="Address" name="address" value={formData.address} onChange={handleChange} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField fullWidth label="Registration Number" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} />
                      <TextField fullWidth label="Years of Service" name="yearsOfService" type="number" value={formData.yearsOfService} onChange={handleChange} />
                    </Stack>
                    <TextField select fullWidth label="Service Lines / Departments"
                      SelectProps={{ multiple: true, value: formData.departmentIds, onChange: handleDepartmentChange }}
                      helperText="Choose all that apply">
                      {departments.map((d) => (<MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>))}
                    </TextField>
                  </>
                )}
                <Button type="submit" variant="contained" size="large" startIcon={<PersonAddIcon />}
                  disabled={submitting || (SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role])}
                  sx={{ borderRadius: 2, py: 1.25, textTransform: 'none', fontWeight: 700, bgcolor: '#1a237e', '&:hover': { bgcolor: '#283593' } }}>
                  {submitting ? 'Creating…' : 'Create User'}
                </Button>
              </Stack>
            </Box>
          </Paper>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* TABS 1-7 — User type lists                        */}
        {/* ═══════════════════════════════════════════════════ */}
        {activeTab >= 1 && (() => {
          const TAB_META = [
            { label: 'Patients',   role: 'patient',   color: '#0097a7', icon: <PeopleIcon /> },
            { label: 'Doctors',    role: 'doctor',    color: '#1565c0', icon: <LocalHospitalIcon /> },
            { label: 'Nurses',     role: 'nurse',     color: '#6a1b9a', icon: <PeopleIcon /> },
            { label: 'Hospitals',  role: 'hospital',  color: '#b71c1c', icon: <LocalHospitalIcon /> },
            { label: 'Labs',       role: 'lab',       color: '#e65100', icon: <ScienceIcon /> },
            { label: 'Ambulance',  role: 'ambulance', color: '#2e7d32', icon: <AirportShuttleIcon /> },
            { label: 'All Users',  role: 'all',       color: '#37474f', icon: <PeopleIcon /> },
          ];
          const meta = TAB_META[activeTab - 1];
          const users = byRole(meta.role);

          return (
            <Stack spacing={3}>
              <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                <SH icon={meta.icon} title={meta.label} color={meta.color} count={users.length} />

                {/* Search bar */}
                <TextField size="small" fullWidth placeholder={`Search ${meta.label.toLowerCase()} by name or email…`}
                  value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                  sx={{ mb: 2 }} />

                {status.message && <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }} onClose={() => setStatus({ type: '', message: '' })}>{status.message}</Alert>}
                {approvalStatus.message && <Alert severity={approvalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{approvalStatus.message}</Alert>}

                <TableContainer sx={{ borderRadius: 2, border: `1px solid`, borderColor: meta.color + '44' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: meta.color }}>
                      <TableRow>
                        {['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
                          <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, py: 1.25, whiteSpace: 'nowrap' }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.map((u, i) => (
                        <TableRow key={u.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : meta.color + '0d' }}>
                          <TableCell>
                            <NameCell name={`${u.first_name||''} ${u.last_name||''}`.trim() || u.email} color={meta.color} />
                          </TableCell>
                          <TableCell sx={{ fontSize: 13 }}>{u.email}</TableCell>
                          <TableCell>
                            <Chip label={u.role} size="small" variant="outlined"
                              sx={{ borderColor: meta.color, color: meta.color, fontWeight: 600 }} />
                          </TableCell>
                          <TableCell>
                            <Chip label={u.approval_status || 'approved'} size="small"
                              color={u.approval_status === 'pending' ? 'warning' : u.approval_status === 'rejected' ? 'error' : 'success'}
                              sx={{ fontWeight: 600 }} />
                          </TableCell>
                          <TableCell sx={{ fontSize: 13 }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.25} flexWrap="wrap">
                              {/* Reset Password */}
                              <Tooltip title="Reset Password">
                                <IconButton size="small" onClick={() => openResetPwd(u)} sx={{ color: '#7b1fa2' }}>
                                  <LockResetIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {/* Doctor — create provider */}
                              {u.role === 'doctor' && !doctorHasProvider(u) && (
                                <Tooltip title="Create Provider Record">
                                  <span>
                                    <IconButton size="small" disabled={syncingId === u.id} onClick={() => createProviderForDoctor(u)} sx={{ color: '#0097a7' }}>
                                      {syncingId === u.id ? <CircularProgress size={14} /> : <SyncIcon fontSize="small" />}
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              )}
                              {/* Approve */}
                              {(u.approval_status === 'pending' || u.approval_status === 'rejected') && (
                                <Tooltip title="Approve">
                                  <IconButton size="small" onClick={() => handleApprove(u.id)} sx={{ color: '#2e7d32' }}>
                                    <CheckCircleIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                              {/* Reject */}
                              {u.approval_status === 'pending' && (
                                <Tooltip title="Reject">
                                  <IconButton size="small" onClick={() => handleReject(u.id)} sx={{ color: '#c62828' }}>
                                    <CancelIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                              {/* Edit patient/staff */}
                              {(u.role === 'patient' || u.role === 'staff') && (
                                <Tooltip title="Edit">
                                  <IconButton size="small" onClick={() => openPatientEdit(u)} sx={{ color: '#1a237e' }}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                              {/* Delete */}
                              {u.role !== 'admin' && (
                                <Tooltip title="Delete User">
                                  <IconButton size="small" onClick={() => handleDeleteUser(u)} sx={{ color: '#c62828' }}>
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                      {users.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                            {userSearch ? `No ${meta.label.toLowerCase()} match your search.` : `No ${meta.label.toLowerCase()} registered yet.`}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Patient / Staff inline edit form */}
                {patientEditForm && (
                  <Box sx={{ mt: 3, p: 3, bgcolor: '#e8eaf6', borderRadius: 2, border: '1px solid #c5cae9' }}>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                      ✏️ Edit — {patientEditForm.firstName} {patientEditForm.lastName} ({patientEditForm.email})
                    </Typography>
                    {patientStatus.message && <Alert severity={patientStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{patientStatus.message}</Alert>}
                    <Stack spacing={2}>
                      <TextField size="small" label="Email Address" type="email" value={patientEditForm.email} onChange={(e) => setPatientEditForm({ ...patientEditForm, email: e.target.value })} fullWidth />
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField size="small" label="First Name" value={patientEditForm.firstName} onChange={(e) => setPatientEditForm({ ...patientEditForm, firstName: e.target.value })} fullWidth />
                        <TextField size="small" label="Last Name" value={patientEditForm.lastName} onChange={(e) => setPatientEditForm({ ...patientEditForm, lastName: e.target.value })} fullWidth />
                      </Stack>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField size="small" label="Phone" value={patientEditForm.phone} onChange={(e) => setPatientEditForm({ ...patientEditForm, phone: e.target.value })} fullWidth />
                        <TextField size="small" label="Date of Birth" type="date" value={patientEditForm.dateOfBirth} onChange={(e) => setPatientEditForm({ ...patientEditForm, dateOfBirth: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                      </Stack>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField size="small" select label="Gender" value={patientEditForm.gender} onChange={(e) => setPatientEditForm({ ...patientEditForm, gender: e.target.value })} fullWidth>
                          {['Male','Female','Other','Prefer not to say'].map((g) => (<MenuItem key={g} value={g}>{g}</MenuItem>))}
                        </TextField>
                        <TextField size="small" select label="Blood Group" value={patientEditForm.bloodGroup} onChange={(e) => setPatientEditForm({ ...patientEditForm, bloodGroup: e.target.value })} fullWidth>
                          {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => (<MenuItem key={b} value={b}>{b}</MenuItem>))}
                        </TextField>
                        <TextField size="small" label="ABHA Number" value={patientEditForm.abhaNumber} onChange={(e) => setPatientEditForm({ ...patientEditForm, abhaNumber: e.target.value })} fullWidth helperText="14-digit ABHA / Health ID" />
                      </Stack>
                      <TextField size="small" label="Address" value={patientEditForm.address} onChange={(e) => setPatientEditForm({ ...patientEditForm, address: e.target.value })} fullWidth multiline rows={2} />
                      <Stack direction="row" spacing={2}>
                        <Button size="small" variant={patientEditForm.isActive ? 'contained' : 'outlined'} color={patientEditForm.isActive ? 'primary' : 'error'} onClick={() => setPatientEditForm({ ...patientEditForm, isActive: !patientEditForm.isActive })}>
                          {patientEditForm.isActive ? 'Active' : 'Inactive'}
                        </Button>
                      </Stack>
                      <Stack direction="row" spacing={2}>
                        <Button variant="contained" onClick={savePatient} sx={{ bgcolor: '#1a237e' }}>Save Changes</Button>
                        <Button variant="outlined" onClick={() => { setPatientEditForm(null); setPatientStatus({ type: '', message: '' }); }}>Cancel</Button>
                      </Stack>
                    </Stack>
                  </Box>
                )}
              </Paper>

              {/* Nurses tab — keep existing nurse management section */}
              {meta.role === 'nurse' && (
                <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                  <SH icon={<PeopleIcon />} title="Nurse Details & Edit" color="#6a1b9a" />
                  {nurseStatus.message && <Alert severity={nurseStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{nurseStatus.message}</Alert>}
                  <TableContainer sx={{ borderRadius: 2, border: '1px solid #e1bee7' }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: '#6a1b9a' }}>
                        <TableRow>
                          {['Name','Email','Reg. Number','Qualification','Specialization','License','Active','Action'].map((h) => (
                            <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, py: 1.25 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {nurses.map((n, i) => (
                          <TableRow key={n.nurse_id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#f3e5f5' }}>
                            <TableCell><NameCell name={`${n.first_name||''} ${n.last_name||''}`.trim()} color="#6a1b9a" /></TableCell>
                            <TableCell sx={{ fontSize: 13 }}>{n.email}</TableCell>
                            <TableCell sx={{ fontSize: 13 }}>{n.registration_number || '—'}</TableCell>
                            <TableCell sx={{ fontSize: 13 }}>{n.qualification || '—'}</TableCell>
                            <TableCell sx={{ fontSize: 13 }}>{n.specialization || '—'}</TableCell>
                            <TableCell><Chip size="small" label={n.license_verified ? 'Verified' : 'Pending'} color={n.license_verified ? 'success' : 'warning'} sx={{ fontWeight: 600 }} /></TableCell>
                            <TableCell><Chip size="small" label={n.is_active ? 'Active' : 'Inactive'} color={n.is_active ? 'success' : 'default'} variant={n.is_active ? 'filled' : 'outlined'} /></TableCell>
                            <TableCell>
                              <Tooltip title="Edit Nurse"><IconButton size="small" onClick={() => openNurseEdit(n)} sx={{ color: '#6a1b9a' }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                            </TableCell>
                          </TableRow>
                        ))}
                        {nurses.length === 0 && (
                          <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>No nurses registered yet.</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {nurseEditForm && (
                    <Box sx={{ mt: 3, p: 3, bgcolor: '#f3e5f5', borderRadius: 2, border: '1px solid #ce93d8' }}>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>✏️ Edit Nurse — {nurseEditForm.firstName} {nurseEditForm.lastName}</Typography>
                      <Stack spacing={2}>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="First Name" value={nurseEditForm.firstName} onChange={(e) => setNurseEditForm({ ...nurseEditForm, firstName: e.target.value })} fullWidth />
                          <TextField size="small" label="Last Name" value={nurseEditForm.lastName} onChange={(e) => setNurseEditForm({ ...nurseEditForm, lastName: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Email" type="email" value={nurseEditForm.email} onChange={(e) => setNurseEditForm({ ...nurseEditForm, email: e.target.value })} fullWidth />
                          <TextField size="small" label="Phone" value={nurseEditForm.phone} onChange={(e) => setNurseEditForm({ ...nurseEditForm, phone: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Registration Number" value={nurseEditForm.registrationNumber} onChange={(e) => setNurseEditForm({ ...nurseEditForm, registrationNumber: e.target.value })} fullWidth helperText="e.g. MH/2020/12345" />
                          <TextField size="small" label="Nursing Council" value={nurseEditForm.nursingCouncilRegistration} onChange={(e) => setNurseEditForm({ ...nurseEditForm, nursingCouncilRegistration: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Qualification" value={nurseEditForm.qualification} onChange={(e) => setNurseEditForm({ ...nurseEditForm, qualification: e.target.value })} fullWidth />
                          <TextField size="small" label="Specialization" value={nurseEditForm.specialization} onChange={(e) => setNurseEditForm({ ...nurseEditForm, specialization: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" select label="Employment Type" value={nurseEditForm.employmentType} onChange={(e) => setNurseEditForm({ ...nurseEditForm, employmentType: e.target.value })} fullWidth>
                            {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (<MenuItem key={v} value={v}>{v.replace('_',' ')}</MenuItem>))}
                          </TextField>
                          <TextField size="small" select label="Availability Status" value={nurseEditForm.availabilityStatus} onChange={(e) => setNurseEditForm({ ...nurseEditForm, availabilityStatus: e.target.value })} fullWidth>
                            {['AVAILABLE','ON_DUTY','ON_BREAK','OFF_DUTY','ON_LEAVE','UNAVAILABLE'].map((v) => (<MenuItem key={v} value={v}>{v.replace(/_/g,' ')}</MenuItem>))}
                          </TextField>
                        </Stack>
                        <Stack direction="row" spacing={2}>
                          <Button size="small" variant={nurseEditForm.licenseVerified ? 'contained' : 'outlined'} color={nurseEditForm.licenseVerified ? 'success' : 'inherit'} onClick={() => setNurseEditForm({ ...nurseEditForm, licenseVerified: !nurseEditForm.licenseVerified })}>License {nurseEditForm.licenseVerified ? 'Verified ✓' : 'Unverified'}</Button>
                          <Button size="small" variant={nurseEditForm.isActive ? 'contained' : 'outlined'} color={nurseEditForm.isActive ? 'primary' : 'error'} onClick={() => setNurseEditForm({ ...nurseEditForm, isActive: !nurseEditForm.isActive })}>{nurseEditForm.isActive ? 'Active' : 'Inactive'}</Button>
                        </Stack>
                        <Stack direction="row" spacing={2}>
                          <Button variant="contained" onClick={saveNurse} sx={{ bgcolor: '#6a1b9a', '&:hover': { bgcolor: '#4a148c' } }}>Save Nurse</Button>
                          <Button variant="outlined" onClick={() => setNurseEditForm(null)}>Cancel</Button>
                        </Stack>
                      </Stack>
                    </Box>
                  )}
                </Paper>
              )}

              {/* Providers tab sections for doctor/hospital/lab */}
              {(meta.role === 'doctor' || meta.role === 'hospital' || meta.role === 'lab') && (
                <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                    <SH icon={<LocalHospitalIcon />} title={`${meta.label} Providers`} color={meta.color} count={providers.filter(p => p.type === (meta.role === 'lab' ? 'lab' : meta.role)).length} />
                    <Typography variant="body2" color="text.secondary">{filteredProviders.length} of {providers.length} total shown</Typography>
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                    <TextField size="small" placeholder="Search providers…" value={providerSearch} onChange={(e) => setProviderSearch(e.target.value)}
                      InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} sx={{ flexGrow: 1 }} />
                  </Stack>
                  {providerApprovalStatus.message && <Alert severity={providerApprovalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{providerApprovalStatus.message}</Alert>}
                  {providerStatus.message && <Alert severity={providerStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{providerStatus.message}</Alert>}
                  <TableContainer sx={{ borderRadius: 2, border: `1px solid ${meta.color}33` }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: meta.color }}>
                        <TableRow>
                          {['Name','Type','License','Specialty','Fee','Status','Pending?','Action'].map((h) => (
                            <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, py: 1.25 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {filteredProviders.filter(p => meta.role === 'lab' ? (p.type === 'lab') : p.type === meta.role).map((p, i) => (
                          <TableRow key={p.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : meta.color + '0d' }}>
                            <TableCell><NameCell name={p.name} color={meta.color} /></TableCell>
                            <TableCell><Chip label={p.type} size="small" variant="outlined" /></TableCell>
                            <TableCell sx={{ fontSize: 12 }}>{p.license_number || '—'}</TableCell>
                            <TableCell sx={{ fontSize: 12 }}>{p.specialization || '—'}</TableCell>
                            <TableCell sx={{ fontSize: 12 }}>{p.consultation_fee || '—'}</TableCell>
                            <TableCell><Chip label={p.is_active ? 'Active' : 'Inactive'} size="small" color={p.is_active ? 'success' : 'warning'} sx={{ fontWeight: 600 }} /></TableCell>
                            <TableCell>
                              {pendingProviders.find(pp => pp.id === p.id) ? (
                                <Stack direction="row" spacing={0.5}>
                                  <Tooltip title="Approve"><IconButton size="small" onClick={() => handleApproveProvider(p.id)} sx={{ color: '#2e7d32' }}><CheckCircleIcon fontSize="small" /></IconButton></Tooltip>
                                  <Tooltip title="Reject"><IconButton size="small" onClick={() => handleRejectProvider(p.id)} sx={{ color: '#c62828' }}><CancelIcon fontSize="small" /></IconButton></Tooltip>
                                </Stack>
                              ) : <Chip label="Approved" size="small" color="success" variant="outlined" />}
                            </TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={0.5}>
                                <Tooltip title="Edit"><IconButton size="small" onClick={() => openProviderEdit(p)} sx={{ color: meta.color }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                                {p.email !== '2025bidip@gmail.com' && (
                                  <Tooltip title="Delete"><IconButton size="small" onClick={() => deleteProvider(p.id)} sx={{ color: '#c62828' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                                )}
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))}
                        {filteredProviders.filter(p => meta.role === 'lab' ? (p.type === 'lab') : p.type === meta.role).length === 0 && (
                          <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>No {meta.label.toLowerCase()} providers found.</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {providerForm && (
                    <Box sx={{ mt: 3, p: 3, bgcolor: '#e8eaf6', borderRadius: 2, border: '1px solid #c5cae9' }}>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>✏️ Edit Provider #{providerForm.id}</Typography>
                      <Stack spacing={2}>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Name" value={providerForm.name} onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })} fullWidth />
                          <TextField size="small" select label="Type" value={providerForm.type} onChange={(e) => setProviderForm({ ...providerForm, type: e.target.value })} fullWidth>
                            {['doctor','hospital','lab','pharmacy'].map((v) => (<MenuItem key={v} value={v}>{v}</MenuItem>))}
                          </TextField>
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="License number" value={providerForm.licenseNumber} onChange={(e) => setProviderForm({ ...providerForm, licenseNumber: e.target.value })} fullWidth />
                          <TextField size="small" label="Specialty" value={providerForm.specialization} onChange={(e) => setProviderForm({ ...providerForm, specialization: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Years of experience" type="number" value={providerForm.experienceYears} onChange={(e) => setProviderForm({ ...providerForm, experienceYears: e.target.value })} fullWidth />
                          <TextField size="small" label="Consultation fee" type="number" value={providerForm.consultationFee} onChange={(e) => setProviderForm({ ...providerForm, consultationFee: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="City" value={providerForm.city} onChange={(e) => setProviderForm({ ...providerForm, city: e.target.value })} fullWidth />
                          <TextField size="small" label="State" value={providerForm.state} onChange={(e) => setProviderForm({ ...providerForm, state: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <TextField size="small" label="Phone" value={providerForm.phone} onChange={(e) => setProviderForm({ ...providerForm, phone: e.target.value })} fullWidth />
                          <TextField size="small" label="Email" value={providerForm.email} onChange={(e) => setProviderForm({ ...providerForm, email: e.target.value })} fullWidth />
                        </Stack>
                        <Stack direction="row" spacing={2}>
                          <Button variant="contained" onClick={saveProvider} sx={{ bgcolor: meta.color }}>Save Provider</Button>
                          <Button variant="outlined" onClick={() => setProviderForm(null)}>Cancel</Button>
                          <Button variant="outlined" size="small" onClick={() => setProviderForm({ ...providerForm, is_active: !providerForm.is_active })}>
                            Toggle {providerForm.is_active ? 'Inactive' : 'Active'}
                          </Button>
                        </Stack>
                      </Stack>
                    </Box>
                  )}
                </Paper>
              )}
            </Stack>
          );
        })()}

        {/* ═══════════════════════════════════════════════════ */}
        {/* Reset Password Dialog                             */}
        {/* ═══════════════════════════════════════════════════ */}
        <Dialog open={!!resetPwdDialog} onClose={() => !resetPwdLoading && setResetPwdDialog(null)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ bgcolor: '#7b1fa2', color: '#fff', display: 'flex', alignItems: 'center', gap: 1 }}>
            <LockResetIcon /> Reset Password
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            {resetPwdDialog && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Setting new password for <strong>{resetPwdDialog.email}</strong>
              </Typography>
            )}
            {resetPwdStatus.message && (
              <Alert severity={resetPwdStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {resetPwdStatus.message}
              </Alert>
            )}
            <TextField
              fullWidth
              label="New Password"
              type="password"
              value={resetPwdValue}
              onChange={(e) => setResetPwdValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doResetPwd()}
              helperText="Minimum 6 characters"
              autoFocus
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setResetPwdDialog(null)} disabled={resetPwdLoading}>Cancel</Button>
            <Button variant="contained" onClick={doResetPwd} disabled={resetPwdLoading}
              startIcon={resetPwdLoading ? <CircularProgress size={16} color="inherit" /> : <LockResetIcon />}
              sx={{ bgcolor: '#7b1fa2', '&:hover': { bgcolor: '#4a148c' } }}>
              {resetPwdLoading ? 'Resetting…' : 'Reset Password'}
            </Button>
          </DialogActions>
        </Dialog>

      </Container>
    </Box>
  );
};

export default AdminUsers;
"""

if tabs_begin != -1 and end_pos != -1:
    src = src[:tabs_begin] + NEW_JSX
    print('OK: JSX tabs section replaced')
else:
    print(f'MISS: tabs_begin={tabs_begin}, end_pos={end_pos}')

with open(FILE, 'w') as f:
    f.write(src)
print('\nDone.')
