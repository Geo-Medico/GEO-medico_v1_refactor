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
} from '@mui/material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const AdminUsers = () => {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [providers, setProviders] = useState([]);
  const [providerForm, setProviderForm] = useState(null);
  const [providerStatus, setProviderStatus] = useState({ type: '', message: '' });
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

  useEffect(() => {
    if (user?.role === 'admin') {
      loadDoctorsAndProviders();
      loadDepartments();
    }
  }, [user?.role]);

  const loadDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (error) {
      console.error('Failed to load departments', error);
    }
  };

  const loadDoctorsAndProviders = async () => {
    try {
      const userApiBase = import.meta.env.VITE_USER_API_URL || 'http://localhost:8088/api';
      const [doctorRes, providerRes] = await Promise.all([
        api.get('/users', { params: { role: 'doctor' }, baseURL: userApiBase }),
        api.get('/providers'),
      ]);
      setDoctors(doctorRes.data?.users || []);
      setProviders(providerRes.data?.providers || []);
    } catch (error) {
      console.error('Failed to load doctors/providers', error);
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

      await api.post('/auth/register', registerPayload);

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

  const doctorHasProvider = (doctor) => {
    if (!doctor?.email) return false;
    return providers.some((p) => (p.email || '').toLowerCase() === doctor.email.toLowerCase());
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
        services: Array.isArray(provider.services) ? provider.services : provider.services ? [provider.services].filter(Boolean) : [],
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
      await api.delete(`/providers/${id}`);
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
              <MenuItem value="hospital">Hospital</MenuItem>
              <MenuItem value="staff">Staff</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </TextField>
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
            <Button type="submit" variant="contained" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create User'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Doctors missing provider listing
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Create provider records so patients can see and book with doctors.
        </Typography>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {doctors
              .filter((d) => !doctorHasProvider(d))
              .map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell>
                    {(doctor.first_name || doctor.firstName || '') + ' ' + (doctor.last_name || doctor.lastName || '')}
                  </TableCell>
                  <TableCell>{doctor.email}</TableCell>
                  <TableCell>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => createProviderForDoctor(doctor)}
                      disabled={syncingId === doctor.id}
                    >
                      {syncingId === doctor.id ? 'Creating...' : 'Create provider'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            {doctors.filter((d) => !doctorHasProvider(d)).length === 0 && (
              <TableRow>
                <TableCell colSpan={3}>
                  <Typography variant="body2" color="text.secondary">
                    All doctors have provider listings.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Manage providers
        </Typography>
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
              <TableCell>Active</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {providers.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.type}</TableCell>
                <TableCell>{p.license_number || '—'}</TableCell>
                <TableCell>{p.specialization || '—'}</TableCell>
                <TableCell>{Array.isArray(p.services) ? (p.services.join(', ') || '—') : p.services || '—'}</TableCell>
                <TableCell>{p.consultation_fee || '—'}</TableCell>
                <TableCell>{p.subscription_tier || '—'}</TableCell>
                <TableCell>{p.is_active ? 'Yes' : 'No'}</TableCell>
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
            {providers.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography variant="body2" color="text.secondary">
                    No providers found.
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
                  label="Specialty / Department"
                  value={providerForm.specialization}
                  onChange={(e) => setProviderForm({ ...providerForm, specialization: e.target.value })}
                  fullWidth
                />
              </Stack>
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
    </Container>
  );
};

export default AdminUsers;
