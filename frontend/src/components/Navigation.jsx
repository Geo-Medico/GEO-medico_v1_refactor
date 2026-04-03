import React, { useState, useEffect } from 'react';
import {
  AppBar, Toolbar, Typography, Button, Box, FormControl, InputLabel, Select, MenuItem,
  IconButton, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Divider, useMediaQuery, Tooltip,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import DescriptionIcon from '@mui/icons-material/Description';
import PaymentIcon from '@mui/icons-material/Payment';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { useTranslation } from 'react-i18next';

import ScienceIcon from '@mui/icons-material/Science';

// Convert ISO 3166-1 alpha-2 country code → flag emoji (works for all countries)
const toFlagEmoji = (code) =>
  code.length === 2
    ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)))
    : '';

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [geoFlag, setGeoFlag] = useState({ emoji: '', name: '' });

  useEffect(() => {
    // Use cached value from Landing page geo-detection if available
    const cached = localStorage.getItem('geo_country_code');
    const cachedName = localStorage.getItem('geo_country_name');
    if (cached) {
      setGeoFlag({ emoji: toFlagEmoji(cached), name: cachedName || '' });
      return;
    }
    // Otherwise fetch independently (e.g. user lands directly on /dashboard)
    const controller = new AbortController();
    fetch('https://ipapi.co/json/', { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        const code = (data?.country_code || '').toUpperCase();
        const name = data?.country_name || '';
        if (code.length === 2) {
          localStorage.setItem('geo_country_code', code);
          localStorage.setItem('geo_country_name', name);
          setGeoFlag({ emoji: toFlagEmoji(code), name });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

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
    if (user.role === 'nurse') return 'GEO-Medico Nurse';
    if (user.role === 'patient') return 'GEO-Medico Patient';
    if (user.role === 'admin') return 'GEOMEDICO Admin';
    if (user.role === 'lab') return 'GEO-Lab Portal';
    if (user.role === 'virtualcare_admin') return 'GEO-VirtualCare Admin';
    if (user.role === 'virtualhome_admin') return 'GEO-VirtualHome Admin';
    return 'GEO-Medico';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setDrawerOpen(false);
  };

  const handleLangChange = (e) => {
    const nextLang = e.target.value;
    i18n.changeLanguage(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lang', nextLang);
    }
  };

  const CLINICAL_ROLES = ['patient', 'doctor', 'staff', 'hospital', 'provider'];

  const navLinks = user
    ? [
        { to: '/dashboard', label: t('nav.dashboard'), icon: <DashboardIcon /> },
        ...(CLINICAL_ROLES.includes(user?.role)
          ? [
              { to: '/providers', label: t('nav.providers'), icon: <PeopleIcon /> },
              { to: '/appointments', label: t('nav.appointments'), icon: <EventIcon /> },
              { to: '/records', label: t('nav.records'), icon: <DescriptionIcon /> },
            ]
          : []),
        ...(CLINICAL_ROLES.includes(user?.role)
          ? [{ to: '/labs', label: 'Labs', icon: <ScienceIcon /> }]
          : []),
        ...(user?.role === 'patient'
          ? [
              { to: '/profile', label: t('nav.profile'), icon: <AccountCircleIcon /> },
              { to: '/consents', label: t('nav.consents'), icon: <VerifiedUserIcon /> },
            ]
          : []),
        ...(CLINICAL_ROLES.includes(user?.role)
          ? [{ to: '/billing', label: t('nav.billing'), icon: <PaymentIcon /> }]
          : []),
        ...(user?.role === 'admin' ? [
          { to: '/geo-admin', label: 'GEO Admin', icon: <AdminPanelSettingsIcon /> },
          { to: '/admin/users', label: t('nav.admin'), icon: <AdminPanelSettingsIcon /> },
        ] : []),
        ...(user?.role === 'hospital' ? [{ to: '/hospital/admin', label: t('nav.hospitalAdmin'), icon: <LocalHospitalIcon /> }] : []),
        ...(user?.role === 'nurse' ? [{ to: '/nurse/dashboard', label: 'Nurse Dashboard', icon: <LocalHospitalIcon /> }] : []),
        ...(user?.role === 'lab' ? [{ to: '/lab/portal', label: 'Lab Portal', icon: <ScienceIcon /> }] : []),
        ...(['virtualcare_admin', 'virtualhome_admin'].includes(user?.role) ? [{ to: '/virtual-care/admin', label: 'Virtual Admin', icon: <AdminPanelSettingsIcon /> }] : []),
      ]
    : [
        { to: '/login', label: t('nav.login'), icon: <DashboardIcon /> },
        { to: '/register', label: t('nav.register'), icon: <PeopleIcon /> },
      ];

  const mobileDrawer = (
    <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
      <Box sx={{ width: 260, pt: 1 }} role="presentation">
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'primary.main', color: 'white' }}>
          <LocalHospitalIcon />
          <Typography variant="subtitle1" fontWeight={700}>{brandForRole()}</Typography>
        </Box>
        <Divider />
        <Box sx={{ px: 2, py: 1.5 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>{t('nav.language')}</InputLabel>
            <Select value={i18n.language} label={t('nav.language')} onChange={handleLangChange}>
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="hi">हिन्दी</MenuItem>
              <MenuItem value="or">ଓଡିଆ</MenuItem>
            </Select>
          </FormControl>
        </Box>
        <Divider />
        <List dense>
          {(!user || user.subscriptionTier === 'gold') && (
            <ListItemButton component={Link} to="/" onClick={() => setDrawerOpen(false)}>
              <ListItemText primary={t('nav.home')} />
            </ListItemButton>
          )}
          {!user && (
            <ListItemButton component={Link} to="/department/access" onClick={() => setDrawerOpen(false)}>
              <ListItemText primary={t('nav.departmentAccess')} />
            </ListItemButton>
          )}
          {navLinks.map((link) => (
            <ListItemButton key={link.to} component={Link} to={link.to} onClick={() => setDrawerOpen(false)}
              selected={location.pathname === link.to}>
              <ListItemIcon sx={{ minWidth: 36 }}>{link.icon}</ListItemIcon>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
          {user && (
            <ListItemButton onClick={handleLogout}>
              <ListItemIcon sx={{ minWidth: 36 }}><LogoutIcon /></ListItemIcon>
              <ListItemText primary={t('nav.logout')} />
            </ListItemButton>
          )}
        </List>
      </Box>
    </Drawer>
  );

  return (
    <AppBar position="fixed">
      <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }}>
        {isMobile && (
          <IconButton color="inherit" edge="start" onClick={() => setDrawerOpen(true)} sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>
        )}
        <LocalHospitalIcon sx={{ mr: 1 }} />
        <Typography
          variant="h6"
          component={Link}
          to="/"
          sx={{ flexGrow: 1, color: 'inherit', textDecoration: 'none', fontSize: { xs: '0.95rem', sm: '1.25rem' } }}
        >
          {brandForRole()}
        </Typography>
        {geoFlag.emoji && (
          <Tooltip title={geoFlag.name} arrow>
            <Typography
              component="span"
              sx={{ fontSize: '1.4rem', lineHeight: 1, mx: 1, cursor: 'default', userSelect: 'none' }}
              aria-label={geoFlag.name}
            >
              {geoFlag.emoji}
            </Typography>
          </Tooltip>
        )}

        {/* Desktop nav */}
        {!isMobile && (
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexWrap: 'nowrap' }}>
            <FormControl size="small" sx={{ minWidth: 110, mr: 1 }}>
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
            {(!user || user.subscriptionTier === 'gold') && (
              <Button color="inherit" component={Link} to="/" size="small">{t('nav.home')}</Button>
            )}
            {!user && <Button color="inherit" component={Link} to="/department/access" size="small">{t('nav.departmentAccess')}</Button>}
            {user ? (
              <>
                {navLinks.map((link) => (
                  <Button key={link.to} color="inherit" component={Link} to={link.to} size="small">{link.label}</Button>
                ))}
                <Button color="inherit" onClick={handleLogout} startIcon={<LogoutIcon />} size="small">
                  {t('nav.logout')}
                </Button>
              </>
            ) : (
              <>
                <Button color="inherit" component={Link} to="/login" size="small">{t('nav.login')}</Button>
                <Button color="inherit" component={Link} to="/register" size="small">{t('nav.register')}</Button>
              </>
            )}
          </Box>
        )}

        {/* Mobile: show language selector inline */}
        {isMobile && (
          <FormControl size="small" sx={{ minWidth: 90 }}>
            <Select
              value={i18n.language}
              onChange={handleLangChange}
              sx={{ color: 'white', '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' }, '.MuiSvgIcon-root': { color: 'white' } }}
            >
              <MenuItem value="en">EN</MenuItem>
              <MenuItem value="hi">हि</MenuItem>
              <MenuItem value="or">OR</MenuItem>
            </Select>
          </FormControl>
        )}
      </Toolbar>
      {mobileDrawer}
    </AppBar>
  );
};

export default Navigation;
