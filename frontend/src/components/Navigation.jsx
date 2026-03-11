import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LogoutIcon from '@mui/icons-material/Logout';
import { useTranslation } from 'react-i18next';

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();

  const brandForRole = () => {
    // Only show department brand when actually on a /department/ route
    if (typeof window !== 'undefined' && location.pathname.startsWith('/department/')) {
      const deptToken = localStorage.getItem('deptToken');
      const deptName = localStorage.getItem('deptDepartmentName');
      const hospName = localStorage.getItem('deptHospitalName');
      if (deptToken && deptName && hospName) {
        return `GEO-${hospName}-${deptName}`;
      }
    }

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

  const handleLangChange = (e) => {
    const nextLang = e.target.value;
    i18n.changeLanguage(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lang', nextLang);
    }
  };

  return (
    <AppBar position="fixed">
      <Toolbar>
        <LocalHospitalIcon sx={{ mr: 2 }} />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          {brandForRole()}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel sx={{ color: 'white' }}>{t('nav.language')}</InputLabel>
            <Select
              value={i18n.language}
              label={t('nav.language')}
              onChange={handleLangChange}
              sx={{ color: 'white', borderColor: 'white', '.MuiOutlinedInput-notchedOutline': { borderColor: 'white' } }}
            >
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="hi">हिन्दी</MenuItem>
              <MenuItem value="or">ଓଡିଆ</MenuItem>
            </Select>
          </FormControl>
          <Button color="inherit" component={Link} to="/">
            {t('nav.home')}
          </Button>
          <Button color="inherit" component={Link} to="/department/access">
            {t('nav.departmentAccess')}
          </Button>
          {user ? (
            <>
              <Button color="inherit" component={Link} to="/dashboard">
                {t('nav.dashboard')}
              </Button>
              <Button color="inherit" component={Link} to="/providers">
                {t('nav.providers')}
              </Button>
              <Button color="inherit" component={Link} to="/appointments">
                {t('nav.appointments')}
              </Button>
              <Button color="inherit" component={Link} to="/records">
                {t('nav.records')}
              </Button>
              {user?.role === 'patient' && (
                <Button color="inherit" component={Link} to="/consents">
                  {t('nav.consents')}
                </Button>
              )}
              <Button color="inherit" component={Link} to="/billing">
                {t('nav.billing')}
              </Button>
              {user?.role === 'admin' && (
                <Button color="inherit" component={Link} to="/admin/users">
                  {t('nav.admin')}
                </Button>
              )}
              {user?.role === 'hospital' && (
                <Button color="inherit" component={Link} to="/hospital/admin">
                  {t('nav.hospitalAdmin')}
                </Button>
              )}
              <Button color="inherit" onClick={handleLogout} startIcon={<LogoutIcon />}>
                {t('nav.logout')}
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" component={Link} to="/login">
                {t('nav.login')}
              </Button>
              <Button color="inherit" component={Link} to="/register">
                {t('nav.register')}
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navigation;
