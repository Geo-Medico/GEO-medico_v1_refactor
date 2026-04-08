import React, { useState, useEffect } from 'react';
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
import { useAuth } from '../context/AuthContext';

const AdminUsers = () => {
  const { user } = useAuth();
  const [allUsers, setAllUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingProviders, setPendingProviders] = useState([]);
  const [approvalStatus, setApprovalStatus] = useState({ type: '', message: '' });
  const [rejectReason, setRejectReason] = useState({});
  const [providerApprovalStatus, setProviderApprovalStatus] = useState({ type: '', message: '' });
  const [nurseEditForm, setNurseEditForm] = useState(null);
  const [nurseStatus, setNurseStatus] = useState({ type: '', message: '' });
  const [providerForm, setProviderForm] = useState(null);
  const [providerStatus, setProviderStatus] = useState({ type: '', message: '' });
  const [patientEditForm, setPatientEditForm] = useState(null);
  const [patientStatus, setPatientStatus] = useState({ type: '', message: '' });
  const [providerSearch, setProviderSearch] = useState('');
  const [providerTypeFilter, setProviderTypeFilter] = useState('');
  const [departments, setDepartments] = useState([]);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    name: '',
    role: 'patient',
    phone: '',
    specialization: '',
    city: '',
    state: '',
    address: '',
    registrationNumber: '',
    yearsOfService: '',
    services: [],
    departmentIds: [],
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [singletonRoleTaken, setSingletonRoleTaken] = useState({});

  const SINGLETON_ROLES = ['admin', 'virtualcare_admin', 'virtualhome_admin'];

  const MEDICAL_SPECIALIZATIONS = [
    'General Practice', 'Family Medicine', 'Internal Medicine', 'Emergency Medicine',
    'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
    'Hematology', 'Infectious Disease', 'Nephrology', 'Neurology',
    'Oncology', 'Ophthalmology', 'Orthopedics', 'Otolaryngology (ENT)',
    'Pediatrics', 'Psychiatry', 'Pulmonology', 'Radiology',
    'Rheumatology', 'Surgery (General)', 'Urology', 'Obstetrics & Gynecology',
    'Anesthesiology', 'Geriatrics', 'Sports Medicine', 'Palliative Care',
    'Physiotherapy', 'Dentistry', 'Dietetics & Nutrition', 'Pathology',
  ];

  useEffect(() => {
    if (user?.role === 'admin') {
      loadDoctorsAndProviders();
      loadDepartments();
      loadNurses();
      loadPendingUsers();
      loadPendingProviders();
    }
  }, [user?.role]);

  // Whenever allUsers changes recompute which singleton roles are already taken
  useEffect(() => {
    const taken = {};
    SINGLETON_ROLES.forEach((role) => {
      taken[role] = allUsers.some((u) => u.role === role);
    });
    setSingletonRoleTaken(taken);
  }, [allUsers]);

  const loadPendingUsers = async () => {
    try {
      const res = await api.get('/users/pending');
      setPendingUsers(res.data?.users || []);
    } catch (error) {
      console.error('Failed to load pending users', error);
    }
  };

  const loadPendingProviders = async () => {
    try {
      const res = await api.get('/providers/pending');
      setPendingProviders(res.data?.providers || []);
    } catch (error) {
      console.error('Failed to load pending providers', error);
    }
  };

  const handleApproveProvider = async (providerId) => {
    setProviderApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/providers/${providerId}/approve`);
      setProviderApprovalStatus({ type: 'success', message: 'Provider approved successfully.' });
      await loadPendingProviders();
      await loadDoctorsAndProviders();
    } catch (error) {
      setProviderApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to approve provider' });
    }
  };

  const handleRejectProvider = async (providerId) => {
    setProviderApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/providers/${providerId}/reject`);
      setProviderApprovalStatus({ type: 'success', message: 'Provider request rejected.' });
      await loadPendingProviders();
    } catch (error) {
      setProviderApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to reject provider' });
    }
  };

  const handleApprove = async (userId) => {
    setApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/users/${userId}/approve`);
      setApprovalStatus({ type: 'success', message: 'User approved successfully.' });
      await Promise.all([loadPendingUsers(), loadDoctorsAndProviders()]);
    } catch (error) {
      setApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to approve user' });
    }
  };

  const handleReject = async (userId) => {
    setApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/users/${userId}/reject`, { reason: rejectReason[userId] || '' });
      setApprovalStatus({ type: 'success', message: 'User rejected.' });
      setRejectReason((prev) => { const n = { ...prev }; delete n[userId]; return n; });
      await Promise.all([loadPendingUsers(), loadDoctorsAndProviders()]);
    } catch (error) {
      setApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to reject user' });
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (error) {
      console.error('Failed to load departments', error);
    }
  };

  const loadNurses = async () => {
    try {
      const res = await api.get('/nurses');
      setNurses(res.data?.nurses || []);
    } catch (error) {
      console.error('Failed to load nurses', error);
    }
  };

  const loadDoctorsAndProviders = async () => {
    try {
      const [userRes, providerRes] = await Promise.all([
        api.get('/users'),
        api.get('/providers', { params: { showAll: true } }),
      ]);
      setAllUsers(userRes.data?.users || []);
      setProviders(providerRes.data?.providers || []);
    } catch (error) {
      console.error('Failed to load users/providers', error);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleServicesChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const handleDepartmentChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, departmentIds: typeof value === 'string' ? value.split(',') : value }));
  };

  const handleEditServicesChange = (e) => {
    const value = e.target.value;
    setProviderForm((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const openNurseEdit = (nurse) => {
    setNurseStatus({ type: '', message: '' });
    setNurseEditForm({
      nurse_id: nurse.nurse_id,
      registrationNumber: nurse.registration_number || '',
      nursingCouncilRegistration: nurse.nursing_council_registration || '',
      qualification: nurse.qualification || '',
      specialization: nurse.specialization || '',
      experienceYears: nurse.experience_years ?? '',
      licenseNumber: nurse.license_number || '',
      licenseIssuingAuthority: nurse.license_issuing_authority || '',
      licenseValidFrom: nurse.license_valid_from ? nurse.license_valid_from.split('T')[0] : '',
      licenseValidUntil: nurse.license_valid_until ? nurse.license_valid_until.split('T')[0] : '',
      licenseVerified: nurse.license_verified ?? false,
      employmentType: nurse.employment_type || '',
      preferredShift: nurse.preferred_shift || '',
      maxHoursPerWeek: nurse.max_hours_per_week ?? 40,
      isActive: nurse.is_active ?? true,
      isVerified: nurse.is_verified ?? false,
      availabilityStatus: nurse.availability_status || 'AVAILABLE',
      email: nurse.email || '',
      firstName: nurse.first_name || '',
      lastName: nurse.last_name || '',
      phone: nurse.user_phone || '',
      userIntId: nurse.user_int_id || null,
    });
  };

  const saveNurse = async () => {
    if (!nurseEditForm?.nurse_id) return;
    setNurseStatus({ type: '', message: '' });
    try {
      await api.put(`/nurses/${nurseEditForm.nurse_id}`, {
        registrationNumber: nurseEditForm.registrationNumber || null,
        nursingCouncilRegistration: nurseEditForm.nursingCouncilRegistration || null,
        qualification: nurseEditForm.qualification || null,
        specialization: nurseEditForm.specialization || null,
        experienceYears: nurseEditForm.experienceYears === '' ? null : nurseEditForm.experienceYears,
        licenseNumber: nurseEditForm.licenseNumber || null,
        licenseIssuingAuthority: nurseEditForm.licenseIssuingAuthority || null,
        licenseValidFrom: nurseEditForm.licenseValidFrom || null,
        licenseValidUntil: nurseEditForm.licenseValidUntil || null,
        licenseVerified: nurseEditForm.licenseVerified,
        employmentType: nurseEditForm.employmentType || null,
        preferredShift: nurseEditForm.preferredShift || null,
        maxHoursPerWeek: nurseEditForm.maxHoursPerWeek === '' ? null : nurseEditForm.maxHoursPerWeek,
        isActive: nurseEditForm.isActive,
        isVerified: nurseEditForm.isVerified,
        availabilityStatus: nurseEditForm.availabilityStatus || null,
      });
      if (nurseEditForm.userIntId) {
        await api.put(`/users/${nurseEditForm.userIntId}`, {
          email: nurseEditForm.email || null,
          firstName: nurseEditForm.firstName || null,
          lastName: nurseEditForm.lastName || null,
          phone: nurseEditForm.phone || null,
        });
      }
      await loadNurses();
      setNurseStatus({ type: 'success', message: 'Nurse profile updated.' });
    } catch (error) {
      setNurseStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update nurse' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setSubmitting(true);

    try {
      const registerPayload = { ...formData };
      if (formData.role === 'hospital') {
        registerPayload.firstName = formData.name || 'Hospital';
        registerPayload.lastName = '';
      }

      await api.post('/users/admin-create', registerPayload);

      // If the new user is a doctor, also register them as a provider so patients can see them
      if (formData.role === 'doctor') {
        const providerPayload = {
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          type: 'doctor',
          specialization: formData.specialization || undefined,
          city: formData.city || undefined,
          state: formData.state || undefined,
          phone: formData.phone || undefined,
          email: formData.email,
          is_active: true,
        };
        await api.post('/providers', providerPayload);
      } else if (formData.role === 'hospital') {
        const providerPayload = {
          name: formData.name || formData.email,
          type: 'hospital',
          address: formData.address || undefined,
          phone: formData.phone || undefined,
          email: formData.email,
          licenseNumber: formData.registrationNumber || undefined,
          experienceYears:
            formData.yearsOfService === '' ? undefined : Number(formData.yearsOfService) || undefined,
          services: formData.services && formData.services.length ? formData.services : undefined,
          departmentIds:
            formData.departmentIds && formData.departmentIds.length
              ? formData.departmentIds.map((d) => Number(d))
              : undefined,
          is_active: true,
        };
        await api.post('/providers', providerPayload);
      }

      setStatus({ type: 'success', message: 'User onboarded successfully.' });
      setFormData({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        name: '',
        role: 'patient',
        phone: '',
        specialization: '',
        city: '',
        state: '',
        address: '',
        registrationNumber: '',
        yearsOfService: '',
        services: [],
        departmentIds: [],
      });
    } catch (error) {
      const message = error.response?.data?.error || 'Unable to onboard user';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProviders = providers.filter((p) => {
    const q = providerSearch.toLowerCase();
    const matchesSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.specialization || '').toLowerCase().includes(q) ||
      (p.city || '').toLowerCase().includes(q) ||
      (p.type || '').toLowerCase().includes(q);
    const matchesType = !providerTypeFilter || p.type === providerTypeFilter;
    return matchesSearch && matchesType;
  });

  const doctorHasProvider = (u) => {
    if (!u?.email) return false;
    return providers.some((p) => (p.email || '').toLowerCase() === u.email.toLowerCase());
  };

  const openProviderEdit = async (provider) => {
    setProviderStatus({ type: '', message: '' });
    setProviderForm({
      id: provider.id,
      name: provider.name || '',
      type: provider.type || 'doctor',
      specialization: provider.specialization || '',
      licenseNumber: provider.license_number || '',
      experienceYears: provider.experience_years || '',
      consultationFee: provider.consultation_fee || '',
      subscriptionTier: provider.subscription_tier || '',
      city: provider.city || '',
      state: provider.state || '',
      phone: provider.phone || '',
      email: provider.email || '',
      bio: provider.bio || '',
      is_active: provider.is_active !== false,
      services: (() => {
        const s = provider.services;
        if (!s) return [];
        if (Array.isArray(s)) return s.filter(Boolean);
        if (typeof s === 'string') {
          try { const p = JSON.parse(s); return Array.isArray(p) ? p.filter(Boolean) : []; } catch { return []; }
        }
        return [];
      })(),
      departmentIds: provider.departmentIds
        ? provider.departmentIds
        : provider.department_id
        ? [provider.department_id].filter(Boolean)
        : [],
    });

    // Preselect departments already linked to a hospital provider
    if (provider.type === 'hospital' && provider.id) {
      try {
        const res = await api.get('/hospital-admin/departments', { params: { hospitalProviderId: provider.id } });
        const ids = Array.isArray(res.data) ? res.data.map((d) => d.id) : [];
        setProviderForm((prev) => (prev ? { ...prev, departmentIds: ids } : prev));
      } catch (err) {
        console.error('Failed to load hospital departments for provider', err);
      }
    }
  };

  const deleteProvider = async (id) => {
    if (!id) return;
    const ok = window.confirm('Delete this provider? This cannot be undone.');
    if (!ok) return;
    setProviderStatus({ type: '', message: '' });
    try {
      // Find the provider record so we can also remove the linked user account
      const providerRecord = providers.find((p) => p.id === id);
      await api.delete(`/providers/${id}`);
      // If this is a hospital/lab provider, also delete the linked user account
      if (providerRecord?.email) {
        const linkedUser = allUsers.find(
          (u) => (u.email || '').toLowerCase() === (providerRecord.email || '').toLowerCase()
        );
        if (linkedUser) {
          await api.delete(`/users/${linkedUser.id}`).catch(() => {/* non-fatal */});
        }
      }
      await loadDoctorsAndProviders();
      setProviderForm(null);
      setProviderStatus({ type: 'success', message: 'Provider deleted.' });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to delete provider';
      setProviderStatus({ type: 'error', message });
    }
  };

  const saveProvider = async () => {
    if (!providerForm?.id) return;
    setProviderStatus({ type: '', message: '' });
    try {
      const payload = {
        name: providerForm.name,
        type: providerForm.type,
        specialization: providerForm.specialization || null,
        licenseNumber: providerForm.licenseNumber || null,
        experienceYears: providerForm.experienceYears === '' ? null : Number(providerForm.experienceYears),
        consultationFee: providerForm.consultationFee === '' ? null : Number(providerForm.consultationFee),
        subscriptionTier: providerForm.subscriptionTier || null,
        city: providerForm.city || null,
        state: providerForm.state || null,
        phone: providerForm.phone || null,
        email: providerForm.email || null,
        bio: providerForm.bio || null,
        services: providerForm.services && providerForm.services.length ? providerForm.services : null,
        departmentIds:
          providerForm.departmentIds && providerForm.departmentIds.length
            ? providerForm.departmentIds.map((d) => Number(d))
            : null,
        is_active: providerForm.is_active,
      };
      await api.put(`/providers/${providerForm.id}`, payload);

      // Also sync email/phone back to the users table for the linked user account
      if (providerForm.email) {
        const linkedUser = allUsers.find(
          (u) => u.role === 'doctor' && (u.email || '').toLowerCase() === (providers.find((p) => p.id === providerForm.id)?.email || '').toLowerCase()
        ) || allUsers.find((u) => u.role === 'doctor' && u.id === providerForm.userId);
        if (linkedUser) {
          await api.put(`/users/${linkedUser.id}`, {
            email: providerForm.email,
            phone: providerForm.phone || null,
          }).catch(() => {/* non-fatal */});
        }
      }

      await loadDoctorsAndProviders();
      setProviderStatus({ type: 'success', message: 'Provider updated' });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to update provider';
      setProviderStatus({ type: 'error', message });
    }
  };

  const createProviderForDoctor = async (doctor) => {
    setSyncingId(doctor.id);
    setStatus({ type: '', message: '' });
    try {
      const payload = {
        name: `${doctor.first_name || doctor.firstName || ''} ${doctor.last_name || doctor.lastName || ''}`.trim() || doctor.email,
        type: 'doctor',
        email: doctor.email,
        phone: doctor.phone || undefined,
        specialization: doctor.specialization || undefined,
        city: doctor.city || undefined,
        state: doctor.state || undefined,
        is_active: true,
      };
      await api.post('/providers', payload);
      await loadDoctorsAndProviders();
      setStatus({ type: 'success', message: `Provider created for ${doctor.email}` });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to create provider record';
      setStatus({ type: 'error', message });
    } finally {
      setSyncingId(null);
    }
  };

  const openPatientEdit = (u) => {
    setPatientStatus({ type: '', message: '' });
    setPatientEditForm({
      id: u.id,
      email: u.email,
      firstName: u.first_name || '',
      lastName: u.last_name || '',
      phone: u.phone || '',
      address: u.address || '',
      dateOfBirth: u.date_of_birth ? u.date_of_birth.split('T')[0] : '',
      gender: u.gender || '',
      bloodGroup: u.blood_group || '',
      abhaNumber: u.abha_number || '',
      isActive: u.is_active ?? true,
      role: u.role,
    });
  };

  const savePatient = async () => {
    if (!patientEditForm?.id) return;
    setPatientStatus({ type: '', message: '' });
    try {
      await api.put(`/users/${patientEditForm.id}`, {
        email: patientEditForm.email,
        firstName: patientEditForm.firstName,
        lastName: patientEditForm.lastName,
        phone: patientEditForm.phone || null,
        address: patientEditForm.address || null,
        dateOfBirth: patientEditForm.dateOfBirth || null,
        gender: patientEditForm.gender || null,
        bloodGroup: patientEditForm.bloodGroup || null,
        abhaNumber: patientEditForm.abhaNumber || null,
        is_active: patientEditForm.isActive,
      });
      await loadDoctorsAndProviders();
      setPatientStatus({ type: 'success', message: 'Patient updated successfully.' });
    } catch (error) {
      setPatientStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update patient' });
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user account for ${u.email}? This cannot be undone.`)) return;
    try {
      // Delete all linked provider records (match by email OR explicit userId field)
      const linkedProviders = providers.filter(
        (p) =>
          (p.email || '').toLowerCase() === (u.email || '').toLowerCase() ||
          p.userId === u.id ||
          p.user_id === u.id
      );
      for (const lp of linkedProviders) {
        await api.delete(`/providers/${lp.id}`).catch(() => {/* non-fatal */});
      }
      await api.delete(`/users/${u.id}`);
      await loadDoctorsAndProviders();
      setStatus({ type: 'success', message: `User ${u.email} deleted.` });
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Failed to delete user' });
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Admin: Onboard Users
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Signed in as {user?.email} ({user?.role})
        </Typography>
      </Box>

      <Paper sx={{ p: 4 }}>
        <Typography variant="h6" gutterBottom>
          Create a new user
        </Typography>
        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {status.message}
          </Alert>
        )}
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {formData.role === 'hospital' ? (
                <TextField
                  required
                  fullWidth
                  label="Hospital Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                />
              ) : (
                <>
                  <TextField
                    required
                    fullWidth
                    label="First Name"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                  />
                  <TextField
                    required
                    fullWidth
                    label="Last Name"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                  />
                </>
              )}
            </Stack>
            <TextField
              required
              fullWidth
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
            />
            <TextField
              required
              fullWidth
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={formData.password}
              onChange={handleChange}
            />
            <TextField
              fullWidth
              label="Phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
            />
            {formData.role === 'doctor' && (
              <>
                <TextField
                  fullWidth
                  label="Specialization"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    label="City"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                  />
                  <TextField
                    fullWidth
                    label="State"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                  />
                </Stack>
              </>
            )}
            <TextField
              required
              fullWidth
              select
              label="Role"
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <MenuItem value="patient">Patient</MenuItem>
              <MenuItem value="doctor">Doctor</MenuItem>
              <MenuItem value="nurse">Nurse</MenuItem>
              <MenuItem value="hospital">Hospital</MenuItem>
              <MenuItem value="staff">Staff</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
              <MenuItem value="virtualcare_admin">Virtual Care Admin</MenuItem>
              <MenuItem value="virtualhome_admin">Virtual Home Admin</MenuItem>
            </TextField>
            {SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role] && (
              <Alert severity="warning">
                {formData.role === 'admin' ? 'Super Admin'
                  : formData.role === 'virtualcare_admin' ? 'Virtual Care Admin'
                  : 'Virtual Home Admin'} already exists. Only one account is allowed for this role.
              </Alert>
            )}
            {formData.role === 'hospital' && (
              <>
                <TextField
                  fullWidth
                  label="Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    label="Registration Number"
                    name="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={handleChange}
                  />
                  <TextField
                    fullWidth
                    label="Years of Service"
                    name="yearsOfService"
                    type="number"
                    value={formData.yearsOfService}
                    onChange={handleChange}
                  />
                </Stack>
                <TextField
                  select
                  fullWidth
                  label="Service Lines / Departments"
                  SelectProps={{ multiple: true, value: formData.departmentIds, onChange: handleDepartmentChange }}
                  helperText="Choose all that apply"
                >
                  {departments.map((d) => (
                    <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                  ))}
                </TextField>
              </>
            )}
            <Button
              type="submit"
              variant="contained"
              disabled={submitting || (SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role])}
            >
              {submitting ? 'Creating...' : 'Create User'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* ------------------------------------------------------------------ */}
      {/* Nurse Management                                                    */}
      {/* ------------------------------------------------------------------ */}
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>Manage Nurses</Typography>
        {nurseStatus.message && (
          <Alert severity={nurseStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {nurseStatus.message}
          </Alert>
        )}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Reg. Number</TableCell>
              <TableCell>Qualification</TableCell>
              <TableCell>Specialization</TableCell>
              <TableCell>License Verified</TableCell>
              <TableCell>Active</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {nurses.map((n) => (
              <TableRow key={n.nurse_id} hover>
                <TableCell>{`${n.first_name || ''} ${n.last_name || ''}`.trim() || '—'}</TableCell>
                <TableCell>{n.email}</TableCell>
                <TableCell>{n.registration_number || '—'}</TableCell>
                <TableCell>{n.qualification || '—'}</TableCell>
                <TableCell>{n.specialization || '—'}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={n.license_verified ? 'Verified' : 'Pending'}
                    color={n.license_verified ? 'success' : 'warning'}
                  />
                </TableCell>
                <TableCell>{n.is_active ? 'Yes' : 'No'}</TableCell>
                <TableCell align="right">
                  <Button size="small" variant="outlined" onClick={() => openNurseEdit(n)}>
                    Edit
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {nurses.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography variant="body2" color="text.secondary">No nurses registered yet.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {nurseEditForm && (
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="subtitle1" gutterBottom>
              Edit nurse — {nurseEditForm.firstName} {nurseEditForm.lastName} ({nurseEditForm.email})
            </Typography>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="First Name"
                  value={nurseEditForm.firstName}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, firstName: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Last Name"
                  value={nurseEditForm.lastName}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, lastName: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Email"
                  type="email"
                  value={nurseEditForm.email}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, email: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Phone"
                  value={nurseEditForm.phone}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, phone: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Registration Number"
                  value={nurseEditForm.registrationNumber}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, registrationNumber: e.target.value })}
                  fullWidth
                  helperText="e.g. MH/2020/12345"
                />
                <TextField
                  label="Nursing Council"
                  value={nurseEditForm.nursingCouncilRegistration}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, nursingCouncilRegistration: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Qualification"
                  value={nurseEditForm.qualification}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, qualification: e.target.value })}
                  fullWidth
                  placeholder="B.Sc Nursing, GNM, ANM"
                />
                <TextField
                  label="Specialization"
                  value={nurseEditForm.specialization}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, specialization: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="License Number"
                  value={nurseEditForm.licenseNumber}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseNumber: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="License Issuing Authority"
                  value={nurseEditForm.licenseIssuingAuthority}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseIssuingAuthority: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="License Valid From"
                  type="date"
                  value={nurseEditForm.licenseValidFrom}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidFrom: e.target.value })}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label="License Valid Until"
                  type="date"
                  value={nurseEditForm.licenseValidUntil}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidUntil: e.target.value })}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label="Years of Experience"
                  type="number"
                  value={nurseEditForm.experienceYears}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, experienceYears: e.target.value })}
                  fullWidth
                  inputProps={{ min: 0 }}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  label="Employment Type"
                  value={nurseEditForm.employmentType}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, employmentType: e.target.value })}
                  fullWidth
                >
                  {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (
                    <MenuItem key={v} value={v}>{v.replace('_',' ')}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Preferred Shift"
                  value={nurseEditForm.preferredShift}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, preferredShift: e.target.value })}
                  fullWidth
                >
                  {['DAY','NIGHT','ROTATING','FLEXIBLE'].map((v) => (
                    <MenuItem key={v} value={v}>{v}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Max Hours/Week"
                  type="number"
                  value={nurseEditForm.maxHoursPerWeek}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, maxHoursPerWeek: e.target.value })}
                  fullWidth
                  inputProps={{ min: 0, max: 80 }}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  label="Availability Status"
                  value={nurseEditForm.availabilityStatus}
                  onChange={(e) => setNurseEditForm({ ...nurseEditForm, availabilityStatus: e.target.value })}
                  fullWidth
                >
                  {['AVAILABLE','ON_DUTY','ON_BREAK','OFF_DUTY','ON_LEAVE','UNAVAILABLE'].map((v) => (
                    <MenuItem key={v} value={v}>{v.replace(/_/g,' ')}</MenuItem>
                  ))}
                </TextField>
              </Stack>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <Button
                  variant={nurseEditForm.licenseVerified ? 'contained' : 'outlined'}
                  color={nurseEditForm.licenseVerified ? 'success' : 'inherit'}
                  onClick={() => setNurseEditForm({ ...nurseEditForm, licenseVerified: !nurseEditForm.licenseVerified })}
                >
                  License {nurseEditForm.licenseVerified ? 'Verified ✓' : 'Unverified'}
                </Button>
                <Button
                  variant={nurseEditForm.isVerified ? 'contained' : 'outlined'}
                  color={nurseEditForm.isVerified ? 'success' : 'inherit'}
                  onClick={() => setNurseEditForm({ ...nurseEditForm, isVerified: !nurseEditForm.isVerified })}
                >
                  Profile {nurseEditForm.isVerified ? 'Verified ✓' : 'Unverified'}
                </Button>
                <Button
                  variant={nurseEditForm.isActive ? 'contained' : 'outlined'}
                  color={nurseEditForm.isActive ? 'primary' : 'error'}
                  onClick={() => setNurseEditForm({ ...nurseEditForm, isActive: !nurseEditForm.isActive })}
                >
                  {nurseEditForm.isActive ? 'Active' : 'Inactive'}
                </Button>
              </Stack>
              <Stack direction="row" spacing={2}>
                <Button variant="contained" onClick={saveNurse}>Save Nurse</Button>
                <Button variant="text" onClick={() => setNurseEditForm(null)}>Cancel</Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Paper>

      {/* ------------------------------------------------------------------ */}
      {/* Pending Provider Approvals                                          */}
      {/* ------------------------------------------------------------------ */}
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Pending Provider Approvals
          {pendingProviders.length > 0 && (
            <Chip label={pendingProviders.length} color="warning" size="small" sx={{ ml: 1 }} />
          )}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Doctors and hospitals who have submitted a provider profile. Approve to make them visible to patients.
        </Typography>
        {providerApprovalStatus.message && (
          <Alert severity={providerApprovalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {providerApprovalStatus.message}
          </Alert>
        )}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Specialization</TableCell>
              <TableCell>Submitted</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pendingProviders.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{p.name}</TableCell>
                <TableCell>
                  <Chip label={p.type} size="small" variant="outlined" />
                </TableCell>
                <TableCell>{p.email || '—'}</TableCell>
                <TableCell>{p.specialization || '—'}</TableCell>
                <TableCell>{p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}</TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    sx={{ mr: 1 }}
                    onClick={() => handleApproveProvider(p.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={() => handleRejectProvider(p.id)}
                  >
                    Reject
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {pendingProviders.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary">
                    No pending provider applications.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 4, mt: 4 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
          <Typography variant="h6">Manage Providers</Typography>
          <Typography variant="body2" color="text.secondary">{filteredProviders.length} of {providers.length} shown</Typography>
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            size="small"
            placeholder="Search by name, email, specialty, city…"
            value={providerSearch}
            onChange={(e) => setProviderSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ flexGrow: 1 }}
          />
          <TextField
            select
            size="small"
            label="Filter by type"
            value={providerTypeFilter}
            onChange={(e) => setProviderTypeFilter(e.target.value)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All types</MenuItem>
            <MenuItem value="doctor">Doctor</MenuItem>
            <MenuItem value="hospital">Hospital</MenuItem>
            <MenuItem value="lab">Lab</MenuItem>
            <MenuItem value="pharmacy">Pharmacy</MenuItem>
          </TextField>
        </Stack>
        {providerStatus.message && (
          <Alert severity={providerStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {providerStatus.message}
          </Alert>
        )}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>License</TableCell>
              <TableCell>Specialty</TableCell>
              <TableCell>Services</TableCell>
              <TableCell>Fee</TableCell>
              <TableCell>Tier</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredProviders.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.type}</TableCell>
                <TableCell>{p.license_number || '—'}</TableCell>
                <TableCell>{p.specialization || '—'}</TableCell>
                <TableCell>{Array.isArray(p.services) ? (p.services.join(', ') || '—') : p.services || '—'}</TableCell>
                <TableCell>{p.consultation_fee || '—'}</TableCell>
                <TableCell>{p.subscription_tier || '—'}</TableCell>
                <TableCell>
                  <Chip
                    label={p.is_active ? 'Active' : 'Pending'}
                    size="small"
                    color={p.is_active ? 'success' : 'warning'}
                  />
                </TableCell>
                <TableCell align="right">
                  <Button size="small" variant="outlined" onClick={() => openProviderEdit(p)}>
                    Edit
                  </Button>
                  <Button size="small" color="error" sx={{ ml: 1 }} onClick={() => deleteProvider(p.id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filteredProviders.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <Typography variant="body2" color="text.secondary">
                    {providers.length === 0 ? 'No providers found.' : 'No providers match your search.'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {providerForm && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Edit provider #{providerForm.id}
            </Typography>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Name" value={providerForm.name} onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })} fullWidth />
                <TextField
                  select
                  label="Type"
                  value={providerForm.type}
                  onChange={(e) => setProviderForm({ ...providerForm, type: e.target.value })}
                  fullWidth
                >
                  <MenuItem value="doctor">Doctor</MenuItem>
                  <MenuItem value="hospital">Hospital</MenuItem>
                  <MenuItem value="lab">Lab</MenuItem>
                  <MenuItem value="pharmacy">Pharmacy</MenuItem>
                </TextField>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="License number"
                  value={providerForm.licenseNumber}
                  onChange={(e) => setProviderForm({ ...providerForm, licenseNumber: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Primary Specialty"
                  value={providerForm.specialization}
                  onChange={(e) => setProviderForm({ ...providerForm, specialization: e.target.value })}
                  fullWidth
                  helperText="Main specialization shown on public profile"
                />
              </Stack>
              <TextField
                select
                label="Practice Areas / Service Lines"
                SelectProps={{
                  multiple: true,
                  value: Array.isArray(providerForm.services) ? providerForm.services : [],
                  onChange: handleEditServicesChange,
                  renderValue: (selected) => selected.join(', '),
                }}
                helperText="Select all specializations this provider practices"
                fullWidth
              >
                {MEDICAL_SPECIALIZATIONS.map((s) => (
                  <MenuItem key={s} value={s}
                    sx={{ fontWeight: (Array.isArray(providerForm.services) && providerForm.services.includes(s)) ? 700 : 400 }}
                  >
                    {s}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Service Lines / Departments"
                SelectProps={{ multiple: true, value: providerForm.departmentIds || [], onChange: (e) => setProviderForm({ ...providerForm, departmentIds: typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value }) }}
                helperText="Choose all that apply (saved to hospital_departments)"
                fullWidth
              >
                {departments.map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
              </TextField>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Years of experience"
                  type="number"
                  value={providerForm.experienceYears}
                  onChange={(e) => setProviderForm({ ...providerForm, experienceYears: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Consultation fee"
                  type="number"
                  value={providerForm.consultationFee}
                  onChange={(e) => setProviderForm({ ...providerForm, consultationFee: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Subscription tier"
                  value={providerForm.subscriptionTier}
                  onChange={(e) => setProviderForm({ ...providerForm, subscriptionTier: e.target.value })}
                  fullWidth
                />
              </Stack>
              <TextField
                label="Bio / Profile"
                multiline
                minRows={2}
                value={providerForm.bio}
                onChange={(e) => setProviderForm({ ...providerForm, bio: e.target.value })}
                fullWidth
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="City" value={providerForm.city} onChange={(e) => setProviderForm({ ...providerForm, city: e.target.value })} fullWidth />
                <TextField label="State" value={providerForm.state} onChange={(e) => setProviderForm({ ...providerForm, state: e.target.value })} fullWidth />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Phone" value={providerForm.phone} onChange={(e) => setProviderForm({ ...providerForm, phone: e.target.value })} fullWidth />
                <TextField label="Email" value={providerForm.email} onChange={(e) => setProviderForm({ ...providerForm, email: e.target.value })} fullWidth />
              </Stack>
              <Stack direction="row" spacing={2} alignItems="center">
                <Button variant="contained" onClick={saveProvider}>
                  Save provider
                </Button>
                <Button variant="text" onClick={() => setProviderForm(null)}>
                  Cancel
                </Button>
                <Typography variant="body2" color="text.secondary">
                  Status: {providerForm.is_active ? 'Active' : 'Inactive'}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setProviderForm({ ...providerForm, is_active: !providerForm.is_active })}
                >
                  Toggle active
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Paper>

      {/* ------------------------------------------------------------------ */}
      {/* Pending User Approvals                                              */}
      {/* ------------------------------------------------------------------ */}
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Pending Registration Approvals
          {pendingUsers.length > 0 && (
            <Chip label={pendingUsers.length} color="warning" size="small" sx={{ ml: 1 }} />
          )}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          New self-registered users cannot log in until approved here.
        </Typography>
        {approvalStatus.message && (
          <Alert severity={approvalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {approvalStatus.message}
          </Alert>
        )}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Registered</TableCell>
              <TableCell>Rejection Reason</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pendingUsers.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || '—'}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>
                  <Chip label={u.role} size="small" variant="outlined" />
                </TableCell>
                <TableCell>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    placeholder="Optional reason"
                    value={rejectReason[u.id] || ''}
                    onChange={(e) => setRejectReason((prev) => ({ ...prev, [u.id]: e.target.value }))}
                    sx={{ width: 180 }}
                  />
                </TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    sx={{ mr: 1 }}
                    onClick={() => handleApprove(u.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={() => handleReject(u.id)}
                  >
                    Reject
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {pendingUsers.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary">
                    No pending registrations.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* ------------------------------------------------------------------ */}
      {/* All Registered Users                                                */}
      {/* ------------------------------------------------------------------ */}
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          All Registered Users
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Joined</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {allUsers.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || '—'}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>
                  <Chip label={u.role} size="small" variant="outlined" />
                </TableCell>
                <TableCell>
                  <Chip
                    label={u.approval_status || 'approved'}
                    size="small"
                    color={
                      u.approval_status === 'pending' ? 'warning'
                      : u.approval_status === 'rejected' ? 'error'
                      : 'success'
                    }
                  />
                </TableCell>
                <TableCell>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    {u.role === 'doctor' && !doctorHasProvider(u) && (
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={syncingId === u.id}
                        onClick={() => createProviderForDoctor(u)}
                      >
                        {syncingId === u.id ? 'Creating…' : 'Create Provider'}
                      </Button>
                    )}
                    {(u.approval_status === 'pending' || u.approval_status === 'rejected') && (
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() => handleApprove(u.id)}
                      >
                        Approve
                      </Button>
                    )}
                    {u.approval_status === 'pending' && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        onClick={() => handleReject(u.id)}
                      >
                        Reject
                      </Button>
                    )}
                    {(u.role === 'patient' || u.role === 'staff') && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openPatientEdit(u)}
                      >
                        Edit
                      </Button>
                    )}
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => handleDeleteUser(u)}
                    >
                      Delete
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
            {allUsers.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary">No users found.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {patientEditForm && (
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="subtitle1" gutterBottom>
              Edit User — {patientEditForm.firstName} {patientEditForm.lastName} ({patientEditForm.email})
            </Typography>
            {patientStatus.message && (
              <Alert severity={patientStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {patientStatus.message}
              </Alert>
            )}
            <Stack spacing={2}>
              <TextField
                label="Email Address"
                type="email"
                value={patientEditForm.email}
                onChange={(e) => setPatientEditForm({ ...patientEditForm, email: e.target.value })}
                fullWidth
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="First Name"
                  value={patientEditForm.firstName}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, firstName: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Last Name"
                  value={patientEditForm.lastName}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, lastName: e.target.value })}
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Phone"
                  value={patientEditForm.phone}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, phone: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Date of Birth"
                  type="date"
                  value={patientEditForm.dateOfBirth}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, dateOfBirth: e.target.value })}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  label="Gender"
                  value={patientEditForm.gender}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, gender: e.target.value })}
                  fullWidth
                >
                  {['Male','Female','Other','Prefer not to say'].map((g) => (
                    <MenuItem key={g} value={g}>{g}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Blood Group"
                  value={patientEditForm.bloodGroup}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, bloodGroup: e.target.value })}
                  fullWidth
                >
                  {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => (
                    <MenuItem key={b} value={b}>{b}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="ABHA Number"
                  value={patientEditForm.abhaNumber}
                  onChange={(e) => setPatientEditForm({ ...patientEditForm, abhaNumber: e.target.value })}
                  fullWidth
                  helperText="14-digit ABHA / Health ID"
                />
              </Stack>
              <TextField
                label="Address"
                value={patientEditForm.address}
                onChange={(e) => setPatientEditForm({ ...patientEditForm, address: e.target.value })}
                fullWidth
                multiline
                rows={2}
              />
              <Stack direction="row" spacing={2}>
                <Button
                  variant={patientEditForm.isActive ? 'contained' : 'outlined'}
                  color={patientEditForm.isActive ? 'primary' : 'error'}
                  onClick={() => setPatientEditForm({ ...patientEditForm, isActive: !patientEditForm.isActive })}
                >
                  {patientEditForm.isActive ? 'Active' : 'Inactive'}
                </Button>
              </Stack>
              <Stack direction="row" spacing={2}>
                <Button variant="contained" onClick={savePatient}>Save Changes</Button>
                <Button variant="text" onClick={() => { setPatientEditForm(null); setPatientStatus({ type: '', message: '' }); }}>Cancel</Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default AdminUsers;
