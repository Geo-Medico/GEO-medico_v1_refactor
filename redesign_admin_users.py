#!/usr/bin/env python3
"""
Redesign AdminUsers.jsx — cool tabbed layout with styled tables,
gradient header, stats cards, avatar initials, icon buttons.
"""
FILE = '/opt/healthcare/frontend/src/pages/AdminUsers.jsx'

with open(FILE, 'r') as f:
    src = f.read()

# ── 1. Replace imports ────────────────────────────────────────────────────
OLD_IMP = """import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  MenuItem,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Divider,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';"""

NEW_IMP = """import React, { useState, useEffect } from 'react';
import {
  Container, Box, TextField, Button, Typography, Paper, Alert,
  MenuItem, Stack, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, Divider, InputAdornment, Tabs, Tab, Avatar, Tooltip,
  IconButton, TableContainer,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PeopleIcon from '@mui/icons-material/People';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import SyncIcon from '@mui/icons-material/Sync';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

// ── Helpers ───────────────────────────────────────────────────────────────
const SH = ({ icon, title, color, count }) => (
  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
    <Box sx={{ width: 4, height: 28, bgcolor: color, borderRadius: 2 }} />
    <Box sx={{ color, display: 'flex', alignItems: 'center' }}>{icon}</Box>
    <Typography variant="h6" fontWeight={700}>{title}</Typography>
    {count !== undefined && (
      <Chip label={count} size="small"
        sx={{ bgcolor: color, color: '#fff', fontWeight: 700, height: 22,
              '& .MuiChip-label': { px: 1, fontSize: 12 } }} />
    )}
  </Stack>
);

const StyledHead = ({ cols, color }) => (
  <TableHead sx={{ bgcolor: color }}>
    <TableRow>
      {cols.map((h) => (
        <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, py: 1.25, whiteSpace: 'nowrap' }}>{h}</TableCell>
      ))}
    </TableRow>
  </TableHead>
);

const NameCell = ({ name, color }) => (
  <Stack direction="row" spacing={1} alignItems="center">
    <Avatar sx={{ width: 28, height: 28, bgcolor: color, fontSize: 12 }}>
      {(name?.[0] || '?').toUpperCase()}
    </Avatar>
    <Typography variant="body2" fontWeight={500}>{name || '—'}</Typography>
  </Stack>
);"""

if OLD_IMP in src:
    src = src.replace(OLD_IMP, NEW_IMP, 1)
    print('OK: imports replaced')
else:
    print('MISS: imports')

# ── 2. Add activeTab state ────────────────────────────────────────────────
OLD_SINGLETON = "  const SINGLETON_ROLES = ['admin', 'virtualcare_admin', 'virtualhome_admin'];"
NEW_SINGLETON = "  const [activeTab, setActiveTab] = useState(0);\n  const SINGLETON_ROLES = ['admin', 'virtualcare_admin', 'virtualhome_admin'];"
if OLD_SINGLETON in src:
    src = src.replace(OLD_SINGLETON, NEW_SINGLETON, 1)
    print('OK: activeTab state added')
else:
    print('MISS: singleton roles line')

# ── 3. Replace the return section ────────────────────────────────────────
RETURN_MARKER = '  return (\n    <Container maxWidth="md">'
if RETURN_MARKER not in src:
    # Try to find any return
    import re
    m = re.search(r'  return \(\n', src)
    if m:
        RETURN_MARKER = src[m.start():m.start()+20]
        print(f'Found return at: {repr(RETURN_MARKER[:40])}')
    else:
        print('MISS: return marker not found')

