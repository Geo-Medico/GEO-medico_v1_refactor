import React, { useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Divider,
  Stack,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Link,
} from '@mui/material';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import api from '../utils/api';

/**
 * PatientLookupField
 *
 * Props:
 *   onPatientFound(patient)  — called with the resolved patient object
 *   onClear()                — called when the user clears the selection
 */
export default function PatientLookupField({ onPatientFound, onClear }) {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [aadhar, setAadhar] = useState('');
  const [licence, setLicence] = useState('');
  const [abdmId, setAbdmId] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // found patient
  const [found, setFound] = useState(null);
  // register form state
  const [showRegister, setShowRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState(phone);
  const [regEmail, setRegEmail] = useState(email);
  const [regAadhar, setRegAadhar] = useState(aadhar);
  const [regLicence, setRegLicence] = useState(licence);
  const [regAbdmId, setRegAbdmId] = useState(abdmId);
  const [regGender, setRegGender] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');

  const hasSearchInput = phone || email || aadhar || licence || abdmId;

  // Prefer main token; fall back to department token when staff use this from the dept portal
  const getAuthHeaders = () => {
    const mainToken = localStorage.getItem('token');
    if (mainToken) return {};
    const deptToken = localStorage.getItem('deptToken');
    return deptToken ? { Authorization: `Bearer ${deptToken}` } : {};
  };

  const handleSearch = async () => {
    if (!hasSearchInput) {
      setError('Enter at least one identifier to search.');
      return;
    }
    setError('');
    setFound(null);
    setShowRegister(false);
    setLoading(true);
    try {
      const payload = {};
      if (phone) payload.phone = phone;
      if (email) payload.email = email;
      // Only include optional ID fields when they meet backend minimum lengths
      if (aadhar && aadhar.length === 12) payload.aadharNumber = aadhar;
      if (licence && licence.length >= 4) payload.drivingLicence = licence;
      if (abdmId && abdmId.length >= 4) payload.abdmId = abdmId;

      const res = await api.post('/patients/lookup', payload, { headers: getAuthHeaders() });
      if (res.data.exists) {
        setFound(res.data.patient);
        onPatientFound(res.data.patient);
      } else {
        // prefill register form with search values
        setRegPhone(phone);
        setRegEmail(email);
        setRegAadhar(aadhar);
        setRegLicence(licence);
        setRegAbdmId(abdmId);
        setShowRegister(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Lookup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim()) {
      setRegError('Patient name is required.');
      return;
    }
    if (!regPhone && !regEmail) {
      setRegError('Phone or email is required to register.');
      return;
    }
    setRegError('');
    setRegLoading(true);
    try {
      const parts = regName.trim().split(' ');
      const firstName = parts[0];
      const lastName = parts.slice(1).join(' ') || '';
      const payload = {
        firstName,
        lastName,
        phone: regPhone || undefined,
        email: regEmail || undefined,
        // Only include optional ID fields that satisfy backend length validators
        aadharNumber: (regAadhar && regAadhar.length === 12) ? regAadhar : undefined,
        drivingLicence: (regLicence && regLicence.length >= 4) ? regLicence : undefined,
        abdmId: (regAbdmId && regAbdmId.length >= 4) ? regAbdmId : undefined,
        gender: regGender || undefined,
        dateOfBirth: regDob || undefined,
      };
      const res = await api.post('/patients/walkin', payload, { headers: getAuthHeaders() });
      setFound(res.data.patient);
      setShowRegister(false);
      onPatientFound(res.data.patient);
    } catch (err) {
      if (err.response?.status === 409) {
        // Backend returns the existing patient in the 409 body — use it directly
        const existing = err.response.data?.patient;
        if (existing) {
          setFound(existing);
          setShowRegister(false);
          onPatientFound(existing);
        } else {
          setRegError('A patient with those details already exists. Please search again.');
        }
      } else {
        setRegError(err.response?.data?.error || 'Registration failed. Please try again.');
      }
    } finally {
      setRegLoading(false);
    }
  };

  const handleClear = () => {
    setPhone('');
    setEmail('');
    setAadhar('');
    setLicence('');
    setAbdmId('');
    setFound(null);
    setShowRegister(false);
    setError('');
    onClear();
  };

  if (found) {
    return (
      <Box>
        <Alert
          severity="success"
          action={
            <Link component="button" onClick={handleClear} underline="hover" sx={{ fontSize: 13 }}>
              Change
            </Link>
          }
        >
          <strong>{found.firstName} {found.lastName}</strong>
          {found.phoneNumber && ` · ${found.phoneNumber}`}
          {found.isWalkin && ' · Walk-in'}
          {' · '}Patient ID: <strong>{found.userId}</strong>
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Patient Lookup
      </Typography>

      <Stack spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            label="Phone number"
            size="small"
            fullWidth
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <TextField
            label="Email"
            size="small"
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Stack>

        <Box>
          <Link
            component="button"
            type="button"
            underline="hover"
            onClick={() => setMoreOpen((v) => !v)}
            sx={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            {moreOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            More identifiers (Aadhar / Driving Licence / ABDM)
          </Link>
          <Collapse in={moreOpen}>
            <Stack spacing={1} sx={{ mt: 1 }}>
              <TextField
                label="Aadhar number"
                size="small"
                fullWidth
                inputProps={{ maxLength: 12 }}
                value={aadhar}
                onChange={(e) => setAadhar(e.target.value.replace(/\D/g, ''))}
              />
              <TextField
                label="Driving licence number"
                size="small"
                fullWidth
                inputProps={{ maxLength: 20 }}
                value={licence}
                onChange={(e) => setLicence(e.target.value.toUpperCase())}
              />
              <TextField
                label="ABDM ID"
                size="small"
                fullWidth
                inputProps={{ maxLength: 32 }}
                value={abdmId}
                onChange={(e) => setAbdmId(e.target.value)}
              />
            </Stack>
          </Collapse>
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        <Button
          variant="outlined"
          size="small"
          startIcon={loading ? <CircularProgress size={16} /> : <PersonSearchIcon />}
          disabled={loading || !hasSearchInput}
          onClick={handleSearch}
        >
          Search Patient
        </Button>
      </Stack>

      {showRegister && (
        <>
          <Divider sx={{ my: 2 }} />
          <Alert severity="info" sx={{ mb: 1.5 }}>
            No patient found. Fill in the details below to register a new walk-in patient.
          </Alert>
          <Stack spacing={1.5}>
            <TextField
              label="Full name *"
              size="small"
              fullWidth
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                label="Phone"
                size="small"
                fullWidth
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
              />
              <TextField
                label="Email"
                size="small"
                fullWidth
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                label="Gender"
                size="small"
                fullWidth
                select
                SelectProps={{ native: true }}
                value={regGender}
                onChange={(e) => setRegGender(e.target.value)}
              >
                <option value="">— Select —</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </TextField>
              <TextField
                label="Date of birth"
                size="small"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={regDob}
                onChange={(e) => setRegDob(e.target.value)}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                label="Aadhar number"
                size="small"
                fullWidth
                inputProps={{ maxLength: 12 }}
                value={regAadhar}
                onChange={(e) => setRegAadhar(e.target.value.replace(/\D/g, ''))}
              />
              <TextField
                label="Driving licence"
                size="small"
                fullWidth
                inputProps={{ maxLength: 20 }}
                value={regLicence}
                onChange={(e) => setRegLicence(e.target.value.toUpperCase())}
              />
            </Stack>
            <TextField
              label="ABDM ID"
              size="small"
              fullWidth
              inputProps={{ maxLength: 32 }}
              value={regAbdmId}
              onChange={(e) => setRegAbdmId(e.target.value)}
            />

            {regError && <Alert severity="error">{regError}</Alert>}

            <Button
              variant="contained"
              size="small"
              disabled={regLoading}
              startIcon={regLoading ? <CircularProgress size={16} /> : null}
              onClick={handleRegister}
            >
              Register Walk-in Patient
            </Button>
          </Stack>
        </>
      )}
    </Box>
  );
}
