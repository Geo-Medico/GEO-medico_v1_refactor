import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, CircularProgress, Typography, Alert, Button, Paper } from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const authBase = import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_USER_API_URL || '/api';

/**
 * ScanLogin — invoked when a patient scans their registration card QR code.
 * URL: /scan-login?token=<cardToken>
 * Calls POST /auth/card-login, receives a session JWT, logs the user in, and
 * redirects to their dashboard — no password or MFA required.
 */
const ScanLogin = () => {
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    const token = searchParams.get('token');
    if (!token) {
      setErrorMsg('Invalid QR code — no token found. Please download a fresh registration card.');
      return;
    }

    api
      .post('/auth/card-login', { cardToken: token }, { baseURL: authBase })
      .then((res) => {
        const { token: jwt, user } = res.data;
        localStorage.setItem('token', jwt);
        localStorage.setItem('user', JSON.stringify(user));
        setUser(user); // update AuthContext
        // Route to the appropriate dashboard based on role
        const roleRoutes = {
          patient: `/patient/${user.id}/dashboard`,
          doctor: '/appointments',
          nurse: '/nurse-dashboard',
          hospital: '/hospital-admin',
          staff: '/dept-appointments',
          admin: '/admin/users',
          virtualcare_admin: '/virtual-care/admin',
          virtualhome_admin: '/virtual-care/admin',
        };
        navigate(roleRoutes[user.role] || '/', { replace: true });
      })
      .catch((err) => {
        setErrorMsg(
          err.response?.data?.error ||
            'Could not log in with this QR code. Please use email login or download a new registration card.'
        );
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (errorMsg) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '70vh',
          gap: 2,
          p: 3,
        }}
      >
        <Paper elevation={0} sx={{ p: 4, maxWidth: 440, width: '100%', textAlign: 'center', borderRadius: 3 }}>
          <QrCode2Icon sx={{ fontSize: 56, color: 'error.main', mb: 1 }} />
          <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>
            {errorMsg}
          </Alert>
          <Button variant="contained" onClick={() => navigate('/login')}>
            Go to Login
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        gap: 2,
      }}
    >
      <CircularProgress size={56} />
      <Typography variant="h6" color="text.secondary">
        Logging you in…
      </Typography>
      <Typography variant="body2" color="text.disabled">
        Verifying your registration card
      </Typography>
    </Box>
  );
};

export default ScanLogin;