NEW_RETURN = r'''  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f0f4f8' }}>

      {/* ── Hero Header ──────────────────────────────────────── */}
      <Box sx={{
        background: 'linear-gradient(135deg, #1a237e 0%, #0097a7 100%)',
        color: '#fff', px: 4, py: 3,
      }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={2}>
          <Box>
            <Typography variant="h5" fontWeight={800} letterSpacing={0.5}>User Management</Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.25 }}>
              Signed in as {user?.email} · {user?.role}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            {[
              { label: 'Total Users', value: allUsers.length, color: 'rgba(255,255,255,0.18)' },
              { label: 'Pending', value: pendingUsers.length + pendingProviders.length, color: 'rgba(255,213,79,0.22)', textColor: '#ffd54f' },
              { label: 'Providers', value: providers.filter(p => p.is_active).length, color: 'rgba(165,214,167,0.22)', textColor: '#a5d6a7' },
              { label: 'Nurses', value: nurses.length, color: 'rgba(255,255,255,0.12)' },
            ].map(({ label, value, color, textColor }) => (
              <Box key={label} sx={{ bgcolor: color, borderRadius: 2, px: 2, py: 1, textAlign: 'center', minWidth: 76 }}>
                <Typography variant="h6" fontWeight={800} color={textColor || '#fff'}>{value}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>{label}</Typography>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3 }}>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2, borderRadius: 2 }}
            onClose={() => setStatus({ type: '', message: '' })}>
            {status.message}
          </Alert>
        )}

        {/* ── Tabs ───────────────────────────────────────────── */}
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', mb: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              bgcolor: '#1a237e',
              '& .MuiTab-root': { color: 'rgba(255,255,255,0.6)', fontWeight: 600, textTransform: 'none', minHeight: 52 },
              '& .Mui-selected': { color: '#fff !important' },
              '& .MuiTabs-indicator': { bgcolor: '#00bcd4', height: 3 },
            }}
          >
            <Tab icon={<PersonAddIcon />} iconPosition="start" label="Create User" />
            <Tab icon={<PeopleIcon />} iconPosition="start" label={
              <Stack direction="row" spacing={0.5} alignItems="center">
                <span>Nurses</span>
                {nurses.length > 0 && <Chip label={nurses.length} size="small" sx={{ bgcolor: '#0097a7', color: '#fff', height: 18, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }} />}
              </Stack>
            } />
            <Tab icon={<LocalHospitalIcon />} iconPosition="start" label={
              <Stack direction="row" spacing={0.5} alignItems="center">
                <span>Providers</span>
                {pendingProviders.length > 0 && <Chip label={pendingProviders.length} size="small" sx={{ bgcolor: '#e65100', color: '#fff', height: 18, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }} />}
              </Stack>
            } />
            <Tab icon={<HourglassEmptyIcon />} iconPosition="start" label={
              <Stack direction="row" spacing={0.5} alignItems="center">
                <span>Users</span>
                {pendingUsers.length > 0 && <Chip label={pendingUsers.length} size="small" sx={{ bgcolor: '#c62828', color: '#fff', height: 18, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }} />}
              </Stack>
            } />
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
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="virtualcare_admin">Virtual Care Admin</MenuItem>
                    <MenuItem value="virtualhome_admin">Virtual Home Admin</MenuItem>
                  </TextField>
                </Stack>
                {SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role] && (
                  <Alert severity="warning">
                    {formData.role === 'admin' ? 'Super Admin' : formData.role === 'virtualcare_admin' ? 'Virtual Care Admin' : 'Virtual Home Admin'} already exists. Only one account is allowed.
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
        {/* TAB 1 — Nurses                                    */}
        {/* ═══════════════════════════════════════════════════ */}
        {activeTab === 1 && (
          <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
            <SH icon={<PeopleIcon />} title="Manage Nurses" color="#0097a7" count={nurses.length} />
            {nurseStatus.message && <Alert severity={nurseStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{nurseStatus.message}</Alert>}
            <TableContainer sx={{ borderRadius: 2, border: '1px solid #e0e0e0' }}>
              <Table size="small">
                <StyledHead color="#0097a7" cols={['Name', 'Email', 'Reg. Number', 'Qualification', 'Specialization', 'License', 'Active', 'Action']} />
                <TableBody>
                  {nurses.map((n, i) => (
                    <TableRow key={n.nurse_id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#f0fdfd' }}>
                      <TableCell><NameCell name={`${n.first_name || ''} ${n.last_name || ''}`.trim()} color="#0097a7" /></TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{n.email}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{n.registration_number || '—'}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{n.qualification || '—'}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{n.specialization || '—'}</TableCell>
                      <TableCell><Chip size="small" label={n.license_verified ? 'Verified' : 'Pending'} color={n.license_verified ? 'success' : 'warning'} sx={{ fontWeight: 600 }} /></TableCell>
                      <TableCell><Chip size="small" label={n.is_active ? 'Active' : 'Inactive'} color={n.is_active ? 'success' : 'default'} variant={n.is_active ? 'filled' : 'outlined'} /></TableCell>
                      <TableCell>
                        <Tooltip title="Edit Nurse">
                          <IconButton size="small" onClick={() => openNurseEdit(n)} sx={{ color: '#1a237e' }}><EditIcon fontSize="small" /></IconButton>
                        </Tooltip>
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
              <Box sx={{ mt: 3, p: 3, bgcolor: '#e0f7fa', borderRadius: 2, border: '1px solid #80deea' }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  ✏️ Edit Nurse — {nurseEditForm.firstName} {nurseEditForm.lastName}
                </Typography>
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
                    <TextField size="small" label="Qualification" value={nurseEditForm.qualification} onChange={(e) => setNurseEditForm({ ...nurseEditForm, qualification: e.target.value })} fullWidth placeholder="B.Sc Nursing, GNM, ANM" />
                    <TextField size="small" label="Specialization" value={nurseEditForm.specialization} onChange={(e) => setNurseEditForm({ ...nurseEditForm, specialization: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField size="small" label="License Number" value={nurseEditForm.licenseNumber} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseNumber: e.target.value })} fullWidth />
                    <TextField size="small" label="License Issuing Authority" value={nurseEditForm.licenseIssuingAuthority} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseIssuingAuthority: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField size="small" label="License Valid From" type="date" value={nurseEditForm.licenseValidFrom} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidFrom: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                    <TextField size="small" label="License Valid Until" type="date" value={nurseEditForm.licenseValidUntil} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidUntil: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                    <TextField size="small" label="Years of Experience" type="number" value={nurseEditForm.experienceYears} onChange={(e) => setNurseEditForm({ ...nurseEditForm, experienceYears: e.target.value })} fullWidth inputProps={{ min: 0 }} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField size="small" select label="Employment Type" value={nurseEditForm.employmentType} onChange={(e) => setNurseEditForm({ ...nurseEditForm, employmentType: e.target.value })} fullWidth>
                      {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (<MenuItem key={v} value={v}>{v.replace('_',' ')}</MenuItem>))}
                    </TextField>
                    <TextField size="small" select label="Preferred Shift" value={nurseEditForm.preferredShift} onChange={(e) => setNurseEditForm({ ...nurseEditForm, preferredShift: e.target.value })} fullWidth>
                      {['DAY','NIGHT','ROTATING','FLEXIBLE'].map((v) => (<MenuItem key={v} value={v}>{v}</MenuItem>))}
                    </TextField>
                    <TextField size="small" label="Max Hours/Week" type="number" value={nurseEditForm.maxHoursPerWeek} onChange={(e) => setNurseEditForm({ ...nurseEditForm, maxHoursPerWeek: e.target.value })} fullWidth inputProps={{ min: 0, max: 80 }} />
                  </Stack>
                  <TextField size="small" select label="Availability Status" value={nurseEditForm.availabilityStatus} onChange={(e) => setNurseEditForm({ ...nurseEditForm, availabilityStatus: e.target.value })} fullWidth>
                    {['AVAILABLE','ON_DUTY','ON_BREAK','OFF_DUTY','ON_LEAVE','UNAVAILABLE'].map((v) => (<MenuItem key={v} value={v}>{v.replace(/_/g,' ')}</MenuItem>))}
                  </TextField>
                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Button size="small" variant={nurseEditForm.licenseVerified ? 'contained' : 'outlined'} color={nurseEditForm.licenseVerified ? 'success' : 'inherit'} onClick={() => setNurseEditForm({ ...nurseEditForm, licenseVerified: !nurseEditForm.licenseVerified })}>License {nurseEditForm.licenseVerified ? 'Verified ✓' : 'Unverified'}</Button>
                    <Button size="small" variant={nurseEditForm.isVerified ? 'contained' : 'outlined'} color={nurseEditForm.isVerified ? 'success' : 'inherit'} onClick={() => setNurseEditForm({ ...nurseEditForm, isVerified: !nurseEditForm.isVerified })}>Profile {nurseEditForm.isVerified ? 'Verified ✓' : 'Unverified'}</Button>
                    <Button size="small" variant={nurseEditForm.isActive ? 'contained' : 'outlined'} color={nurseEditForm.isActive ? 'primary' : 'error'} onClick={() => setNurseEditForm({ ...nurseEditForm, isActive: !nurseEditForm.isActive })}>{nurseEditForm.isActive ? 'Active' : 'Inactive'}</Button>
                  </Stack>
                  <Stack direction="row" spacing={2}>
                    <Button variant="contained" onClick={saveNurse} sx={{ bgcolor: '#0097a7', '&:hover': { bgcolor: '#00838f' } }}>Save Nurse</Button>
                    <Button variant="outlined" onClick={() => setNurseEditForm(null)}>Cancel</Button>
                  </Stack>
                </Stack>
              </Box>
            )}
          </Paper>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* TAB 2 — Providers                                 */}
        {/* ═══════════════════════════════════════════════════ */}
        {activeTab === 2 && (
          <Stack spacing={3}>
            {/* Pending Provider Approvals */}
            <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
              <SH icon={<HourglassEmptyIcon />} title="Pending Provider Approvals" color="#e65100" count={pendingProviders.length} />
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Doctors and hospitals who submitted a provider profile. Approve to make them visible to patients.
              </Typography>
              {providerApprovalStatus.message && <Alert severity={providerApprovalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{providerApprovalStatus.message}</Alert>}
              <TableContainer sx={{ borderRadius: 2, border: '1px solid #ffe0b2' }}>
                <Table size="small">
                  <StyledHead color="#e65100" cols={['Name','Type','Email','Specialization','Submitted','Actions']} />
                  <TableBody>
                    {pendingProviders.map((p, i) => (
                      <TableRow key={p.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#fff3e0' }}>
                        <TableCell><NameCell name={p.name} color="#e65100" /></TableCell>
                        <TableCell><Chip label={p.type} size="small" variant="outlined" /></TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{p.email || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{p.specialization || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="Approve"><IconButton size="small" onClick={() => handleApproveProvider(p.id)} sx={{ color: '#2e7d32' }}><CheckCircleIcon fontSize="small" /></IconButton></Tooltip>
                            <Tooltip title="Reject"><IconButton size="small" onClick={() => handleRejectProvider(p.id)} sx={{ color: '#c62828' }}><CancelIcon fontSize="small" /></IconButton></Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                    {pendingProviders.length === 0 && (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No pending provider applications.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* All Providers */}
            <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 1 }}>
                <SH icon={<LocalHospitalIcon />} title="All Providers" color="#1a237e" count={providers.length} />
                <Typography variant="body2" color="text.secondary">{filteredProviders.length} of {providers.length} shown</Typography>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                <TextField size="small" placeholder="Search by name, email, specialty, city…" value={providerSearch} onChange={(e) => setProviderSearch(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} sx={{ flexGrow: 1 }} />
                <TextField select size="small" label="Filter by type" value={providerTypeFilter} onChange={(e) => setProviderTypeFilter(e.target.value)} sx={{ minWidth: 160 }}>
                  <MenuItem value="">All types</MenuItem>
                  <MenuItem value="doctor">Doctor</MenuItem>
                  <MenuItem value="hospital">Hospital</MenuItem>
                  <MenuItem value="lab">Lab</MenuItem>
                  <MenuItem value="pharmacy">Pharmacy</MenuItem>
                </TextField>
              </Stack>
              {providerStatus.message && <Alert severity={providerStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{providerStatus.message}</Alert>}
              <TableContainer sx={{ borderRadius: 2, border: '1px solid #e3f2fd' }}>
                <Table size="small">
                  <StyledHead color="#1a237e" cols={['Name','Type','License','Specialty','Services','Fee','Tier','Status','Action']} />
                  <TableBody>
                    {filteredProviders.map((p, i) => (
                      <TableRow key={p.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#e8eaf6' }}>
                        <TableCell><NameCell name={p.name} color="#1a237e" /></TableCell>
                        <TableCell><Chip label={p.type} size="small" variant="outlined" color={p.type === 'doctor' ? 'primary' : p.type === 'hospital' ? 'secondary' : 'default'} /></TableCell>
                        <TableCell sx={{ fontSize: 12 }}>{p.license_number || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 12 }}>{p.specialization || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 12, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {Array.isArray(p.services) ? (p.services.join(', ') || '—') : p.services || '—'}
                        </TableCell>
                        <TableCell sx={{ fontSize: 12 }}>{p.consultation_fee || '—'}</TableCell>
                        <TableCell sx={{ fontSize: 12 }}>{p.subscription_tier || '—'}</TableCell>
                        <TableCell><Chip label={p.is_active ? 'Active' : 'Inactive'} size="small" color={p.is_active ? 'success' : 'warning'} sx={{ fontWeight: 600 }} /></TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="Edit"><IconButton size="small" onClick={() => openProviderEdit(p)} sx={{ color: '#1a237e' }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                            {p.email !== '2025bidip@gmail.com' && (
                              <Tooltip title="Delete"><IconButton size="small" onClick={() => deleteProvider(p.id)} sx={{ color: '#c62828' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredProviders.length === 0 && (
                      <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>{providers.length === 0 ? 'No providers found.' : 'No providers match your search.'}</TableCell></TableRow>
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
                      <TextField size="small" label="Primary Specialty" value={providerForm.specialization} onChange={(e) => setProviderForm({ ...providerForm, specialization: e.target.value })} fullWidth helperText="Main specialization" />
                    </Stack>
                    <TextField size="small" select label="Practice Areas / Service Lines"
                      SelectProps={{ multiple: true, value: Array.isArray(providerForm.services) ? providerForm.services : [], onChange: handleEditServicesChange, renderValue: (s) => s.join(', ') }}
                      helperText="Select all specializations" fullWidth>
                      {MEDICAL_SPECIALIZATIONS.map((s) => (
                        <MenuItem key={s} value={s} sx={{ fontWeight: (Array.isArray(providerForm.services) && providerForm.services.includes(s)) ? 700 : 400 }}>{s}</MenuItem>
                      ))}
                    </TextField>
                    <TextField size="small" select label="Service Lines / Departments"
                      SelectProps={{ multiple: true, value: providerForm.departmentIds || [], onChange: (e) => setProviderForm({ ...providerForm, departmentIds: typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value }) }}
                      helperText="Choose all that apply" fullWidth>
                      {departments.map((d) => (<MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>))}
                    </TextField>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField size="small" label="Years of experience" type="number" value={providerForm.experienceYears} onChange={(e) => setProviderForm({ ...providerForm, experienceYears: e.target.value })} fullWidth />
                      <TextField size="small" label="Consultation fee" type="number" value={providerForm.consultationFee} onChange={(e) => setProviderForm({ ...providerForm, consultationFee: e.target.value })} fullWidth />
                      <TextField size="small" label="Subscription tier" value={providerForm.subscriptionTier} onChange={(e) => setProviderForm({ ...providerForm, subscriptionTier: e.target.value })} fullWidth />
                    </Stack>
                    <TextField size="small" label="Bio / Profile" multiline minRows={2} value={providerForm.bio} onChange={(e) => setProviderForm({ ...providerForm, bio: e.target.value })} fullWidth />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField size="small" label="City" value={providerForm.city} onChange={(e) => setProviderForm({ ...providerForm, city: e.target.value })} fullWidth />
                      <TextField size="small" label="State" value={providerForm.state} onChange={(e) => setProviderForm({ ...providerForm, state: e.target.value })} fullWidth />
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField size="small" label="Phone" value={providerForm.phone} onChange={(e) => setProviderForm({ ...providerForm, phone: e.target.value })} fullWidth />
                      <TextField size="small" label="Email" value={providerForm.email} onChange={(e) => setProviderForm({ ...providerForm, email: e.target.value })} fullWidth />
                    </Stack>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Button variant="contained" onClick={saveProvider} sx={{ bgcolor: '#1a237e', '&:hover': { bgcolor: '#283593' } }}>Save Provider</Button>
                      <Button variant="outlined" onClick={() => setProviderForm(null)}>Cancel</Button>
                      <Button variant="outlined" size="small" onClick={() => setProviderForm({ ...providerForm, is_active: !providerForm.is_active })}>
                        Toggle {providerForm.is_active ? 'Inactive' : 'Active'}
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              )}
            </Paper>
          </Stack>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* TAB 3 — Users                                     */}
        {/* ═══════════════════════════════════════════════════ */}
        {activeTab === 3 && (
          <Stack spacing={3}>
            {/* Pending Registrations */}
            <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
              <SH icon={<HourglassEmptyIcon />} title="Pending Registration Approvals" color="#c62828" count={pendingUsers.length} />
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                New self-registered users cannot log in until approved here.
              </Typography>
              {approvalStatus.message && <Alert severity={approvalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{approvalStatus.message}</Alert>}
              <TableContainer sx={{ borderRadius: 2, border: '1px solid #ffcdd2' }}>
                <Table size="small">
                  <StyledHead color="#c62828" cols={['Name','Email','Role','Registered','Rejection Reason','Actions']} />
                  <TableBody>
                    {pendingUsers.map((u, i) => (
                      <TableRow key={u.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#ffebee' }}>
                        <TableCell><NameCell name={`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email} color="#c62828" /></TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{u.email}</TableCell>
                        <TableCell><Chip label={u.role} size="small" variant="outlined" /></TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>
                          <TextField size="small" placeholder="Optional reason" value={rejectReason[u.id] || ''} onChange={(e) => setRejectReason((prev) => ({ ...prev, [u.id]: e.target.value }))} sx={{ width: 160 }} />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="Approve"><IconButton size="small" onClick={() => handleApprove(u.id)} sx={{ color: '#2e7d32' }}><CheckCircleIcon fontSize="small" /></IconButton></Tooltip>
                            <Tooltip title="Reject"><IconButton size="small" onClick={() => handleReject(u.id)} sx={{ color: '#c62828' }}><CancelIcon fontSize="small" /></IconButton></Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                    {pendingUsers.length === 0 && (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No pending registrations.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* All Users */}
            <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
              <SH icon={<PeopleIcon />} title="All Registered Users" color="#1a237e" count={allUsers.length} />
              <TableContainer sx={{ borderRadius: 2, border: '1px solid #e3f2fd' }}>
                <Table size="small">
                  <StyledHead color="#1a237e" cols={['Name','Email','Role','Status','Joined','Actions']} />
                  <TableBody>
                    {allUsers.map((u, i) => (
                      <TableRow key={u.id} hover sx={{ bgcolor: i % 2 === 0 ? '#fff' : '#e8eaf6' }}>
                        <TableCell><NameCell name={`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email} color="#1a237e" /></TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{u.email}</TableCell>
                        <TableCell>
                          <Chip label={u.role} size="small" variant="outlined"
                            color={u.role === 'doctor' ? 'primary' : u.role === 'admin' ? 'error' : u.role === 'nurse' ? 'info' : 'default'} />
                        </TableCell>
                        <TableCell>
                          <Chip label={u.approval_status || 'approved'} size="small"
                            color={u.approval_status === 'pending' ? 'warning' : u.approval_status === 'rejected' ? 'error' : 'success'}
                            sx={{ fontWeight: 600 }} />
                        </TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap">
                            {u.role === 'doctor' && !doctorHasProvider(u) && (
                              <Tooltip title="Create Provider Record">
                                <span>
                                  <IconButton size="small" disabled={syncingId === u.id} onClick={() => createProviderForDoctor(u)} sx={{ color: '#0097a7' }}>
                                    <SyncIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            )}
                            {(u.approval_status === 'pending' || u.approval_status === 'rejected') && (
                              <Tooltip title="Approve"><IconButton size="small" onClick={() => handleApprove(u.id)} sx={{ color: '#2e7d32' }}><CheckCircleIcon fontSize="small" /></IconButton></Tooltip>
                            )}
                            {u.approval_status === 'pending' && (
                              <Tooltip title="Reject"><IconButton size="small" onClick={() => handleReject(u.id)} sx={{ color: '#c62828' }}><CancelIcon fontSize="small" /></IconButton></Tooltip>
                            )}
                            {(u.role === 'patient' || u.role === 'staff') && (
                              <Tooltip title="Edit"><IconButton size="small" onClick={() => openPatientEdit(u)} sx={{ color: '#1a237e' }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                            )}
                            {u.role !== 'admin' && (
                              <Tooltip title="Delete User"><IconButton size="small" onClick={() => handleDeleteUser(u)} sx={{ color: '#c62828' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                    {allUsers.length === 0 && (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No users found.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {patientEditForm && (
                <Box sx={{ mt: 3, p: 3, bgcolor: '#e8eaf6', borderRadius: 2, border: '1px solid #c5cae9' }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                    ✏️ Edit User — {patientEditForm.firstName} {patientEditForm.lastName} ({patientEditForm.email})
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
                      <Button variant="contained" onClick={savePatient} sx={{ bgcolor: '#1a237e', '&:hover': { bgcolor: '#283593' } }}>Save Changes</Button>
                      <Button variant="outlined" onClick={() => { setPatientEditForm(null); setPatientStatus({ type: '', message: '' }); }}>Cancel</Button>
                    </Stack>
                  </Stack>
                </Box>
              )}
            </Paper>
          </Stack>
        )}

      </Container>
    </Box>
  );
};

export default AdminUsers;'''

# Find and replace from return ( to end of file
import re
m = re.search(r'  return \(', src)
if m:
    src = src[:m.start()] + NEW_RETURN
    print('OK: return section replaced')
else:
    print('MISS: return section')

with open(FILE, 'w') as f:
    f.write(src)
print('\nDone.')
