import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LogoutIcon from '@mui/icons-material/Logout';

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const brandForRole = () => {
    if (!user?.role) return 'GEO-Medico';
    if (user.role === 'hospital') {
      const hospitalName = user.firstName || user.first_name || user.name || user.email || 'Hospital';
      return `GEO-${hospitalName}`;
    }
    if (user.role === 'doctor' || user.role === 'provider') return 'GEO-Medico Provider';
    if (user.role === 'patient') return 'GEO-Medico Patient';
    if (user.role === 'admin') return 'GEO-Medico Admin';
    return 'GEO-Medico';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AppBar position="fixed">
      <Toolbar>
        <LocalHospitalIcon sx={{ mr: 2 }} />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          {brandForRole()}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button color="inherit" component={Link} to="/">
            Home
          </Button>
          <Button color="inherit" component={Link} to="/department/access">
            Department Access
          </Button>
          {user ? (
            <>
              <Button color="inherit" component={Link} to="/dashboard">
                Dashboard
              </Button>
              <Button color="inherit" component={Link} to="/providers">
                Providers
              </Button>
              <Button color="inherit" component={Link} to="/appointments">
                Appointments
              </Button>
              <Button color="inherit" component={Link} to="/records">
                Records
              </Button>
              {user?.role === 'patient' && (
                <Button color="inherit" component={Link} to="/consents">
                  Consents
                </Button>
              )}
              <Button color="inherit" component={Link} to="/billing">
                Billing
              </Button>
              {user?.role === 'admin' && (
                <Button color="inherit" component={Link} to="/admin/users">
                  Admin
                </Button>
              )}
              {user?.role === 'hospital' && (
                <Button color="inherit" component={Link} to="/hospital/admin">
                  Hospital Admin
                </Button>
              )}
              <Button color="inherit" onClick={handleLogout} startIcon={<LogoutIcon />}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" component={Link} to="/login">
                Login
              </Button>
              <Button color="inherit" component={Link} to="/register">
                Register
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navigation;
