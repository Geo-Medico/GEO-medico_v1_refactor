import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box, Paper, Typography, TextField, Button, CircularProgress, Stack, Alert,
} from '@mui/material';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function QrLogin() {
  const [searchParams] = useSearchParams();
  const { verifyOtp } = useAuth();
  const qrToken = searchParams.get('t');

  const [step, setStep] = useState('requesting'); // requesting | otp | done | error
  const [mfaToken, setMfaToken] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: on mount, call card-login with the token from the QR code URL
  useEffect(() => {
    if (!qrToken) {
      setStep('error');
      setErrorMsg('Invalid QR code — no token found in URL.');
      return;
    }
    axios.post('/api/auth/card-login', { cardToken: qrToken })
      .then((r) => {
        const data = r.data;
        if (data.requiresOtp) {
          // User has email — OTP was sent, show OTP entry
          setMfaToken(data.mfaToken);
          setMaskedEmail(data.hint || '');
          setStep('otp');
        } else {
          // Passwordless direct login (user has no email)
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
          window.location.replace(getRoleHome(data.user.role));
        }
      })
      .catch((e) => {
        setStep('error');
        setErrorMsg(e.response?.data?.error || 'QR login failed. The code may have expired.');
      });
  }, [qrToken]);

  // Role-based home page after login
  const getRoleHome = (role) => {
    if (role === 'patient') return '/profile';
    if (role === 'doctor' || role === 'provider') return '/profile';
    if (role === 'hospital') return '/dashboard';
    if (role === 'admin' || role === 'superadmin') return '/admin/dashboard';
    return '/dashboard';
  };

  // Step 2: verify OTP using AuthContext.verifyOtp so setUser() is called properly
  const handleVerify = async () => {
    if (otp.length !== 6) return;
    setLoading(true);
    setErrorMsg('');
    const result = await verifyOtp(mfaToken, otp);
    if (result.success) {
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      window.location.replace(getRoleHome(stored.role));
    } else {
      setErrorMsg(result.error || 'Invalid OTP. Please try again.');
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #f0eeff 0%, #e8f5e9 100%)',
    }}>
      <Paper elevation={4} sx={{ p: 4, maxWidth: 400, width: '100%', borderRadius: 3 }}>
        <Stack spacing={2.5} alignItems="center">
          <Box sx={{ width: 64, height: 64, bgcolor: '#f0eeff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <QrCodeScannerIcon sx={{ fontSize: 36, color: '#6c63ff' }} />
          </Box>

          <Box textAlign="center">
            <Typography variant="h5" fontWeight={800} color="#1a1a2e">GeoMedico</Typography>
            <Typography variant="body2" color="text.secondary">QR Code Login</Typography>
          </Box>

          {step === 'requesting' && (
            <Stack alignItems="center" spacing={1}>
              <CircularProgress size={28} sx={{ color: '#6c63ff' }} />
              <Typography variant="body2" color="text.secondary">Sending verification code…</Typography>
            </Stack>
          )}

          {step === 'otp' && (
            <Stack spacing={2} width="100%">
              <Alert severity="info" sx={{ fontSize: '0.8rem' }}>
                A 6-digit OTP has been sent to <strong>{maskedEmail}</strong>. Enter it below to log in.
              </Alert>
              <TextField
                label="6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputProps={{ maxLength: 6, style: { textAlign: 'center', fontSize: '1.4rem', letterSpacing: '0.4em' } }}
                fullWidth
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
              />
              {errorMsg && <Alert severity="error" sx={{ fontSize: '0.8rem' }}>{errorMsg}</Alert>}
              <Button
                variant="contained" fullWidth size="large"
                onClick={handleVerify}
                disabled={otp.length !== 6 || loading}
                sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a51d4' } }}
              >
                {loading ? <CircularProgress size={22} sx={{ color: 'white' }} /> : 'Verify & Login'}
              </Button>
            </Stack>
          )}

          {step === 'error' && (
            <Stack spacing={2} width="100%">
              <Alert severity="error">{errorMsg}</Alert>
              <Button variant="outlined" fullWidth onClick={() => navigate('/')} sx={{ textTransform: 'none', borderRadius: 2 }}>
                Go to Login
              </Button>
            </Stack>
          )}

          <Typography variant="caption" color="text.disabled" textAlign="center">
            This is a passwordless login via your GeoMedico registration card QR code.
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
