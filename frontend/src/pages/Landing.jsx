import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Container, Grid, Paper,
  Stack, Typography, Chip, Avatar,
} from '@mui/material';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import GroupIcon from '@mui/icons-material/Group';
import ScienceIcon from '@mui/icons-material/Science';
import InventoryIcon from '@mui/icons-material/Inventory';
import SecurityIcon from '@mui/icons-material/Security';
import VideocamIcon from '@mui/icons-material/Videocam';
import HomeIcon from '@mui/icons-material/Home';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AirportShuttleIcon from '@mui/icons-material/AirportShuttle';
import AccessibilityNewIcon from '@mui/icons-material/AccessibilityNew';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import PersonaRouterBot from '../components/PersonaRouterBot';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import api from '../utils/api';

const TEAL = '#00796B';
const TEAL_DARK = '#004D40';
const TEAL_LIGHT = '#E0F2F1';
const CORAL = '#FF6B6B';
const NAVY = '#1A2332';
const GRAY = '#6B7A8D';
const BG = '#F7F9FC';

// ── Use-case based hero images (what the platform does) ─────────────────────
const USE_CASES = [
  {
    label: 'AI-Powered Diagnostics',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Emergency & Critical Care',
    image: 'https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Telemedicine & Remote Consultation',
    image: 'https://images.unsplash.com/photo-1587691592099-24045742c181?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Surgical Excellence',
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Maternal & Child Health',
    image: 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Mental Health & Wellbeing',
    image: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Chronic Disease Management',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1400&q=80',
  },
  {
    label: 'Preventive & Community Health',
    image: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1400&q=80',
  },
];

// ── Per-region revolutionary taglines (no images here) ───────────────────────
const GEO_CONFIG = {
  IN: { name: 'India',       tagline: 'Bridging 1.4 billion lives with intelligent care' },
  US: { name: 'the USA',     tagline: 'Redefining precision medicine across America' },
  GB: { name: 'the UK',      tagline: 'Powering the next generation of NHS care' },
  AU: { name: 'Australia',   tagline: 'Connected healthcare from the outback to the city' },
  CA: { name: 'Canada',      tagline: 'Universal care, reimagined for every Canadian' },
  DE: { name: 'Germany',     tagline: 'Engineering the future of European healthcare' },
  AE: { name: 'the UAE',     tagline: "Building the Gulf's smartest health network" },
  SG: { name: 'Singapore',   tagline: "Southeast Asia's premier digital health platform" },
  JP: { name: 'Japan',       tagline: 'Blending precision and compassion for longer lives' },
  BR: { name: 'Brazil',      tagline: 'Transforming healthcare across Latin America' },
  ZA: { name: 'South Africa',tagline: 'Expanding access to quality care across Africa' },
  FR: { name: 'France',      tagline: 'L\'excellence médicale à l\'ère numérique' },
  _DEFAULT: { name: 'the World', tagline: 'A new era of healthcare intelligence, worldwide' },
};

