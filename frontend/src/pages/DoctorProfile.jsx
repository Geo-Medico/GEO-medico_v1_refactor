import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  InputAdornment,
  MenuItem,
  Select,
  Snackbar,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LogoutIcon from '@mui/icons-material/Logout';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import BadgeIcon from '@mui/icons-material/Badge';
import WorkIcon from '@mui/icons-material/Work';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';
import VerifiedIcon from '@mui/icons-material/Verified';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

// ─── helpers ────────────────────────────────────────────────────────────────

const SPECIALIZATIONS = [
  'General Physician', 'Cardiologist', 'Dermatologist', 'Neurologist',
  'Orthopedist', 'Pediatrician', 'Psychiatrist', 'Radiologist',
  'Surgeon', 'Gynecologist', 'Oncologist', 'Ophthalmologist',
  'ENT Specialist', 'Urologist', 'Endocrinologist', 'Gastroenterologist',
  'Pulmonologist', 'Nephrologist', 'Rheumatologist', 'Other',
];

const PRACTICE_AREAS = [
  'General Practice', 'Family Medicine', 'Internal Medicine', 'Emergency Medicine',
  'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
  'Hematology', 'Infectious Disease', 'Nephrology', 'Neurology',
  'Oncology', 'Ophthalmology', 'Orthopedics', 'Otolaryngology (ENT)',
  'Pediatrics', 'Psychiatry', 'Pulmonology', 'Radiology',
  'Rheumatology', 'Surgery (General)', 'Urology', 'Obstetrics & Gynecology',
  'Anesthesiology', 'Geriatrics', 'Sports Medicine', 'Palliative Care',
  'Physiotherapy', 'Dentistry', 'Dietetics & Nutrition', 'Pathology', 'Mental Health',
];

const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    const MAX = 300;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = reject;
    img.src = url;
  });

const SectionCard = ({ icon, title, subtitle, children }) => (
  <Card
    elevation={0}
    sx={{
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 3,
      mb: 3,
      overflow: 'visible',
    }}
  >
    <CardContent sx={{ p: { xs: 2, md: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 3 }}>
        <Box sx={{ mt: 0.25 }}>{icon}</Box>
        <Box sx={{ flex: 1 }}>
          <Typography fontWeight={700} fontSize={15}>{title}</Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">{subtitle}</Typography>
          )}
        </Box>
      </Box>
      {children}
    </CardContent>
  </Card>
);

// ─── main component ─────────────────────────────────────────────────────────

