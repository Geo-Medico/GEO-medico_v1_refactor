import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, CircularProgress, Typography, Alert, Button, Paper,
  TextField, Stack, InputAdornment,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';

const ROLE_ROUTES = {
  patient: (u) => `/patient/${u.id}/dashboard`,
  doctor: () => '/appointments',
  nurse: () => '/nurse-dashboard',
  hospital: () => '/hospital-admin',
  staff: () => '/dept-appointments',
  admin: () => '/admin/users',
  virtualcare_admin: () => '/virtual-care/admin',
  virtualhome_admin: () => '/virtual-care/admin',
};

const ScanLogin = () => {
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const navigate = useNavigate();

  // Step: 'loading' | 'otp' | 'verifying' | 'error'
  const [step, setStep]         = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [mfaToken, setMfaToken] = useState('');
  const [hint, setHint]         = useState('');
  const [otp, setOtp]           = useState('');
  const [otpError, setOtpError] = useState('');
  const [resending, setResending] = useState(false);
  const attempted = useRef(false);

  const doLogin = (userData, sessionToken) => {
    localStorage.setItem('token', sessionToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    const route = ROLE_ROUTES[userData.role];
    navigate(route ? route(userData) : '/', { replace: true });
  };

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    const token = searchParams.get('token');
    if (!token) {
      setErrorMsg('Invalid QR code — no token found. Please ask an admin to regenerate your registration card.');
      setStep('error');
      return;
    }

    api
      .post('/auth/card-login', { cardToken: token }, { baseURL: authBase })
      .then((res) => {
        if (res.data.requiresOtp) {
          // Has email → show OTP entry screen
          setMfaToken(res.data.mfaToken);
          setHint(res.data.hint);
          setStep('otp');
        } else {
          // No email → passwordless direct login
          doLogin(res.data.user, res.data.token);
        }
      })
      .catch((err) => {
        setErrorMsg(
          err.response?.data?.error ||
            'Could not verify your QR code. Please ask an admin to regenerate your registration card.'
        );
        setStep('error');
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVerifyOtp = () => {
    if (otp.length !== 6) { setOtpError('Enter the 6-digit code'); return; }
    setOtpError('');
    setStep('verifying');
    api
      .post('/auth/verify-otp', { mfaToken, otp }, { baseURL: authBase })
      .then((res) => doLogin(res.data.user, res.data.token))
      .catch((err) => {
        setOtpError(err.response?.data?.error || 'Invalid code. Please try again.');
        setStep('otp');
      });
  };

  // ── Loading spinner ──────────────────────────────────────────────────────
  if (step === 'loading' || step === 'verifying') {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', gap: 2 }}>
        <CircularProgress size={56} />
        <Typography variant="h6" color="text.secondary">
          {step === 'verifying' ? 'Verifying code…' : 'Logging you in…'}
        </Typography>
        <Typography variant="body2" color="text.disabled">Verifying your registration card</Typography>
      </Box>
    );
  }

  // ── Error screen ─────────────────────────────────────────────────────────
  if (step === 'error') {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', gap: 2, p: 3 }}>
        <Paper elevation={0} sx={{ p: 4, maxWidth: 440, width: '100%', textAlign: 'center', borderRadius: 3 }}>
          <QrCode2Icon sx={{ fontSize: 56, color: 'error.main', mb: 1 }} />
          <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>{errorMsg}</Alert>
          <Button variant="contained" onClick={() => navigate('/login')}>Go to Login</Button>
        </Paper>
      </Box>
    );
  }

  // ── OTP entry screen ─────────────────────────────────────────────────────
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', gap: 2, p: 3 }}>
      <Paper elevation={0} sx={{ p: 4, maxWidth: 420, width: '100%', borderRadius: 3, border: '1px solid #e8ecf0' }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <MarkEmailReadOutlinedIcon sx={{ fontSize: 52, color: '#6c63ff', mb: 1 }} />
          <Typography variant="h6" fontWeight={700}>Check your email</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            We sent a 6-digit verification code to
          </Typography>
          <Typography variant="body2" fontWeight={700} sx={{ color: '#6c63ff', mt: 0.25 }}>
            {hint}
          </Typography>
        </Box>

        <Stack spacing={2}>
          <TextField
            label="6-digit code"
            fullWidth
            value={otp}
            onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setOtpError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
            error={!!otpError}
            helperText={otpError}
            inputProps={{ maxLength: 6, inputMode: 'numeric', style: { fontSize: 24, letterSpacing: 12, textAlign: 'center' } }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><QrCode2Icon sx={{ color: '#6c63ff' }} /></InputAdornment>,
            }}
          />
          <Button
            variant="contained"
            fullWidth
            disabled={otp.length !== 6}
            onClick={handleVerifyOtp}
            sx={{ borderRadius: 2, textTransform: 'none', bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a51d4' }, py: 1.2 }}
          >
            Verify &amp; Login
          </Button>
          <Button
            variant="text"
            fullWidth
            disabled={resending}
            onClick={() => navigate('/login')}
            sx={{ textTransform: 'none', fontSize: 13, color: 'text.secondary' }}
          >
            Use email login instead
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

export default ScanLogin;