const Landing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [heroIdx, setHeroIdx] = useState(0);
  const [botOpen, setBotOpen] = useState(false);
  const [geoConfig, setGeoConfig] = useState(GEO_CONFIG._DEFAULT);
  const [taglineVisible, setTaglineVisible] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [healthTips, setHealthTips] = useState([]);
  const [siteStats, setSiteStats] = useState({ doctors: null, hospitals: null, beds: null });
  const prevCountry = useRef(null);

  useEffect(() => {
    api.get('/providers/directory').then((r) => {
      if (r.data?.providers?.length) setDoctors(r.data.providers);
    }).catch(() => {});
    api.get('/providers/health-tips').then((r) => {
      if (r.data?.tips?.length) setHealthTips(r.data.tips);
    }).catch(() => {});
    api.get('/providers/public-stats').then((r) => {
      if (r.data) setSiteStats(r.data);
    }).catch(() => {});
  }, []);

  // Detect country from IP → reveal geo tagline
  useEffect(() => {
    const controller = new AbortController();
    const fallbackTimer = setTimeout(() => {
      if (!prevCountry.current) { setGeoConfig(GEO_CONFIG._DEFAULT); setTaglineVisible(true); }
    }, 4000);
    fetch('https://ipapi.co/json/', { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        const code = (data?.country_code || '').toUpperCase();
        const cfg = code
          ? (GEO_CONFIG[code] || { ...GEO_CONFIG._DEFAULT, name: data?.country_name || 'the World',
              tagline: `Revolutionary healthcare, built for ${data?.country_name || 'your region'}` })
          : GEO_CONFIG._DEFAULT;
        if (code) {
          localStorage.setItem('geo_country_code', code);
          localStorage.setItem('geo_country_name', data?.country_name || '');
        }
        prevCountry.current = code || '_DEFAULT';
        setGeoConfig(cfg);
        setTaglineVisible(true);
      })
      .catch(() => { setGeoConfig(GEO_CONFIG._DEFAULT); setTaglineVisible(true); })
      .finally(() => clearTimeout(fallbackTimer));
    return () => { controller.abort(); clearTimeout(fallbackTimer); };
  }, []);

  // Cycle through use-case hero images every 4s
  useEffect(() => {
    setHeroIdx(0);
    const id = setInterval(() => setHeroIdx((i) => (i + 1) % USE_CASES.length), 4000);
    return () => clearInterval(id);
  }, []);

  const fmtNum = (n) => n == null ? '…' : n >= 1000 ? `${(n/1000).toFixed(1).replace(/\.0$/,'')}k+` : `${n}+`;
  const stats = [
    { value: fmtNum(siteStats.doctors),   label: t('landing.stats.doctors'),   icon: '👨‍⚕️' },
    { value: fmtNum(siteStats.hospitals), label: t('landing.stats.hospitals'),  icon: '🏥' },
    { value: siteStats.beds == null ? '…' : siteStats.beds >= 1000 ? `${Math.round(siteStats.beds/1000)}k+` : `${siteStats.beds}+`, label: 'Hospital Beds', icon: '🛏️' },
    { value: '99.9%',                     label: t('landing.stats.uptime'),     icon: '⚡' },
    { value: '12',                        label: t('landing.stats.languages'),  icon: '🌐' },
  ];

  const trustItems = [
    t('landing.trust.security'),
    t('landing.trust.fhir'),
    t('landing.trust.multilang'),
    t('landing.trust.ai'),
    t('landing.trust.beds'),
  ];

  const audienceCards = [
    {
      id: 'patient',
      title: t('landing.audience.patient.title'),
      desc:  t('landing.audience.patient.desc'),
      icon:  <GroupIcon sx={{ fontSize: 32, color: '#3B6EA5' }} />,
      chips: t('landing.audience.patient.chips', { returnObjects: true }) || [],
      loginPath: '/login?persona=patient',
      bg: '#fff', accent: '#3B6EA5',
      cta: t('landing.audience.patient.cta'),
    },
    {
      id: 'doctor',
      title: t('landing.audience.doctor.title'),
      desc:  t('landing.audience.doctor.desc'),
      icon:  <LocalHospitalIcon sx={{ fontSize: 32, color: '#1E4D8C' }} />,
      chips: t('landing.audience.doctor.chips', { returnObjects: true }) || [],
      loginPath: '/login?persona=doctor',
      bg: '#fff', accent: '#1E4D8C',
      cta: t('landing.audience.doctor.cta'),
    },
    {
      id: 'hospital',
      title: t('landing.audience.hospital.title'),
      desc:  t('landing.audience.hospital.desc'),
      icon:  <LocalHospitalIcon sx={{ fontSize: 32, color: '#0D6E7A' }} />,
      chips: t('landing.audience.hospital.chips', { returnObjects: true }) || [],
      loginPath: '/hospital-partner',
      bg: '#fff', accent: '#0D6E7A',
      cta: t('landing.audience.hospital.cta'),
    },
    {
      id: 'partner',
      title: t('landing.audience.partner.title'),
      desc:  t('landing.audience.partner.desc'),
      icon:  <ScienceIcon sx={{ fontSize: 32, color: '#1E7A4A' }} />,
      chips: t('landing.audience.partner.chips', { returnObjects: true }) || [],
      loginPath: '/lab-partner',
      bg: '#fff', accent: '#1E7A4A',
      cta: t('landing.audience.partner.cta'),
    },
    {
      id: 'virtualcare',
      title: t('landing.audience.virtualcare.title'),
      desc:  t('landing.audience.virtualcare.desc'),
      icon:  <VideocamIcon sx={{ fontSize: 32, color: '#4A4FA8' }} />,
      chips: t('landing.audience.virtualcare.chips', { returnObjects: true }) || [],
      loginPath: '/register?role=virtualcare_admin',
      bg: '#fff', accent: '#4A4FA8',
      cta: t('landing.audience.virtualcare.cta'),
    },
    {
      id: 'medtransport',
      title: 'Medical Transportation',
      desc: 'Real-time ambulance dispatch, live driver tracking, fleet management and emergency coordination — all in one platform.',
      icon: <AirportShuttleIcon sx={{ fontSize: 32, color: '#C62828' }} />,
      chips: ['Dispatch', 'Live Tracking', 'Emergency', 'Fleet'],
      loginPath: null,
      href: '/ambulance/login',
      bg: '#FFF8F8', accent: '#C62828',
      cta: 'Access Transport Portal',
    },
    {
      id: 'ashadidi',
      title: 'ASHA Didi Remote Program',
      desc: 'Digital platform for ASHA health workers — register patients, log home visits, track referrals and claim performance-based incentives from the field.',
      icon: <AccessibilityNewIcon sx={{ fontSize: 32, color: '#2E7D32' }} />,
      chips: ['Home Visits', 'Referrals', 'Incentives', 'Village Health'],
      loginPath: null,
      href: 'https://geomedico.com/asha',
      bg: '#F1F8E9', accent: '#2E7D32',
      cta: 'Open ASHA Portal',
    },
  ];

  const featureRows = [
    {
      title: t('landing.feature.triage.title'),
      desc:  t('landing.feature.triage.desc'),
      cta:   t('landing.feature.triage.cta'),
      ctaPath: '/login',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80',
      flip: false,
    },
    {
      title: t('landing.feature.schedule.title'),
      desc:  t('landing.feature.schedule.desc'),
      cta:   t('landing.feature.schedule.cta'),
      ctaPath: '/login?persona=doctor',
      image: 'https://images.unsplash.com/photo-1581595219315-a187dd40c322?auto=format&fit=crop&w=900&q=80',
      flip: true,
    },
    {
      title: t('landing.feature.beds.title'),
      desc:  t('landing.feature.beds.desc'),
      cta:   t('landing.feature.beds.cta'),
      ctaPath: '/request-demo',
      image: 'https://images.unsplash.com/photo-1504439468489-c8920d796a29?auto=format&fit=crop&w=900&q=80',
      flip: false,
    },
  ];

  const testimonials = [
    { name: t('landing.testimonial.0.name'), role: t('landing.testimonial.0.role'), quote: t('landing.testimonial.0.quote'), avatar: 'RK' },
    { name: t('landing.testimonial.1.name'), role: t('landing.testimonial.1.role'), quote: t('landing.testimonial.1.quote'), avatar: 'PN' },
    { name: t('landing.testimonial.2.name'), role: t('landing.testimonial.2.role'), quote: t('landing.testimonial.2.quote'), avatar: 'AC' },
  ];

  const allSections = [
    { key: 'lab',         title: t('landing.sections.lab.title'),         icon: <ScienceIcon />,         chips: t('landing.sections.lab.chips',         { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { key: 'pharmacy',    title: t('landing.sections.pharmacy.title'),    icon: <InventoryIcon />,        chips: t('landing.sections.pharmacy.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1582719478250-b6c033a2c451?auto=format&fit=crop&w=600&q=80' },
    { key: 'homeCare',    title: t('landing.sections.homeCare.title'),    icon: <HomeIcon />,             chips: t('landing.sections.homeCare.chips',    { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80' },
    { key: 'virtualCare', title: t('landing.sections.virtualCare.title'), icon: <VideocamIcon />,         chips: t('landing.sections.virtualCare.chips', { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=600&q=80' },
    { key: 'insurance',   title: t('landing.sections.insurance.title'),   icon: <SecurityIcon />,         chips: t('landing.sections.insurance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' },
    { key: 'ambulance',   title: t('landing.sections.ambulance.title'),   icon: <LocalShippingIcon />,    chips: t('landing.sections.ambulance.chips',   { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?auto=format&fit=crop&w=600&q=80' },
    { key: 'urgentCare',  title: t('landing.sections.urgentCare.title'),  icon: <LocalHospitalIcon />,    chips: t('landing.sections.urgentCare.chips',  { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80' },
    { key: 'rehab',       title: t('landing.sections.rehab.title'),       icon: <AccessibilityNewIcon />, chips: t('landing.sections.rehab.chips',       { returnObjects: true }) || [], image: 'https://images.unsplash.com/photo-1549570652-97324981a6fd?auto=format&fit=crop&w=600&q=80' },
    { key: 'medTransport', title: 'Medical Transportation', icon: <AirportShuttleIcon />, chips: ['Dispatch', 'Live Tracking', 'Emergency', 'Fleet'], image: 'https://images.unsplash.com/photo-1587745416684-47953f16f02f?auto=format&fit=crop&w=600&q=80', link: '/ambulance/login' },
  ];

  const quickStart = () => navigate(user ? '/dashboard' : '/login');

  const STATIC_BULLETIN = [
    '🏥 GeoMedico now live across 12+ countries',
    '🚑 Emergency Ambulance Booking available 24/7',
    siteStats.doctors ? `👨‍⚕️ ${siteStats.doctors}+ verified doctors onboarded` : '👨‍⚕️ 500+ verified doctors onboarded',
    siteStats.hospitals ? `🏥 ${siteStats.hospitals}+ hospitals & clinics on platform` : '🏥 120+ hospitals & clinics on platform',
    siteStats.beds ? `🛏️ ${siteStats.beds >= 1000 ? Math.round(siteStats.beds/1000)+'k+' : siteStats.beds+'+'} hospital beds available` : '🛏️ Hospital beds available',
    '🔬 Lab test results delivered automatically',
    '💊 Digital prescriptions & care plans',
    '📱 Mobile-optimised experience',
    '🌐 12 languages supported',
    '🩺 Virtual Home Care service',
    '🔐 HIPAA-compliant data encryption',
  ];

  // Merge doctor health tips into the ticker: "💡 Dr. Name: Tip title"
  const allBulletinItems = [
    ...STATIC_BULLETIN,
    ...healthTips.map((tip) => `💡 Dr. ${tip.doctorName}: ${tip.title}`),
  ];

  return (
    <Box sx={{ bgcolor: BG, minHeight: '100vh' }}>

      {/* LIVE BULLETIN TICKER */}
      <Box sx={{
        bgcolor: TEAL_DARK,
        borderBottom: '2px solid #00BFA5',
        overflow: 'hidden',
        height: 36,
        display: 'flex',
        alignItems: 'center',
      }}>
        {/* LIVE badge */}
        <Box sx={{
          flexShrink: 0,
          px: 2,
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          bgcolor: TEAL,
          borderRight: '2px solid #00BFA5',
          gap: 0.75,
          zIndex: 1,
        }}>
          <Box sx={{
            width: 7, height: 7, borderRadius: '50%', bgcolor: '#69F0AE',
            boxShadow: '0 0 0 3px rgba(105,240,174,0.3)',
            animation: 'liveBlip 1.2s ease-in-out infinite',
            '@keyframes liveBlip': {
              '0%,100%': { opacity: 1, boxShadow: '0 0 0 3px rgba(105,240,174,0.3)' },
              '50%': { opacity: 0.5, boxShadow: '0 0 0 6px rgba(105,240,174,0.1)' },
            },
          }} />
          <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.68rem', letterSpacing: 1.5, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
            LIVE
          </Typography>
        </Box>

        {/* Scrolling items */}
        <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <Box
            sx={{
              display: 'flex',
              gap: 0,
              animation: `bulletinScroll ${allBulletinItems.length * 7}s linear infinite`,
              width: 'max-content',
              '&:hover': { animationPlayState: 'paused' },
              '@keyframes bulletinScroll': {
                '0%': { transform: 'translateX(0%)' },
                '100%': { transform: 'translateX(-50%)' },
              },
            }}
          >
            {[...allBulletinItems, ...allBulletinItems].map((item, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', px: 0 }}>
                <Typography sx={{
                  color: '#E0F2F1',
                  fontSize: '0.78rem',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  px: 3,
                  letterSpacing: 0.3,
                }}>
                  {item}
                </Typography>
                <Box sx={{ width: 1, height: 14, bgcolor: 'rgba(255,255,255,0.2)', flexShrink: 0 }} />
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* HERO */}
      <Box sx={{
        position: 'relative', minHeight: { xs: 520, md: 600 },
        background: `linear-gradient(135deg, ${TEAL_DARK} 0%, ${NAVY} 100%)`,
        overflow: 'hidden', display: 'flex', alignItems: 'center',
      }}>
        <Box sx={{
          position: 'absolute', inset: 0,
          backgroundImage: `url(${USE_CASES[heroIdx].image})`,
          backgroundSize: 'cover', backgroundPosition: 'center',
          opacity: 0.18, transition: 'background-image 1s ease',
        }} />
        <Box sx={{ position: 'absolute', top: -80, right: -80, width: 360, height: 360, borderRadius: '50%', bgcolor: TEAL, opacity: 0.12 }} />
        <Box sx={{ position: 'absolute', bottom: -60, left: -60, width: 260, height: 260, borderRadius: '50%', bgcolor: CORAL, opacity: 0.10 }} />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, py: { xs: 8, md: 10 } }}>
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={7}>
              {/* Use-case label — updates with each image */}
              <Chip
                label={USE_CASES[heroIdx].label}
                sx={{ mb: 1.5, bgcolor: 'rgba(0,121,107,0.75)', color: '#fff', fontWeight: 600, fontSize: '0.72rem', letterSpacing: 0.5,
                  backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,0.2)' }}
              />
              <Typography variant="h2" fontWeight={800}
                sx={{ color: '#fff', lineHeight: 1.15, fontSize: { xs: '2.2rem', md: '3.2rem' }, mb: 1.5 }}>
                {t('landing.hero.titleLine1')}<br />
                <Box component="span" sx={{ color: '#80CBC4' }}>{t('landing.hero.titleHighlight')}</Box>
              </Typography>
              {/* Geo tagline — fades in after detection */}
              <Box
                sx={{
                  mb: 2,
                  opacity: taglineVisible ? 1 : 0,
                  transform: taglineVisible ? 'translateY(0)' : 'translateY(6px)',
                  transition: 'opacity 0.5s ease, transform 0.5s ease',
                }}
              >
                <Typography variant="subtitle1"
                  sx={{ color: 'rgba(255,255,255,0.90)', fontWeight: 500, fontSize: { xs: '0.95rem', md: '1.05rem' },
                    fontStyle: 'italic', letterSpacing: 0.3 }}>
                  {geoConfig.tagline}
                </Typography>
              </Box>
              <Typography variant="h6"
                sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 400, mb: 4, maxWidth: 560, lineHeight: 1.7 }}>
                {t('landing.hero.subtitle')}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button variant="contained" size="large" startIcon={<RocketLaunchIcon />} onClick={quickStart}
                  sx={{ bgcolor: CORAL, color: '#fff', fontWeight: 700, px: 3.5, py: 1.4, borderRadius: 2,
                    '&:hover': { bgcolor: '#e05555' }, boxShadow: '0 4px 20px rgba(255,107,107,0.45)' }}>
                  {user ? t('landing.hero.cta.dashboard') : t('landing.hero.cta.started')}
                </Button>
                <Button variant="outlined" size="large" onClick={() => navigate('/register')}
                  sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', fontWeight: 600, px: 3,
                    '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' } }}>
                  {t('landing.cta.register')}
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12} md={5}>
              <Grid container spacing={2}>
                {stats.map((s) => (
                  <Grid item xs={6} sm={4} key={s.label}>
                    <Paper sx={{ p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.08)',
                      backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.12)', textAlign: 'center' }}>
                      <Typography sx={{ fontSize: '1.25rem', mb: 0.25 }}>{s.icon}</Typography>
                      <Typography variant="h5" fontWeight={800} sx={{ color: '#80CBC4', lineHeight: 1.1 }}>{s.value}</Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)', mt: 0.25, display: 'block', lineHeight: 1.3 }}>{s.label}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* DOCTOR MARQUEE */}
      {doctors.length > 0 && (
        <Box sx={{ bgcolor: '#F0F4F8', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', py: 1, overflow: 'hidden' }}>
          <Stack direction="row" alignItems="center" spacing={0}>
            <Box sx={{ flexShrink: 0, px: 2, borderRight: '2px solid #CBD5E1' }}>
              <Typography variant="caption" fontWeight={700} sx={{ color: NAVY, letterSpacing: 1, textTransform: 'uppercase', fontSize: '0.7rem' }}>
                Onboarded Doctors
              </Typography>
            </Box>
            <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
              <Box
                sx={{
                  display: 'flex',
                  gap: 4,
                  animation: `marqueeScroll ${Math.max(120, doctors.length * 1.5)}s linear infinite`,
                  '&:hover': { animationPlayState: 'paused' },
                  '@keyframes marqueeScroll': {
                    '0%': { transform: 'translateX(0%)' },
                    '100%': { transform: 'translateX(-50%)' },
                  },
                  width: 'max-content',
                }}
              >
                {[...doctors, ...doctors].map((doc, i) => (
                  <Stack key={i} direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#3B6EA5' }} />
                    <Typography variant="caption" sx={{ color: NAVY, fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {doc.type === 'doctor' ? `Dr. ${doc.name}` : doc.name}
                    </Typography>
                    {doc.specialization && (
                      <Typography variant="caption" sx={{ color: GRAY, fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                        · {doc.specialization}
                      </Typography>
                    )}
                    {doc.city && (
                      <Typography variant="caption" sx={{ color: GRAY, fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                        · {doc.city}
                      </Typography>
                    )}
                  </Stack>
                ))}
              </Box>
            </Box>
          </Stack>
        </Box>
      )}

      {/* TRUST BAR */}
      <Box sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8ECF0', py: 1.5 }}>
        <Container maxWidth="lg">
          <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap"
            justifyContent={{ xs: 'center', md: 'flex-start' }} sx={{ gap: 1.5 }}>
            {trustItems.map((item) => (
              <Stack key={item} direction="row" spacing={0.5} alignItems="center">
                <CheckCircleOutlineIcon sx={{ fontSize: 16, color: TEAL }} />
                <Typography variant="caption" fontWeight={600} color={GRAY}>{item}</Typography>
              </Stack>
            ))}
          </Stack>
        </Container>
      </Box>

      {/* AUDIENCE CARDS */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Typography variant="overline" sx={{ color: TEAL, fontWeight: 700, letterSpacing: 2 }}>
            {t('landing.section.audience.overline')}
          </Typography>
          <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mt: 0.5 }}>
            {t('landing.section.audience.title')}
          </Typography>
        </Box>
        <Grid container spacing={3}>
          {audienceCards.map((card) => (
            <Grid item xs={12} sm={6} md={3} key={card.id}>
              <Paper elevation={0} sx={{
                height: '100%', p: 3, borderRadius: 3,
                border: '1px solid #E8ECF0', bgcolor: card.bg,
                borderTop: `3px solid ${card.accent}`,
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': { transform: 'translateY(-5px)', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' },
                display: 'flex', flexDirection: 'column', gap: 1.5,
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  {card.icon}
                  <Typography variant="h6" fontWeight={700} sx={{ color: NAVY }}>{card.title}</Typography>
                </Box>
                <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.65 }}>{card.desc}</Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.75}>
                  {(Array.isArray(card.chips) ? card.chips : []).map((ch) => (
                    <Chip key={ch} label={ch} size="small"
                      sx={{ bgcolor: `${card.accent}18`, color: card.accent, fontWeight: 600, fontSize: '0.68rem' }} />
                  ))}
                </Stack>
                <Button variant="contained" size="small"
                  onClick={() => card.href ? window.open(card.href, '_self') : navigate(card.loginPath)}
                  sx={{ mt: 'auto', bgcolor: card.accent, color: '#fff', borderRadius: 2, fontWeight: 600,
                    '&:hover': { bgcolor: card.accent, filter: 'brightness(0.9)' } }}>
                  {card.cta}
                </Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* FEATURE ROWS */}
      <Box sx={{ bgcolor: '#fff', py: 8 }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography variant="overline" sx={{ color: TEAL, fontWeight: 700, letterSpacing: 2 }}>
              {t('landing.section.features.overline')}
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mt: 0.5 }}>
              {t('landing.section.features.title')}
            </Typography>
          </Box>
          <Stack spacing={8}>
            {featureRows.map((row) => (
              <Grid key={row.title} container spacing={6} alignItems="center"
                direction={row.flip ? 'row-reverse' : 'row'}>
                <Grid item xs={12} md={6}>
                  <Box sx={{
                    borderRadius: 4, overflow: 'hidden', height: { xs: 200, sm: 250, md: 300 },
                    backgroundImage: `url(${row.image})`,
                    backgroundSize: 'cover', backgroundPosition: 'center',
                    boxShadow: '0 16px 40px rgba(0,0,0,0.12)',
                  }} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Stack spacing={2.5}>
                    <Typography variant="h4" fontWeight={800} sx={{ color: NAVY }}>{row.title}</Typography>
                    <Typography variant="body1" sx={{ color: GRAY, lineHeight: 1.8 }}>{row.desc}</Typography>
                    <Box>
                      <Button variant="contained" onClick={() => navigate(row.ctaPath)}
                        sx={{ bgcolor: TEAL, color: '#fff', borderRadius: 2, fontWeight: 700, px: 3, py: 1.2,
                          '&:hover': { bgcolor: TEAL_DARK }, boxShadow: `0 4px 16px ${TEAL}40` }}>
                        {row.cta} →
                      </Button>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>
            ))}
          </Stack>
        </Container>
      </Box>

      {/* ALL SERVICES GRID */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Typography variant="overline" sx={{ color: TEAL, fontWeight: 700, letterSpacing: 2 }}>
            {t('landing.section.ecosystem.overline')}
          </Typography>
          <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mt: 0.5 }}>
            {t('landing.section.ecosystem.title')}
          </Typography>
        </Box>
        <Grid container spacing={2.5}>
          {allSections.map((sec) => (
            <Grid item xs={12} sm={6} md={3} key={sec.key}>
              <Paper
                elevation={0}
                onClick={
                  sec.key === 'lab' ? () => navigate('/lab-partner')
                  : sec.key === 'medTransport' ? undefined
                  : sec.link ? () => { window.location.href = sec.link; }
                  : undefined
                }
                sx={{
                  borderRadius: 3, overflow: 'hidden', border: sec.key === 'medTransport' ? '2px solid #E53935' : '1px solid #E8ECF0',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  cursor: sec.key === 'lab' || (sec.link && sec.key !== 'medTransport') ? 'pointer' : 'default',
                  display: 'flex', flexDirection: 'column',
                  '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 8px 28px rgba(0,0,0,0.10)' },
                }}>
                <Box sx={{ height: { xs: 160, sm: 120 },
                  backgroundImage: `linear-gradient(180deg,rgba(0,0,0,0.2),rgba(0,0,0,0.5)),url(${sec.image})`,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                  display: 'flex', alignItems: 'flex-end', px: 2, pb: 1.5 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#fff' }}>{sec.title}</Typography>
                </Box>
                <Box sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
                    {(Array.isArray(sec.chips) ? sec.chips : []).map((ch) => (
                      <Chip key={ch} label={ch} size="small" variant="outlined"
                        sx={{ fontSize: '0.65rem', color: sec.key === 'medTransport' ? '#E53935' : TEAL, borderColor: sec.key === 'medTransport' ? '#E5393550' : `${TEAL}50` }} />
                    ))}
                  </Stack>
                  {sec.key === 'medTransport' && (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<AirportShuttleIcon sx={{ fontSize: 16 }} />}
                      onClick={() => { window.location.href = '/ambulance/login'; }}
                      sx={{ mt: 'auto', bgcolor: '#E53935', color: '#fff', borderRadius: 1.5, fontWeight: 700,
                        fontSize: '0.72rem', textTransform: 'none',
                        '&:hover': { bgcolor: '#C62828' } }}
                    >
                      Ambulance Login
                    </Button>
                  )}
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* DOCTOR HEALTH TIPS BULLETIN */}
      {healthTips.length > 0 && (
        <Box sx={{ bgcolor: '#FFFBEB', py: 8, borderTop: '1px solid #FDE68A', borderBottom: '1px solid #FDE68A' }}>
          <Container maxWidth="lg">
            <Box sx={{ textAlign: 'center', mb: 5 }}>
              <Stack direction="row" spacing={1} justifyContent="center" alignItems="center" sx={{ mb: 1 }}>
                <LightbulbIcon sx={{ color: '#F59E0B', fontSize: 28 }} />
                <Typography variant="overline" sx={{ color: '#D97706', fontWeight: 700, letterSpacing: 2 }}>
                  DOCTOR HEALTH BULLETIN
                </Typography>
              </Stack>
              <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mt: 0.5 }}>
                Health Tips from Our Doctors
              </Typography>
              <Typography variant="body1" sx={{ color: GRAY, mt: 1, maxWidth: 500, mx: 'auto' }}>
                Expert advice shared directly by GeoMedico physicians
              </Typography>
            </Box>
            <Grid container spacing={3}>
              {healthTips.slice(0, 6).map((tip, idx) => (
                <Grid item xs={12} sm={6} md={4} key={idx}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 3, borderRadius: 3, height: '100%',
                      border: '1px solid #FDE68A',
                      background: 'linear-gradient(135deg,#FFFBEB 0%,#FFF9E6 100%)',
                      transition: 'box-shadow 0.2s',
                      '&:hover': { boxShadow: '0 8px 28px rgba(245,158,11,0.15)' },
                      display: 'flex', flexDirection: 'column', gap: 1.5,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LightbulbIcon sx={{ color: '#F59E0B', fontSize: 20, flexShrink: 0 }} />
                      <Typography variant="subtitle1" fontWeight={700} sx={{ color: NAVY, lineHeight: 1.3 }}>
                        {tip.title}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ color: GRAY, lineHeight: 1.7, flexGrow: 1 }}>
                      {tip.body}
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ pt: 1, borderTop: '1px solid #FDE68A' }}>
                      <Avatar sx={{ width: 28, height: 28, bgcolor: TEAL, fontSize: 12, fontWeight: 700 }}>
                        {tip.doctorName?.charAt(0) || 'D'}
                      </Avatar>
                      <Box>
                        <Typography variant="caption" fontWeight={700} sx={{ color: NAVY, display: 'block', lineHeight: 1.2 }}>
                          {tip.doctorName}
                        </Typography>
                        {tip.specialization && (
                          <Typography variant="caption" sx={{ color: TEAL, fontSize: '0.65rem' }}>
                            {tip.specialization}
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      )}

      {/* TESTIMONIALS */}
      <Box sx={{ bgcolor: '#fff', py: 8 }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Typography variant="overline" sx={{ color: TEAL, fontWeight: 700, letterSpacing: 2 }}>
              {t('landing.section.testimonials.overline')}
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: NAVY, mt: 0.5 }}>
              {t('landing.section.testimonials.title')}
            </Typography>
          </Box>
          <Grid container spacing={3}>
            {testimonials.map((item) => (
              <Grid item xs={12} md={4} key={item.name}>
                <Paper elevation={0} sx={{ p: 3.5, borderRadius: 3, border: '1px solid #E8ECF0', height: '100%',
                  transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 8px 28px rgba(0,0,0,0.08)' } }}>
                  <Typography variant="body1"
                    sx={{ color: GRAY, lineHeight: 1.8, fontStyle: 'italic', mb: 3 }}>
                    &ldquo;{item.quote}&rdquo;
                  </Typography>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ bgcolor: TEAL, fontWeight: 700 }}>{item.avatar}</Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ color: NAVY }}>{item.name}</Typography>
                      <Typography variant="caption" sx={{ color: GRAY }}>{item.role}</Typography>
                    </Box>
                  </Stack>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA FOOTER BANNER */}
      <Box sx={{ bgcolor: NAVY, py: 8 }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h4" fontWeight={800} sx={{ color: '#fff', mb: 2 }}>
            {t('landing.footer.title')}
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.65)', mb: 4, maxWidth: 500, mx: 'auto' }}>
            {t('landing.footer.desc')}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
            <Button variant="contained" size="large" onClick={() => navigate('/request-demo')}
              sx={{ bgcolor: CORAL, color: '#fff', fontWeight: 700, px: 4, py: 1.4, borderRadius: 2,
                '&:hover': { bgcolor: '#e05555' }, boxShadow: '0 4px 20px rgba(255,107,107,0.4)' }}>
              {t('landing.footer.demo')}
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate('/register')}
              sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)', fontWeight: 600, px: 4, borderRadius: 2,
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.06)' } }}>
              {t('landing.footer.register')}
            </Button>
          </Stack>
        </Container>
      </Box>

      {/* AI PERSONA CHATBOT */}
      <PersonaRouterBot open={botOpen} onToggle={() => setBotOpen((v) => !v)} />

    </Box>
  );
};

export default Landing;