export default function DoctorProfile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [providerId, setProviderId] = useState(null);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });

  // health tips state
  const EMPTY_TIP = { title: '', body: '' };
  const [tips, setTips] = useState([{ ...EMPTY_TIP }]);
  const [savingTips, setSavingTips] = useState(false);

  const [avatarSrc, setAvatarSrc] = useState(null);
  const [hprVerified, setHprVerified] = useState(false);
  const [verifyingHpr, setVerifyingHpr] = useState(false);

  // form fields
  const [form, setForm] = useState({
    // personal
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    // professional
    name: '',
    specialization: '',
    licenseNumber: '',
    hprId: '',
    experienceYears: '',
    consultationFee: '',
    // address
    address: '',
    city: '',
    state: '',
    zipCode: '',
    // bio
    bio: '',
    // practice areas / service lines
    services: [],
    // notification prefs (stored locally for now)
    notifyEmail: true,
    notifySMS: false,
    notifyAppointment: true,
    notifyReschedule: true,
    notifyReminder: true,
  });

  // load provider record on mount
  useEffect(() => {
    if (!user?.email) return;
    (async () => {
      setLoading(true);
      try {
        // avatar
        if (user.avatarUrl) setAvatarSrc(user.avatarUrl);
        // provider record
        const res = await api.get('/providers');
        const list = Array.isArray(res.data) ? res.data : (res.data?.providers || []);
        const provider = list.find(
          (p) => p.email && user.email && p.email.toLowerCase() === user.email.toLowerCase()
        );
        if (provider) {
          setProviderId(provider.id);
          const rawServices = provider.services;
          let parsedServices = [];
          if (Array.isArray(rawServices)) parsedServices = rawServices.filter(Boolean);
          else if (typeof rawServices === 'string') {
            try { const p = JSON.parse(rawServices); parsedServices = Array.isArray(p) ? p.filter(Boolean) : []; } catch { parsedServices = []; }
          }
          setHprVerified(!!provider.abdm_registered);
          setForm((prev) => ({
            ...prev,
            firstName: user.firstName || provider.name?.split(' ')[0] || '',
            lastName: user.lastName || provider.name?.split(' ').slice(1).join(' ') || '',
            email: provider.email || user.email || '',
            phone: provider.phone || user.phone || '',
            name: provider.name || '',
            specialization: provider.specialization || '',
            licenseNumber: provider.license_number || '',
            hprId: provider.hpr_id || '',
            experienceYears: provider.experience_years ?? '',
            consultationFee: provider.consultation_fee ?? '',
            address: provider.address || '',
            city: provider.city || '',
            state: provider.state || '',
            zipCode: provider.zip_code || '',
            bio: provider.bio || '',
            services: parsedServices,
          }));
          // load health tips
          const rawTips = Array.isArray(provider.health_tips) ? provider.health_tips : [];
          setTips(rawTips.length ? rawTips.map((t) => ({ title: t.title || '', body: t.body || '' })) : [{ ...EMPTY_TIP }]);
        } else {
          // No provider record yet — pre-fill from auth user
          setForm((prev) => ({
            ...prev,
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            email: user.email || '',
            phone: user.phone || '',
          }));
        }
      } catch {
        showSnack('Failed to load profile data', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.email]);

  const showSnack = (msg, severity = 'success') => setSnack({ open: true, msg, severity });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showSnack('Please select an image file.', 'error');
      return;
    }
    setAvatarLoading(true);
    try {
      const base64 = await resizeImage(file);
      setAvatarSrc(base64);
      await api.patch('/users/me/avatar', { avatar: base64 });
      if (updateUser) updateUser({ ...user, avatarUrl: base64 });
      showSnack('Profile photo updated!');
    } catch {
      showSnack('Failed to upload photo.', 'error');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleDeleteAvatar = async () => {
    setAvatarLoading(true);
    try {
      await api.patch('/users/me/avatar', { avatar: null });
      setAvatarSrc(null);
      if (updateUser) updateUser({ ...user, avatarUrl: null });
      showSnack('Profile photo removed.');
    } catch {
      showSnack('Failed to remove photo.', 'error');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();

      // Persist personal info (name/phone) to the users table so it survives re-login
      let updatedUserData = null;
      if (user?.id) {
        const userRes = await api.put(`/users/${user.id}`, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone,
        });
        updatedUserData = userRes.data?.user;
      }

      if (providerId) {
        await api.put(`/providers/${providerId}`, {
          name: fullName || form.name,
          specialization: form.specialization,
          licenseNumber: form.licenseNumber,
          hprId: form.hprId || undefined,
          experienceYears: form.experienceYears !== '' ? Number(form.experienceYears) : undefined,
          consultationFee: form.consultationFee !== '' ? Number(form.consultationFee) : undefined,
          phone: form.phone,
          address: form.address,
          city: form.city,
          state: form.state,
          zipCode: form.zipCode,
          bio: form.bio,
          services: form.services && form.services.length ? form.services : null,
        });
      }
      // Update auth context from server response (or form values as fallback)
      if (updateUser) {
        updateUser({
          ...user,
          firstName: updatedUserData?.first_name || form.firstName,
          lastName: updatedUserData?.last_name || form.lastName,
          phone: updatedUserData?.phone || form.phone,
        });
      }
      showSnack('Profile saved successfully!');
    } catch (err) {
      showSnack(err.response?.data?.error || 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTips = async () => {
    if (!providerId) return;
    setSavingTips(true);
    try {
      const payload = tips
        .filter((t) => t.title.trim() && t.body.trim())
        .slice(0, 3)
        .map((t) => ({ title: t.title.trim(), body: t.body.trim(), publishedAt: new Date().toISOString() }));
      await api.put(`/providers/${providerId}`, { healthTips: payload });
      showSnack('Health tips published to the bulletin!');
    } catch (err) {
      showSnack(err.response?.data?.error || 'Failed to save health tips.', 'error');
    } finally {
      setSavingTips(false);
    }
  };

  const handleVerifyHpr = async () => {
    if (!providerId || !form.hprId.trim()) {
      showSnack('Please enter your HPR ID first.', 'error');
      return;
    }
    setVerifyingHpr(true);
    try {
      const res = await api.post('/hpr/verify', {
        hprId: form.hprId.trim(),
        providerId,
      });
      const data = res.data;
      if (data.verified) {
        setHprVerified(true);
        if (data.name)           setForm((prev) => ({ ...prev, name: data.name }));
        if (data.specialization) setForm((prev) => ({ ...prev, specialization: data.specialization }));
        if (data.licenseNumber)  setForm((prev) => ({ ...prev, licenseNumber: data.licenseNumber }));
        showSnack('HPR ID verified with NHA registry!');
      } else {
        showSnack(data.warning || 'HPR ID saved but NHA registry unreachable. Try again later.', 'warning');
      }
    } catch (err) {
      showSnack(err.response?.data?.error || 'HPR verification failed.', 'error');
    } finally {
      setVerifyingHpr(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const isVerified = user?.isVerified;

  return (
    <Container maxWidth="md" sx={{ py: { xs: 2, md: 4 } }}>
      {/* Page header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Settings</Typography>
      </Box>

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{
          mb: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minWidth: 'unset', px: 2 },
        }}
      >
        <Tab label="Account Settings" />
        <Tab label="Health Tips" />
        <Tab label="Notifications" />
        <Tab label="Security" />
      </Tabs>

      {/* ── TAB 0: Account Settings ── */}
      {tab === 0 && (
        <>
          {/* Profile Picture */}
          <SectionCard
            icon={<PhotoCameraIcon color="primary" />}
            title="Your Profile Pic"
            subtitle="This will be displayed on your profile."
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
              <Box sx={{ position: 'relative' }}>
                <Avatar
                  src={avatarSrc || undefined}
                  sx={{ width: 90, height: 90, fontSize: 32, bgcolor: 'primary.main' }}
                >
                  {!avatarSrc && (form.firstName.charAt(0) || 'D').toUpperCase()}
                </Avatar>
                {avatarLoading && (
                  <CircularProgress
                    size={90}
                    sx={{ position: 'absolute', top: 0, left: 0, color: 'primary.main' }}
                  />
                )}
              </Box>
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleAvatarChange}
              />
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                <Button
                  variant="outlined"
                  startIcon={<PhotoCameraIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarLoading}
                  sx={{ textTransform: 'none', borderRadius: 2 }}
                >
                  Upload new picture
                </Button>
                {avatarSrc && (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteOutlineIcon />}
                    onClick={handleDeleteAvatar}
                    disabled={avatarLoading}
                    sx={{ textTransform: 'none', borderRadius: 2 }}
                  >
                    Delete
                  </Button>
                )}
              </Box>
            </Box>
          </SectionCard>

          {/* Personal Info */}
          <SectionCard
            icon={<PersonIcon color="primary" />}
            title="Personal Info."
            subtitle="Add your personal information."
          >
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>First Name</Typography>
                <TextField
                  fullWidth size="small" name="firstName" value={form.firstName}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="First name"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Last Name</Typography>
                <TextField
                  fullWidth size="small" name="lastName" value={form.lastName}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="Last name"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Email Address</Typography>
                <TextField
                  fullWidth size="small" name="email" value={form.email}
                  disabled
                  sx={{ mt: 0.5 }}
                  InputProps={{
                    endAdornment: isVerified ? (
                      <InputAdornment position="end">
                        <Tooltip title="Verified">
                          <VerifiedIcon fontSize="small" sx={{ color: 'success.main' }} />
                        </Tooltip>
                      </InputAdornment>
                    ) : null,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Mobile Number</Typography>
                <TextField
                  fullWidth size="small" name="phone" value={form.phone}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="+91 xxxxxxxxxx"
                />
              </Grid>
            </Grid>
          </SectionCard>

          {/* Professional Info */}
          <SectionCard
            icon={<BadgeIcon color="primary" />}
            title="Professional Info."
            subtitle="Your clinical credentials and practice details."
          >
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Specialization</Typography>
                <Select
                  fullWidth size="small" name="specialization" value={form.specialization}
                  onChange={handleChange} displayEmpty sx={{ mt: 0.5 }}
                >
                  <MenuItem value=""><em>Select specialization</em></MenuItem>
                  {SPECIALIZATIONS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </Select>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>License / Registration No.</Typography>
                <TextField
                  fullWidth size="small" name="licenseNumber" value={form.licenseNumber}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="MCI-XXXXX"
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  HPR ID (ABDM Health Professional Registry)
                  {hprVerified && (
                    <Tooltip title="Verified with NHA HPR registry">
                      <CheckCircleIcon fontSize="inherit" sx={{ ml: 0.75, color: 'success.main', verticalAlign: 'middle' }} />
                    </Tooltip>
                  )}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'flex-start' }}>
                  <TextField
                    sx={{ flex: 1 }}
                    size="small"
                    name="hprId"
                    value={form.hprId}
                    onChange={(e) => { handleChange(e); setHprVerified(false); }}
                    placeholder="e.g. 27100023546012"
                    helperText={hprVerified ? 'Verified ✓ with NHA registry' : 'Register at hpr.abdm.gov.in'}
                    FormHelperTextProps={{ sx: { color: hprVerified ? 'success.main' : undefined } }}
                  />
                  <Button
                    variant="contained"
                    size="medium"
                    onClick={handleVerifyHpr}
                    disabled={verifyingHpr || !form.hprId.trim()}
                    sx={{ textTransform: 'none', whiteSpace: 'nowrap', minWidth: 110, height: 40 }}
                    startIcon={verifyingHpr ? <CircularProgress size={14} color="inherit" /> : hprVerified ? <CheckCircleIcon fontSize="small" /> : null}
                    color={hprVerified ? 'success' : 'primary'}
                  >
                    {verifyingHpr ? 'Verifying…' : hprVerified ? 'Verified' : 'Verify HPR'}
                  </Button>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Years of Experience</Typography>
                <TextField
                  fullWidth size="small" name="experienceYears" value={form.experienceYears}
                  onChange={handleChange} type="number" inputProps={{ min: 0, max: 60 }}
                  sx={{ mt: 0.5 }} placeholder="e.g. 10"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Consultation Fee (₹)</Typography>
                <TextField
                  fullWidth size="small" name="consultationFee" value={form.consultationFee}
                  onChange={handleChange} type="number" inputProps={{ min: 0 }}
                  sx={{ mt: 0.5 }} placeholder="e.g. 500"
                  InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                />
              </Grid>
            </Grid>
          </SectionCard>

          {/* Practice Areas / Quick Service Lines */}
          <SectionCard
            icon={<MedicalServicesIcon color="primary" />}
            title="Quick Service Lines"
            subtitle="Select your practice areas — these appear as Quick Services tiles on your dashboard."
          >
            {Array.isArray(form.services) && form.services.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                  Currently selected ({form.services.length})
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {form.services.map((s) => (
                    <Chip
                      key={s}
                      label={s}
                      size="small"
                      color="primary"
                      variant="filled"
                      onDelete={() => setForm((prev) => ({ ...prev, services: prev.services.filter((x) => x !== s) }))}
                    />
                  ))}
                </Box>
              </Box>
            )}
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 1 }}>
              {Array.isArray(form.services) && form.services.length > 0 ? 'Click to add or remove areas' : 'Click an area to add it'}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {PRACTICE_AREAS.map((area) => {
                const selected = Array.isArray(form.services) && form.services.includes(area);
                return (
                  <Chip
                    key={area}
                    label={area}
                    size="small"
                    clickable
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        services: selected
                          ? prev.services.filter((x) => x !== area)
                          : [...(prev.services || []), area],
                      }))
                    }
                    variant={selected ? 'filled' : 'outlined'}
                    color={selected ? 'primary' : 'default'}
                    sx={{ fontWeight: selected ? 700 : 400, transition: 'all 0.15s' }}
                  />
                );
              })}
            </Box>
          </SectionCard>

          {/* Address & Bio */}
          <SectionCard
            icon={<LocationOnIcon color="primary" />}
            title="Address & Bio"
            subtitle="Your clinic address and professional bio."
          >
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Address Line 1</Typography>
                <TextField
                  fullWidth size="small" name="address" value={form.address}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="Street / Clinic address"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>City</Typography>
                <TextField
                  fullWidth size="small" name="city" value={form.city}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="City"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>State</Typography>
                <TextField
                  fullWidth size="small" name="state" value={form.state}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="State"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>PIN / Zip Code</Typography>
                <TextField
                  fullWidth size="small" name="zipCode" value={form.zipCode}
                  onChange={handleChange} sx={{ mt: 0.5 }} placeholder="560001"
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>Bio</Typography>
                <TextField
                  fullWidth multiline rows={5} name="bio" value={form.bio}
                  onChange={handleChange} sx={{ mt: 0.5 }}
                  placeholder="Write a professional bio — your expertise, experience, and approach to patient care..."
                />
              </Grid>
            </Grid>
          </SectionCard>

          {/* Save button */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
            <Button
              variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
              onClick={handleSave} disabled={saving}
              sx={{ textTransform: 'none', borderRadius: 2, px: 4, fontWeight: 600 }}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          </Box>

          {/* Account Security */}
          <SectionCard
            icon={<SecurityIcon color="error" />}
            title="Account Security"
            subtitle="Manage your account security."
          >
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                startIcon={<LogoutIcon />}
                onClick={handleLogout}
                sx={{ textTransform: 'none', borderRadius: 2 }}
              >
                Logout
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteForeverIcon />}
                onClick={() => showSnack('Please contact support to delete your account.', 'warning')}
                sx={{ textTransform: 'none', borderRadius: 2 }}
              >
                Delete my account
              </Button>
            </Box>
          </SectionCard>
        </>
      )}

      {/* ── TAB 1: Health Tips ── */}
      {tab === 1 && (
        <SectionCard
          icon={<LightbulbIcon sx={{ color: '#F59E0B' }} />}
          title="Health Tips for Patients"
          subtitle="Write up to 3 health tips. They appear in the GeoMedico landing page bulletin board — visible to all visitors."
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {tips.slice(0, 3).map((tip, idx) => (
              <Box key={idx} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', borderRadius: 2, position: 'relative' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block', mb: 1 }}>
                  TIP {idx + 1}
                </Typography>
                <TextField
                  fullWidth size="small" label="Title"
                  placeholder="e.g. Stay Hydrated This Summer"
                  value={tip.title}
                  onChange={(e) => setTips((prev) => prev.map((t, i) => i === idx ? { ...t, title: e.target.value } : t))}
                  sx={{ mb: 1.5 }}
                  inputProps={{ maxLength: 100 }}
                />
                <TextField
                  fullWidth multiline rows={3} label="Tip Content"
                  placeholder="Write your health advice here..."
                  value={tip.body}
                  onChange={(e) => setTips((prev) => prev.map((t, i) => i === idx ? { ...t, body: e.target.value } : t))}
                  inputProps={{ maxLength: 500 }}
                />
                {tips.length > 1 && (
                  <Button
                    size="small" color="error"
                    startIcon={<RemoveCircleOutlineIcon />}
                    onClick={() => setTips((prev) => prev.filter((_, i) => i !== idx))}
                    sx={{ mt: 1, textTransform: 'none' }}
                  >
                    Remove
                  </Button>
                )}
              </Box>
            ))}
            {tips.length < 3 && (
              <Button
                variant="outlined" startIcon={<AddCircleOutlineIcon />}
                onClick={() => setTips((prev) => [...prev, { ...EMPTY_TIP }])}
                sx={{ textTransform: 'none', alignSelf: 'flex-start' }}
              >
                Add Another Tip
              </Button>
            )}
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button
              variant="contained"
              startIcon={savingTips ? <CircularProgress size={16} color="inherit" /> : <LightbulbIcon />}
              onClick={handleSaveTips}
              disabled={savingTips || !providerId}
              sx={{ textTransform: 'none', borderRadius: 2, px: 4, fontWeight: 600, bgcolor: '#F59E0B', '&:hover': { bgcolor: '#D97706' } }}
            >
              {savingTips ? 'Publishing…' : 'Publish Tips'}
            </Button>
          </Box>
        </SectionCard>
      )}

      {/* ── TAB 2: Notifications (was TAB 1) ── */}
      {tab === 2 && (
        <SectionCard
          icon={<NotificationsIcon color="primary" />}
          title="Notification Preferences"
          subtitle="Choose how you want to be notified."
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[
              { key: 'notifyEmail', label: 'Email notifications', desc: 'Receive appointment summaries and alerts by email' },
              { key: 'notifySMS', label: 'SMS notifications', desc: 'Receive SMS reminders for upcoming appointments' },
              { key: 'notifyAppointment', label: 'New appointment alerts', desc: 'Notify when a patient books an appointment' },
              { key: 'notifyReschedule', label: 'Reschedule alerts', desc: 'Notify when an appointment is rescheduled' },
              { key: 'notifyReminder', label: 'Daily schedule reminder', desc: "Morning summary of your day's appointments" },
            ].map(({ key, label, desc }) => (
              <Box
                key={key}
                sx={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  p: 2, borderRadius: 2, bgcolor: 'grey.50', border: '1px solid', borderColor: 'divider',
                }}
              >
                <Box>
                  <Typography fontWeight={600} fontSize={14}>{label}</Typography>
                  <Typography variant="caption" color="text.secondary">{desc}</Typography>
                </Box>
                <Box
                  onClick={() => setForm((prev) => ({ ...prev, [key]: !prev[key] }))}
                  sx={{
                    width: 44, height: 24, borderRadius: 12, cursor: 'pointer',
                    bgcolor: form[key] ? 'primary.main' : 'grey.300',
                    position: 'relative', transition: 'background 0.2s',
                    flexShrink: 0, ml: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 18, height: 18, bgcolor: 'white', borderRadius: '50%',
                      position: 'absolute', top: 3,
                      left: form[key] ? 23 : 3,
                      transition: 'left 0.2s',
                      boxShadow: 1,
                    }}
                  />
                </Box>
              </Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button
              variant="contained"
              onClick={() => showSnack('Notification preferences saved!')}
              sx={{ textTransform: 'none', borderRadius: 2, px: 4 }}
            >
              Save Preferences
            </Button>
          </Box>
        </SectionCard>
      )}

      {/* ── TAB 3: Security (was TAB 2) ── */}
      {tab === 3 && (
        <SectionCard
          icon={<SecurityIcon color="primary" />}
          title="Security Settings"
          subtitle="Manage your password and account access."
        >
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Current Password</Typography>
              <TextField fullWidth size="small" type="password" sx={{ mt: 0.5 }} placeholder="Enter current password" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>New Password</Typography>
              <TextField fullWidth size="small" type="password" sx={{ mt: 0.5 }} placeholder="New password" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>Confirm New Password</Typography>
              <TextField fullWidth size="small" type="password" sx={{ mt: 0.5 }} placeholder="Confirm new password" />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <Button
              variant="contained"
              onClick={() => showSnack('Password reset is handled via email. Please use "Forgot Password" on the login page.', 'info')}
              sx={{ textTransform: 'none', borderRadius: 2, px: 4 }}
            >
              Change Password
            </Button>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {isVerified
                ? <Chip icon={<VerifiedIcon />} label="Verified Account" color="success" size="small" />
                : <Chip label="Unverified" color="warning" size="small" />}
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box>
            <Typography fontWeight={700} fontSize={14} gutterBottom>Active Sessions</Typography>
            <Box
              sx={{
                p: 2, borderRadius: 2, bgcolor: 'grey.50',
                border: '1px solid', borderColor: 'divider',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}
            >
              <Box>
                <Typography fontSize={13} fontWeight={600}>Current session — This device</Typography>
                <Typography variant="caption" color="text.secondary">Logged in as {user?.email}</Typography>
              </Box>
              <Chip label="Active" color="success" size="small" />
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              sx={{ textTransform: 'none', borderRadius: 2 }}
            >
              Logout
            </Button>
            <Button
              variant="outlined" color="error"
              startIcon={<DeleteForeverIcon />}
              onClick={() => showSnack('Please contact support to delete your account.', 'warning')}
              sx={{ textTransform: 'none', borderRadius: 2 }}
            >
              Delete my account
            </Button>
          </Box>
        </SectionCard>
      )}

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </Container>
  );
}
