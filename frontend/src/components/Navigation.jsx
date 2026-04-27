import React, { useState, useEffect, useRef } from 'react';
import {
  AppBar, Toolbar, Typography, Button, Box, FormControl, InputLabel, Select, MenuItem,
  IconButton, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Divider, useMediaQuery, Tooltip,
  Paper, Popper, Grow, ClickAwayListener, MenuList,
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
import PersonIcon from '@mui/icons-material/Person';
import ApartmentIcon from '@mui/icons-material/Apartment';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import HomeIcon from '@mui/icons-material/Home';
import VideocamIcon from '@mui/icons-material/Videocam';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { useTranslation } from 'react-i18next';

import AirportShuttleIcon from '@mui/icons-material/AirportShuttle';
import ScienceIcon from '@mui/icons-material/Science';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import RegistrationCard from './RegistrationCard';

// Convert ISO 3166-1 alpha-2 country code → flag emoji (works for all countries)
const toFlagEmoji = (code) =>
  code.length === 2
    ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)))
    : '';

const ALL_LANGUAGES = [
  { code: 'en', label: 'English',     abbr: 'EN' },
  { code: 'hi', label: 'हिन्दी',       abbr: 'हि' },
  { code: 'or', label: 'ଓଡ଼ିଆ',       abbr: 'ଓ'  },
  { code: 'ta', label: 'தமிழ்',       abbr: 'த'  },
  { code: 'te', label: 'తెలుగు',       abbr: 'తె' },
  { code: 'bn', label: 'বাংলা',        abbr: 'বা' },
  { code: 'mr', label: 'मराठी',       abbr: 'म'  },
  { code: 'gu', label: 'ગુજરાતી',     abbr: 'ગુ' },
  { code: 'kn', label: 'ಕನ್ನಡ',        abbr: 'ಕ'  },
  { code: 'ml', label: 'മലയാളം',      abbr: 'മ'  },
  { code: 'pa', label: 'ਪੰਜਾਬੀ',      abbr: 'ਪੰ' },
  { code: 'ur', label: 'اردو',         abbr: 'ار' },
];
const BASE_LANG_CODES = ['en', 'hi', 'or'];

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [geoFlag, setGeoFlag] = useState({ emoji: '', name: '' });
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const loginAnchorRef = useRef(null);
  const [drawerLoginOpen, setDrawerLoginOpen] = useState(false);
  const [isIndia, setIsIndia] = useState(() => {
    try { return localStorage.getItem('geo_country_code') === 'IN'; } catch { return false; }
  });

  const LOGIN_SEGMENTS = [
    { label: 'Patient',      icon: <PersonIcon fontSize="small" />,          path: '/login?persona=patient',          color: '#00796B' },
    { label: 'Doctor',       icon: <MedicalServicesIcon fontSize="small" />,  path: '/login?persona=doctor',           color: '#1565C0' },
    { label: 'Hospital Admin', icon: <LocalHospitalIcon fontSize="small" />,  path: '/hospital-partner',               color: '#E64A19' },
    { label: 'Department',   icon: <ApartmentIcon fontSize="small" />,        path: '/department/access',              color: '#6A1B9A' },
    { label: 'Lab / Diagnostics', icon: <ScienceIcon fontSize="small" />,     path: '/login?persona=lab',              color: '#2E7D32' },
    { label: 'Virtual Care', icon: <VideocamIcon fontSize="small" />,         path: '/login?persona=virtualcare_admin', color: '#00838F' },
    { label: 'Home Care',    icon: <HomeIcon fontSize="small" />,             path: '/login?persona=virtualhome_admin', color: '#6D4C41' },
    { label: 'Transportation', icon: <AirportShuttleIcon fontSize="small" />,  path: '/ambulance/login',                color: '#C62828', external: true },
  ];

  useEffect(() => {
    // Use cached value from Landing page geo-detection if available
    const cached = localStorage.getItem('geo_country_code');
    const cachedName = localStorage.getItem('geo_country_name');
    if (cached) {
      setGeoFlag({ emoji: toFlagEmoji(cached), name: cachedName || '' });
      setIsIndia(cached === 'IN');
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
          setIsIndia(code === 'IN');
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
    if (['admin','superadmin'].includes(user.role)) return user.role === 'superadmin' ? 'GEOMEDICO Super Admin' : 'GEOMEDICO Admin';
    if (user.role === 'lab') return 'GEO-Lab Portal';
    if (user.role === 'lab_admin') return 'GEO-Lab Admin';
    if (user.role === 'driver') return 'GEO-Transport Driver';
    if (user.role === 'virtualcare_admin') return 'GEO-VirtualCare Admin';
    if (user.role === 'virtualhome_admin') return 'GEO-VirtualHome Admin';
    return 'GEO-Medico';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setDrawerOpen(false);
  };

  const isDeptUser = location.pathname.startsWith('/department/') && !!localStorage.getItem('deptToken');
  const deptSlug = localStorage.getItem('deptDepartmentSlug') || location.pathname.split('/')[2] || '';

  const handleDeptLogout = () => {
    ['deptToken', 'deptDepartmentId', 'deptDepartmentName', 'deptHospitalName', 'deptDepartmentSlug', 'deptUserRole', 'deptUserId'].forEach((k) => localStorage.removeItem(k));
    navigate('/department/access');
    setDrawerOpen(false);
  };

  const deptNavLinks = deptSlug
    ? [
        { to: `/department/${deptSlug}/dashboard`, label: 'Dashboard', icon: <DashboardIcon /> },
        { to: `/department/${deptSlug}/appointments`, label: 'Appointments', icon: <EventIcon /> },
      ]
    : [];

  const handleLangChange = (e) => {
    const nextLang = e.target.value;
    i18n.changeLanguage(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lang', nextLang);
    }
  };

  // Only show languages that have translation blocks in i18n.js (en, hi, or, ml)
  const TRANSLATED_CODES = ['en', 'hi', 'or', 'ml', 'mr', 'te', 'ta', 'kn', 'bn'];
  const availableLangs = ALL_LANGUAGES.filter((l) => TRANSLATED_CODES.includes(l.code));

  const CLINICAL_ROLES = ['patient', 'doctor', 'staff', 'hospital', 'provider'];
  const hospitalSlug = user?.role === 'hospital' ? (localStorage.getItem('hospitalSlug') || null) : null;
  const hBase = hospitalSlug ? `/hospital/${hospitalSlug}` : null;
  const hospitalDashboardPath = hBase ? `${hBase}/dashboard` : '/hospital/dashboard';
  const isOnHospitalDashboard = location.pathname.startsWith('/hospital/') && location.pathname.includes('/dashboard');

  const navLinks = user
    ? [
        ...(user?.role !== 'admin' && user?.role !== 'superadmin' && user?.role !== 'lab' && user?.role !== 'lab_admin' ? [{ to: user?.role === 'hospital' ? hospitalDashboardPath : '/dashboard', label: t('nav.dashboard'), icon: <DashboardIcon /> }] : []),
        ...(CLINICAL_ROLES.includes(user?.role)
          ? [
              { to: hBase ? `${hBase}/providers` : (user?.role === 'doctor' ? `/doctor/${user?.id}/providers` : '/providers'), label: t('nav.providers'), icon: <PeopleIcon /> },
              { to: hBase ? `${hBase}/appointments` : (user?.role === 'doctor' ? `/doctor/${user?.id}/appointments` : '/appointments'), label: t('nav.appointments'), icon: <EventIcon /> },
              { to: hBase ? `${hBase}/records` : (user?.role === 'doctor' ? `/doctor/${user?.id}/records` : '/records'), label: t('nav.records'), icon: <DescriptionIcon /> },
            ]
          : []),
        ...(user?.role === 'patient'
          ? [{ to: '/labs', label: 'Lab Tests', icon: <ScienceIcon /> }]
          : CLINICAL_ROLES.includes(user?.role)
            ? [{ to: hBase ? `${hBase}/labs` : '/labs', label: 'Labs', icon: <ScienceIcon /> }]
            : []),
        ...(user?.role === 'patient'
          ? [
              { to: '/profile', label: t('nav.profile'), icon: <AccountCircleIcon /> },
              { to: '/consents', label: t('nav.consents'), icon: <VerifiedUserIcon /> },
            ]
          : []),
        ...((user?.role === 'doctor' || user?.role === 'provider')
          ? [{ to: '/profile', label: 'My Profile', icon: <AccountCircleIcon /> }]
          : []),
        ...(CLINICAL_ROLES.includes(user?.role)
          ? [{ to: hBase ? `${hBase}/billing` : '/billing', label: t('nav.billing'), icon: <PaymentIcon /> }]
          : []),
        ...(['admin','superadmin'].includes(user?.role) ? [
          { to: '/admin/dashboard', label: t('nav.dashboard'), icon: <DashboardIcon /> },
          { to: '/geo-admin', label: 'GEO Admin', icon: <AdminPanelSettingsIcon /> },
          { to: '/admin/users', label: t('nav.admin'), icon: <AdminPanelSettingsIcon /> },
        ] : []),
        ...(user?.role === 'nurse' ? [{ to: '/nurse/dashboard', label: 'Nurse Dashboard', icon: <LocalHospitalIcon /> }] : []),
        ...(user?.role === 'lab' ? [{ to: `/lab/${user?.id}/portal`, label: 'Lab Portal', icon: <ScienceIcon /> }] : []),
        ...(user?.role === 'lab_admin' ? [{ to: '/lab-admin', label: 'Lab Admin', icon: <ScienceIcon /> }] : []),
        ...(['virtualcare_admin', 'virtualhome_admin'].includes(user?.role) ? [{ to: '/virtual-care/admin', label: 'Virtual Admin', icon: <AdminPanelSettingsIcon /> }] : []),
      ]
    : [
        { to: '/register', label: t('nav.register'), icon: <PeopleIcon /> },
      ];

  const isOnCarePlans = location.pathname.startsWith('/care-plans');
  const isOnPatientCarePlan = /^\/patient\/\d+\/careplan/.test(location.pathname);
  // Extract patientId from the URL when in patient careplan context
  const patientCarePlanMatch = location.pathname.match(/^\/patient\/(\d+)\/careplan/);
  const navPatientId = patientCarePlanMatch ? patientCarePlanMatch[1] : null;
  const visibleNavLinks = (isOnPatientCarePlan
    ? navLinks.filter((l) => l.to && (l.to === '/dashboard' || l.to.includes('appointments') || l.to.includes('billing')))
    : isOnCarePlans
      ? navLinks.filter((l) => l.to === '/dashboard' || (l.to && l.to.includes('appointments')))
      : navLinks
  ).map((l) =>
    isOnPatientCarePlan && navPatientId && l.to && l.to.includes('appointments')
      ? { ...l, to: `/patient/${navPatientId}/careplan/appointments` }
      : l
  );

  const mobileDrawer = (
    <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
      <Box sx={{ width: 260, pt: 1 }} role="presentation">
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'primary.main', color: 'white' }}>
          <img src="/logo.png" alt="GeoMedico" style={{ height: 36, width: 'auto', borderRadius: 6, background: '#fff', padding: '2px 5px' }} />
          <Typography variant="subtitle1" fontWeight={700}>{brandForRole()}</Typography>
        </Box>
        <Divider />
        <Box sx={{ px: 2, py: 1.5 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>{t('nav.language')}</InputLabel>
            <Select value={i18n.language} label={t('nav.language')} onChange={handleLangChange}>
              {availableLangs.map((l) => <MenuItem key={l.code} value={l.code}>{l.label}</MenuItem>)}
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
          {visibleNavLinks.map((link) => (
            <ListItemButton key={link.to} component={Link} to={link.to} onClick={() => setDrawerOpen(false)}
              selected={location.pathname === link.to}>
              <ListItemIcon sx={{ minWidth: 36 }}>{link.icon}</ListItemIcon>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
          {!user && (
            <>
              <ListItemButton onClick={() => setDrawerLoginOpen((v) => !v)}>
                <ListItemIcon sx={{ minWidth: 36 }}><PersonIcon /></ListItemIcon>
                <ListItemText primary="Login" />
                <ArrowDropDownIcon sx={{ color: 'text.secondary', transform: drawerLoginOpen ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </ListItemButton>
              {drawerLoginOpen && (
                <Box sx={{ pl: 4, bgcolor: '#F7F9FC' }}>
                  {LOGIN_SEGMENTS.map((seg) => (
                    <ListItemButton
                      key={seg.label}
                      onClick={() => { setDrawerOpen(false); setDrawerLoginOpen(false); if (seg.external) { window.location.href = seg.path; } else { navigate(seg.path); } }}
                      sx={{ py: 0.75 }}
                    >
                      <ListItemIcon sx={{ minWidth: 32, color: seg.color }}>{seg.icon}</ListItemIcon>
                      <ListItemText primary={seg.label} primaryTypographyProps={{ variant: 'body2', color: seg.color, fontWeight: 600 }} />
                    </ListItemButton>
                  ))}
                </Box>
              )}
            </>
          )}
          {isDeptUser && deptNavLinks.map((link) => (
            <ListItemButton key={link.to} component={Link} to={link.to} onClick={() => setDrawerOpen(false)}
              selected={location.pathname === link.to}>
              <ListItemIcon sx={{ minWidth: 36 }}>{link.icon}</ListItemIcon>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
          {user?.role === 'patient' && (
            <ListItemButton
              onClick={() => { setDrawerOpen(false); setCardOpen(true); }}
              sx={{ color: '#1976d2' }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: '#1976d2' }}><CreditCardIcon /></ListItemIcon>
              <ListItemText primary="Registration Card" primaryTypographyProps={{ fontWeight: 600 }} />
            </ListItemButton>
          )}
          {user && (
            <ListItemButton onClick={handleLogout}>
              <ListItemIcon sx={{ minWidth: 36 }}><LogoutIcon /></ListItemIcon>
              <ListItemText primary={t('nav.logout')} />
            </ListItemButton>
          )}
          {!user && isDeptUser && (
            <ListItemButton onClick={handleDeptLogout}>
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
        <Box
          component={Link}
          to="/"
          sx={{ display: 'flex', alignItems: 'center', mr: 1.5, flexShrink: 0, textDecoration: 'none' }}
        >
          <img src="/logo.png" alt="GeoMedico" style={{ height: 40, width: 'auto', display: 'block', borderRadius: 6, background: '#fff', padding: '2px 6px' }} />
        </Box>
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
                {availableLangs.map((l) => <MenuItem key={l.code} value={l.code}>{l.label}</MenuItem>)}
              </Select>
            </FormControl>
            {(!user || user.subscriptionTier === 'gold') && (
              <Button color="inherit" component={Link} to="/" size="small">{t('nav.home')}</Button>
            )}
            {user ? (
              <>
                {visibleNavLinks.map((link) => (
                  <Button key={link.to} color="inherit" component={Link} to={link.to} size="small">{link.label}</Button>
                ))}
                {user.role === 'patient' && (
                  <Button
                    color="inherit"
                    size="small"
                    startIcon={<CreditCardIcon />}
                    onClick={() => setCardOpen(true)}
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    My Card
                  </Button>
                )}
                <Button color="inherit" onClick={handleLogout} startIcon={<LogoutIcon />} size="small">
                  {t('nav.logout')}
                </Button>
              </>
            ) : isDeptUser ? (
              <>
                {deptNavLinks.map((link) => (
                  <Button key={link.to} color="inherit" component={Link} to={link.to} size="small">{link.label}</Button>
                ))}
                <Button color="inherit" onClick={handleDeptLogout} startIcon={<LogoutIcon />} size="small">
                  {t('nav.logout')}
                </Button>
              </>
            ) : (
              <>
                {/* Login dropdown */}
                <Button
                  ref={loginAnchorRef}
                  color="inherit"
                  size="small"
                  endIcon={<ArrowDropDownIcon />}
                  onClick={() => setLoginMenuOpen((v) => !v)}
                  aria-controls={loginMenuOpen ? 'login-menu' : undefined}
                  aria-haspopup="true"
                >
                  {t('nav.login')}
                </Button>
                <Popper
                  open={loginMenuOpen}
                  anchorEl={loginAnchorRef.current}
                  role={undefined}
                  placement="bottom-end"
                  transition
                  disablePortal
                  style={{ zIndex: 1300 }}
                >
                  {({ TransitionProps }) => (
                    <Grow {...TransitionProps} style={{ transformOrigin: 'right top' }}>
                      <Paper elevation={4} sx={{ borderRadius: 2, overflow: 'hidden', minWidth: 220, mt: 0.5 }}>
                        <ClickAwayListener onClickAway={() => setLoginMenuOpen(false)}>
                          <MenuList id="login-menu" dense disablePadding>
                            <Box sx={{ px: 2, py: 1, bgcolor: 'primary.main' }}>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                                Sign in as
                              </Typography>
                            </Box>
                            {LOGIN_SEGMENTS.map((seg) => (
                              <MenuItem
                                key={seg.label}
                                onClick={() => { setLoginMenuOpen(false); if (seg.external) { window.location.href = seg.path; } else { navigate(seg.path); } }}
                                sx={{ gap: 1.5, py: 1.2, '&:hover': { bgcolor: seg.color + '12' } }}
                              >
                                <Box sx={{ color: seg.color, display: 'flex', alignItems: 'center' }}>{seg.icon}</Box>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: seg.color }}>{seg.label}</Typography>
                              </MenuItem>
                            ))}
                          </MenuList>
                        </ClickAwayListener>
                      </Paper>
                    </Grow>
                  )}
                </Popper>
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
              {availableLangs.map((l) => <MenuItem key={l.code} value={l.code}>{l.abbr}</MenuItem>)}
            </Select>
          </FormControl>
        )}
      </Toolbar>
      {mobileDrawer}
      {/* Registration Card dialog — only rendered when a patient opens it */}
      {user?.role === 'patient' && (
        <RegistrationCard open={cardOpen} onClose={() => setCardOpen(false)} />
      )}
    </AppBar>
  );
};

export default Navigation;
