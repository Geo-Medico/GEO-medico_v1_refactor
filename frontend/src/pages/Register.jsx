import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  MenuItem,
  CircularProgress,
  Chip,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';

const Register = () => {
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    name: '',
    role: 'patient',
    phone: '',
    address: '',
    registrationNumber: '',
    yearsOfService: '',
    services: [],
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    abhaNumber: '',
    // Nurse-specific
    nurseRegistrationNumber: '',
    nursingCouncilRegistration: '',
    qualification: '',
    specialization: '',
    experienceYears: '',
    licenseNumber: '',
    licenseIssuingAuthority: '',
    licenseValidFrom: '',
    licenseValidUntil: '',
    employmentType: '',
    preferredShift: '',
    // Lab-specific
    labName: '',
    // Subscription
    subscriptionTier: 'silver',
  });
  const [error, setError] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [nurseRegValidation, setNurseRegValidation] = useState({ status: 'idle', message: '' }); // idle | checking | valid | invalid
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const roleParam = params.get('role');
    if (roleParam) setFormData((prev) => ({ ...prev, role: roleParam }));
  }, [location.search]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Reset validation if user edits the registration number
    if (e.target.name === 'nurseRegistrationNumber') {
      setNurseRegValidation({ status: 'idle', message: '' });
    }
  };

  const handleValidateNurseReg = async () => {
    if (!formData.nurseRegistrationNumber.trim()) return;
    setNurseRegValidation({ status: 'checking', message: '' });
    try {
      const res = await api.post('/nurses/validate-registration', {
        registrationNumber: formData.nurseRegistrationNumber,
      });
      setNurseRegValidation({
        status: res.data.valid ? 'valid' : 'invalid',
        message: res.data.message,
      });
    } catch (err) {
      setNurseRegValidation({ status: 'invalid', message: 'Could not validate — please check format' });
    }
  };

  const handleServicesChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const genderOptions = ['female', 'male', 'nonBinary', 'preferNot'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    console.log('Submitting registration:', formData);

    try {
      const payload = { ...formData };
      if (formData.role === 'hospital') {
        payload.firstName = formData.name || 'Hospital';
        payload.lastName = '';
      }
      if (formData.role === 'lab') {
        payload.firstName = formData.labName || formData.name || 'Lab';
        payload.lastName = '';
        delete payload.labName;
      }
      if (formData.role === 'driver') {
        // Pack driver-specific fields into address for storage; backend only needs standard user fields
        const driverInfo = [
          formData.driverLicenseNumber ? `License: ${formData.driverLicenseNumber}` : '',
          formData.driverVehicleType ? `Vehicle: ${formData.driverVehicleType}` : '',
          formData.driverVehicleReg ? `Reg: ${formData.driverVehicleReg}` : '',
          formData.city ? `City: ${formData.city}` : '',
          formData.driverLicenseExpiry ? `Expiry: ${formData.driverLicenseExpiry}` : '',
        ].filter(Boolean).join(' | ');
        payload.address = driverInfo;
        delete payload.driverLicenseNumber;
        delete payload.driverLicenseExpiry;
        delete payload.driverVehicleType;
        delete payload.driverVehicleReg;
      }
      if (formData.role === 'lab_admin') {
        payload.firstName = formData.firstName || formData.name || 'Lab Admin';
        payload.lastName = formData.lastName || '';
      }
      if (formData.role !== 'patient') {
        delete payload.dateOfBirth;
        delete payload.gender;
        delete payload.bloodGroup;
        delete payload.abhaNumber;
      }
      // Remove virtual care admin fields (not yet handled by backend)
      if (formData.role !== 'virtualcare_admin' && formData.role !== 'virtualhome_admin') {
        delete payload.organizationName;
        delete payload.city;
        delete payload.state;
      } else {
        // For virtual care admins, use organizationName as firstName
        payload.firstName = formData.organizationName || 'Virtual Care Admin';
        payload.lastName = '';
        delete payload.organizationName;
        delete payload.city;
        delete payload.state;
      }
      const result = await register(payload);
      console.log('Registration result:', result);
      
      if (result.pending) {
        setPendingMessage(result.message || 'Your registration is awaiting admin approval. You will be able to log in once approved.');
      } else if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error || 'Registration failed');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            {t('auth.register.title')}
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {pendingMessage && (
            <Alert severity="info" sx={{ mb: 2 }}>
              {pendingMessage}
            </Alert>
          )}
          {!pendingMessage && <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            {formData.role === 'hospital' ? (
              <TextField
                margin="normal"
                required
                fullWidth
                label={t('auth.register.hospitalName')}
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            ) : (
              <>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label={t('auth.register.firstName')}
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label={t('auth.register.lastName')}
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </>
            )}
            <TextField
              margin="normal"
              required
              fullWidth
              label={t('auth.register.email')}
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              label={t('auth.register.password')}
              name="password"
              type="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              fullWidth
              label={t('auth.register.phone')}
              name="phone"
              value={formData.phone}
              onChange={handleChange}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              select
              label={t('auth.register.role')}
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <MenuItem value="patient">{t('roles.patient')}</MenuItem>
              <MenuItem value="doctor">{t('roles.doctor')}</MenuItem>
              <MenuItem value="nurse">Nurse</MenuItem>
              <MenuItem value="hospital">{t('roles.hospital')}</MenuItem>
              <MenuItem value="staff">{t('roles.staff')}</MenuItem>
              <MenuItem value="driver">Ambulance Driver</MenuItem>
              <MenuItem value="lab">Diagnostic Lab</MenuItem>
              <MenuItem value="lab_admin">Lab Admin</MenuItem>
              <MenuItem value="virtualcare_admin">Virtual Care Admin</MenuItem>
              <MenuItem value="virtualhome_admin">Virtual Home Admin</MenuItem>
            </TextField>
            {formData.role === 'nurse' && (
              <>
                {/* Registration Number with inline validation */}
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mt: 1 }}>
                  <TextField
                    margin="normal"
                    required
                    fullWidth
                    label="Nursing Council Registration Number"
                    name="nurseRegistrationNumber"
                    placeholder="e.g. MH/2020/12345"
                    value={formData.nurseRegistrationNumber}
                    onChange={handleChange}
                    helperText="Format: STATE/YEAR/NUMBER (e.g. MH/2020/12345)"
                    error={nurseRegValidation.status === 'invalid'}
                    sx={{ mt: 0 }}
                  />
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={handleValidateNurseReg}
                    disabled={!formData.nurseRegistrationNumber.trim() || nurseRegValidation.status === 'checking'}
                    sx={{ mt: 2, minWidth: 100, height: 40, flexShrink: 0 }}
                  >
                    {nurseRegValidation.status === 'checking' ? <CircularProgress size={16} /> : 'Validate'}
                  </Button>
                </Box>
                {nurseRegValidation.status !== 'idle' && nurseRegValidation.status !== 'checking' && (
                  <Chip
                    size="small"
                    icon={nurseRegValidation.status === 'valid' ? <CheckCircleOutlineIcon /> : <ErrorOutlineIcon />}
                    label={nurseRegValidation.message}
                    color={nurseRegValidation.status === 'valid' ? 'success' : 'error'}
                    sx={{ mb: 1 }}
                  />
                )}
                <TextField
                  margin="normal"
                  fullWidth
                  label="Nursing Council (full name)"
                  name="nursingCouncilRegistration"
                  placeholder="e.g. Maharashtra Nursing Council"
                  value={formData.nursingCouncilRegistration}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="Qualification"
                  name="qualification"
                  placeholder="e.g. B.Sc Nursing, GNM, ANM"
                  value={formData.qualification}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="Specialization"
                  name="specialization"
                  placeholder="e.g. Critical Care, Pediatrics"
                  value={formData.specialization}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  type="number"
                  label="Years of Experience"
                  name="experienceYears"
                  value={formData.experienceYears}
                  onChange={handleChange}
                  inputProps={{ min: 0, max: 50 }}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="License Number"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="License Issuing Authority"
                  name="licenseIssuingAuthority"
                  placeholder="e.g. Indian Nursing Council"
                  value={formData.licenseIssuingAuthority}
                  onChange={handleChange}
                />
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <TextField
                    margin="normal"
                    fullWidth
                    type="date"
                    label="License Valid From"
                    name="licenseValidFrom"
                    value={formData.licenseValidFrom}
                    onChange={handleChange}
                    InputLabelProps={{ shrink: true }}
                  />
                  <TextField
                    margin="normal"
                    fullWidth
                    type="date"
                    label="License Valid Until"
                    name="licenseValidUntil"
                    value={formData.licenseValidUntil}
                    onChange={handleChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Box>
                <TextField
                  margin="normal"
                  fullWidth
                  select
                  label="Employment Type"
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                >
                  {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (
                    <MenuItem key={v} value={v}>{v.replace('_',' ')}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  margin="normal"
                  fullWidth
                  select
                  label="Preferred Shift"
                  name="preferredShift"
                  value={formData.preferredShift}
                  onChange={handleChange}
                >
                  {['DAY','NIGHT','ROTATING','FLEXIBLE'].map((v) => (
                    <MenuItem key={v} value={v}>{v}</MenuItem>
                  ))}
                </TextField>
              </>
            )}
            {formData.role === 'patient' && (
              <>
                <TextField
                  margin="normal"
                  fullWidth
                  type="date"
                  label={t('auth.register.dateOfBirth')}
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  select
                  label={t('auth.register.gender')}
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  {genderOptions.map((option) => (
                    <MenuItem key={option} value={option}>
                      {t(`auth.register.genderOptions.${option}`)}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.bloodGroup')}
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.abhaNumber')}
                  name="abhaNumber"
                  value={formData.abhaNumber}
                  onChange={handleChange}
                />
              </>
            )}
            {formData.role === 'lab' && (
              <>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="Lab / Diagnostic Centre Name"
                  name="labName"
                  value={formData.labName || ''}
                  onChange={handleChange}
                  placeholder="e.g. City Diagnostics Pvt. Ltd."
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="License / Registration Number"
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                  placeholder="e.g. PCPNDT-2021-XXXX"
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="Specialization / Test Types Offered"
                  name="specialization"
                  value={formData.specialization || ''}
                  onChange={handleChange}
                  placeholder="e.g. Pathology, Radiology, Blood Tests, Imaging"
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </>
            )}
            {formData.role === 'hospital' && (
              <>
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.address')}
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.registrationNumber')}
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label={t('auth.register.yearsOfService')}
                  name="yearsOfService"
                  type="number"
                  value={formData.yearsOfService}
                  onChange={handleChange}
                />
                <TextField
                  select
                  margin="normal"
                  fullWidth
                  label={t('auth.register.services')}
                  SelectProps={{ multiple: true, value: formData.services, onChange: handleServicesChange }}
                  helperText={t('auth.register.servicesHelper')}
                >
                  {['Cardiology','Orthopedics','OB/GYN','Pediatrics','Emergency','Oncology','Radiology','Pathology','Pharmacy','Lab'].map((svc) => (
                    <MenuItem key={svc} value={svc}>{svc}</MenuItem>
                  ))}
                </TextField>
              </>
            )}
            {formData.role === 'driver' && (
              <>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="Driving License Number"
                  name="driverLicenseNumber"
                  value={formData.driverLicenseNumber || ''}
                  onChange={handleChange}
                  placeholder="e.g. DL-0420110149646"
                />
                <TextField
                  margin="normal"
                  fullWidth
                  type="date"
                  label="License Expiry Date"
                  name="driverLicenseExpiry"
                  value={formData.driverLicenseExpiry || ''}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  select
                  label="Vehicle Type"
                  name="driverVehicleType"
                  value={formData.driverVehicleType || ''}
                  onChange={handleChange}
                >
                  <MenuItem value="ambulance">Ambulance</MenuItem>
                  <MenuItem value="transport_van">Patient Transport Van</MenuItem>
                  <MenuItem value="wheelchair_van">Wheelchair-Accessible Van</MenuItem>
                  <MenuItem value="motorbike">Emergency Motorbike</MenuItem>
                </TextField>
                <TextField
                  margin="normal"
                  fullWidth
                  label="Vehicle Registration Number"
                  name="driverVehicleReg"
                  value={formData.driverVehicleReg || ''}
                  onChange={handleChange}
                  placeholder="e.g. MH 12 AB 3456"
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="City / Base Location"
                  name="city"
                  value={formData.city || ''}
                  onChange={handleChange}
                />
              </>
            )}
            {(formData.role === 'virtualcare_admin' || formData.role === 'virtualhome_admin') && (
              <>
                <TextField
                  margin="normal"
                  fullWidth
                  label="Organization / Center Name"
                  name="organizationName"
                  value={formData.organizationName || ''}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="Address"
                  name="address"
                  value={formData.address || ''}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="City"
                  name="city"
                  value={formData.city || ''}
                  onChange={handleChange}
                />
                <TextField
                  margin="normal"
                  fullWidth
                  label="State"
                  name="state"
                  value={formData.state || ''}
                  onChange={handleChange}
                />
              </>
            )}
            {formData.role !== 'admin' && formData.role !== 'lab_admin' && (
              <TextField
                margin="normal"
                required
                fullWidth
                select
                label="Subscription Plan"
                name="subscriptionTier"
                value={formData.subscriptionTier}
                onChange={handleChange}
                helperText="Silver: Dashboard & portal only. Gold: includes Home page."
              >
                <MenuItem value="silver">Silver — Basic Access</MenuItem>
                <MenuItem value="gold">Gold — Full Access (includes Home)</MenuItem>
              </TextField>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              {t('auth.register.submit')}
            </Button>
            <Box sx={{ textAlign: 'center' }}>
              <Link to="/login" style={{ textDecoration: 'none' }}>
                <Typography variant="body2" color="primary">
                  {t('auth.register.loginCta')}
                </Typography>
              </Link>
            </Box>
          </Box>}
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
