import React, { useEffect, useState } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Avatar,
  Chip,
  Button,
  Divider,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Stack,
  LinearProgress,
  CircularProgress,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment,
  Badge,
  Popover,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import EventIcon from '@mui/icons-material/Event';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AirportShuttleIcon from '@mui/icons-material/AirportShuttle';
import DescriptionIcon from '@mui/icons-material/Description';
import PaymentIcon from '@mui/icons-material/Payment';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import NotificationsIcon from '@mui/icons-material/Notifications';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import VideocamIcon from '@mui/icons-material/Videocam';
import ChatIcon from '@mui/icons-material/Chat';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import AirIcon from '@mui/icons-material/Air';
import ScaleIcon from '@mui/icons-material/Scale';
import PeopleIcon from '@mui/icons-material/People';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ScienceIcon from '@mui/icons-material/Science';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PhoneIcon from '@mui/icons-material/Phone';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import AddIcon from '@mui/icons-material/Add';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import SymptomBookingBot from '../components/SymptomBookingBot';
import BookAppointmentDialog from '../components/BookAppointmentDialog';
import AppointmentChat from '../components/AppointmentChat';
import UploadDocDialog from '../components/UploadDocDialog';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useTranslation } from 'react-i18next';
import { format, isToday, isFuture, isPast, parseISO, addDays, startOfDay } from 'date-fns';

// ─── Doctor-only dashboard ────────────────────────────────────────────────
const DoctorDashboard = ({ user }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [providerInfo, setProviderInfo] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [hospitalInfo, setHospitalInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [processingId, setProcessingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Notification bell + propose-time state
  const [notifs, setNotifs] = useState([]);
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);
  const [proposeDialogOpen, setProposeDialogOpen] = useState(false);
  const [proposeApptId, setProposeApptId] = useState(null);
  const [proposeTime, setProposeTime] = useState('');
  const [proposeNote, setProposeNote] = useState('');
  const [proposing, setProposing] = useState(false);
  const [chatAppt, setChatAppt] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchUnreadCounts = async () => {
    try {
      const res = await api.get('/messages/unread-counts');
      setUnreadCounts(res.data?.counts || {});
    } catch (_) {}
  };

  useEffect(() => {
    loadData();
    fetchUnreadCounts();
    // Poll for new notifications every 30 s
    const iv = setInterval(async () => {
      try {
        const r = await api.get('/notifications/mine');
        setNotifs(r.data?.notifications || []);
      } catch (_) {}
    }, 30000);
    // Poll unread message counts every 10 s
    const unreadIv = setInterval(fetchUnreadCounts, 10000);
    return () => { clearInterval(iv); clearInterval(unreadIv); };
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Find this doctor's provider record
      const provRes = await api.get('/providers');
      const provList = provRes.data?.providers || [];
      const matched = provList.find(
        (p) => p.type === 'doctor' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      ) || null;
      setProviderInfo(matched || null);

      const providerId = matched?.id;
      const [apptRes, recRes] = await Promise.allSettled([
        providerId ? api.get('/appointments', { params: { providerId } }) : Promise.resolve({ data: { appointments: [] } }),
        providerId ? api.get('/medical-records', { params: { providerId } }) : Promise.resolve({ data: { records: [] } }),
      ]);

      const appts = apptRes.status === 'fulfilled' ? (apptRes.value.data?.appointments || []) : [];
      setAllAppointments(appts);

      // Pending requests: only new/pending appointments needing doctor action
      const pending = appts.filter((a) => (a.status || '').toLowerCase() === 'pending');
      setPendingRequests(pending);
      setAllRequests(pending);

      // Today's / upcoming appointments for the schedule list (future time only, exclude cancelled/rejected)
      const now = new Date();
      const upcoming = appts.filter((a) => {
        const status = (a.status || '').toLowerCase();
        if (['cancelled', 'rejected', 'served', 'completed', 'discharged'].includes(status)) return false;
        const d = a.appointment_date || a.scheduled_date || a.date;
        if (!d) return false;
        try { return new Date(d) > now; } catch { return false; }
      });
      setAppointments(upcoming);

      if (recRes.status === 'fulfilled') setRecords(recRes.value.data?.records || []);

      // Fetch all departments + hospital name for Quick Services mapping
      try {
        const deptRes = await api.get('/departments');
        setDepartments(deptRes.data?.departments || []);
      } catch (_) {}
      if (matched?.hospital_id) {
        try {
          const hospRes = await api.get(`/providers/${matched.hospital_id}`);
          setHospitalInfo(hospRes.data?.provider || null);
        } catch (_) {}
      }

      // Fetch notifications for the bell
      try {
        const notifRes = await api.get('/notifications/mine');
        setNotifs(notifRes.data?.notifications || []);
      } catch (_) {}
    } catch (e) {
      console.error('Doctor dashboard load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (apptId, action) => {
    setProcessingId(apptId);
    try {
      await api.patch(`/appointments/${apptId}/status`, { status: action === 'accept' ? 'scheduled' : 'cancelled' });
      await loadData();
    } catch (e) {
      console.error('Status update failed', e);
    } finally {
      setProcessingId(null);
    }
  };

  const handlePropose = async () => {
    if (!proposeApptId || !proposeTime) return;
    setProposing(true);
    try {
      await api.patch(`/appointments/${proposeApptId}/propose-time`, {
        proposedTime: new Date(proposeTime).toISOString(),
        note: proposeNote,
      });
      setProposeDialogOpen(false);
      setProposeApptId(null);
      setProposeTime('');
      setProposeNote('');
      await loadData();
    } catch (e) {
      console.error('Propose time failed', e);
    } finally {
      setProposing(false);
    }
  };

  // Stats
  const total = allAppointments.length;
  const cancelled = allAppointments.filter((a) => (a.status || '').toLowerCase() === 'cancelled').length;
  const served = allAppointments.filter((a) => ['served', 'completed', 'discharged'].includes((a.status || '').toLowerCase())).length;
  const todayAppts = allAppointments.filter((a) => {
    const status = (a.status || '').toLowerCase();
    if (['cancelled', 'rejected'].includes(status)) return false;
    const d = a.appointment_date || a.scheduled_date || a.date;
    if (!d) return false;
    try { return isToday(parseISO(d)); } catch { return false; }
  }).length;
  const uniquePatients = new Set(allAppointments.map((a) => a.patient_id).filter(Boolean)).size;

  const statCards = [
    { label: t('dashboard.dr.stat.totalAppts'),   value: total,          icon: <CalendarTodayIcon />, color: '#6c63ff', bg: '#f0eeff', trend: '+5.6%', up: true },
    { label: t('dashboard.dr.stat.totalPatients'), value: uniquePatients, icon: <PeopleIcon />,        color: '#00b894', bg: '#e8faf5', trend: '+2.1%', up: true },
    { label: t('dashboard.dr.stat.newAppts'),      value: appointments.length, icon: <PersonAddIcon />, color: '#fdcb6e', bg: '#fffbeb', trend: '-4.0%', up: false },
    { label: t('dashboard.appt.cancelled'),        value: cancelled,      icon: <CancelIcon />,        color: '#e17055', bg: '#fff0ed', trend: '+2.3%', up: false },
    { label: t('dashboard.stat.records'),          value: records.length, icon: <DescriptionIcon />,   color: '#74b9ff', bg: '#edf5ff', trend: '+7.5%', up: true },
    { label: t('dashboard.dr.stat.today'),         value: todayAppts,     icon: <EventIcon />,          color: '#a29bfe', bg: '#f3f0ff', trend: `+0.01%`, up: true },
  ];

  // Patient names lookup from appointments (no extra API call needed)
  const patientNamesMap = {};
  allAppointments.forEach((a) => {
    if (a.patient_id) {
      patientNamesMap[a.patient_id] = a.patient_display_name || a.patientName || null;
    }
  });

  // Week calendar – 13 days from today
  const today = new Date();
  const calDays = Array.from({ length: 13 }, (_, i) => addDays(today, i - 2));

  const hasApptOnDay = (day) =>
    allAppointments.some((a) => {
      const d = a.appointment_date || a.scheduled_date || a.date;
      if (!d) return false;
      try { return format(parseISO(d), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'); } catch { return false; }
    });

  // Appointments count per day for bar chart (age groups simulated from unique patients per period)
  const barData = [
    { label: '8-15',  value: Math.max(2, Math.round(uniquePatients * 0.08)) },
    { label: '16-20', value: Math.max(5, Math.round(uniquePatients * 0.2))  },
    { label: '21-29', value: Math.max(15, Math.round(uniquePatients * 0.45))},
    { label: '30-45', value: Math.max(12, Math.round(uniquePatients * 0.38))},
    { label: '46-60', value: Math.max(8, Math.round(uniquePatients * 0.25)) },
    { label: '61-80', value: Math.max(1, Math.round(uniquePatients * 0.04)) },
  ];
  const barMax = Math.max(...barData.map((b) => b.value), 1);

  // Quick Services — built from provider's saved practice areas, falls back to defaults
  const SPEC_META = {
    'General Practice':        { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#6c63ff' },
    'Family Medicine':         { icon: <PeopleIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Internal Medicine':       { icon: <MonitorHeartIcon sx={{ fontSize: 20 }} />, color: '#00b894' },
    'Emergency Medicine':      { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#e17055' },
    'Cardiology':              { icon: <FavoriteIcon sx={{ fontSize: 20 }} />, color: '#e17055' },
    'Dermatology':             { icon: <ThermostatIcon sx={{ fontSize: 20 }} />, color: '#fdcb6e' },
    'Endocrinology':           { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#fdcb6e' },
    'Gastroenterology':        { icon: <WaterDropIcon sx={{ fontSize: 20 }} />, color: '#00b894' },
    'Hematology':              { icon: <WaterDropIcon sx={{ fontSize: 20 }} />, color: '#e17055' },
    'Infectious Disease':      { icon: <AirIcon sx={{ fontSize: 20 }} />, color: '#00cec9' },
    'Nephrology':              { icon: <WaterDropIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Neurology':               { icon: <MonitorHeartIcon sx={{ fontSize: 20 }} />, color: '#6c63ff' },
    'Oncology':                { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#a29bfe' },
    'Ophthalmology':           { icon: <FavoriteBorderIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Orthopedics':             { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Otolaryngology (ENT)':    { icon: <AirIcon sx={{ fontSize: 20 }} />, color: '#fdcb6e' },
    'Pediatrics':              { icon: <FavoriteIcon sx={{ fontSize: 20 }} />, color: '#fd79a8' },
    'Psychiatry':              { icon: <FavoriteBorderIcon sx={{ fontSize: 20 }} />, color: '#a29bfe' },
    'Pulmonology':             { icon: <AirIcon sx={{ fontSize: 20 }} />, color: '#6c63ff' },
    'Radiology':               { icon: <DescriptionIcon sx={{ fontSize: 20 }} />, color: '#636e72' },
    'Rheumatology':            { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#00cec9' },
    'Surgery (General)':       { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#e17055' },
    'Urology':                 { icon: <WaterDropIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Obstetrics & Gynecology': { icon: <PersonAddIcon sx={{ fontSize: 20 }} />, color: '#fd79a8' },
    'Anesthesiology':          { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#636e72' },
    'Geriatrics':              { icon: <PeopleIcon sx={{ fontSize: 20 }} />, color: '#fdcb6e' },
    'Sports Medicine':         { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#00b894' },
    'Palliative Care':         { icon: <FavoriteBorderIcon sx={{ fontSize: 20 }} />, color: '#636e72' },
    'Physiotherapy':           { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#0984e3' },
    'Dentistry':               { icon: <ThermostatIcon sx={{ fontSize: 20 }} />, color: '#6c63ff' },
    'Dietetics & Nutrition':   { icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#00b894' },
    'Pathology':               { icon: <DescriptionIcon sx={{ fontSize: 20 }} />, color: '#e17055' },
    'Mental Health':           { icon: <FavoriteBorderIcon sx={{ fontSize: 20 }} />, color: '#a29bfe' },
  };
  const SHORTEN = {
    'Otolaryngology (ENT)': 'ENT', 'Obstetrics & Gynecology': 'OB & Gyn',
    'Surgery (General)': 'General Surg.', 'Dietetics & Nutrition': 'Nutrition',
    'Infectious Disease': 'Infectious', 'Internal Medicine': 'Internal Med',
    'Emergency Medicine': 'Emergency', 'Sports Medicine': 'Sports Med',
    'Palliative Care': 'Palliative', 'General Practice': 'General',
    'Family Medicine': 'Family Med',
  };
  const DEFAULT_QUICK_SVCS = [
    { label: 'General',      icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#6c63ff', full: 'General Practice' },
    { label: 'Pediatrics',   icon: <FavoriteIcon sx={{ fontSize: 20 }} />, color: '#e17055', full: 'Pediatrics' },
    { label: 'OB & Gyn',    icon: <PersonAddIcon sx={{ fontSize: 20 }} />, color: '#fd79a8', full: 'Obstetrics & Gynecology' },
    { label: 'Internal Med', icon: <MonitorHeartIcon sx={{ fontSize: 20 }} />, color: '#00b894', full: 'Internal Medicine' },
    { label: 'Dermatology',  icon: <ThermostatIcon sx={{ fontSize: 20 }} />, color: '#fdcb6e', full: 'Dermatology' },
    { label: 'Mental Health',icon: <FavoriteBorderIcon sx={{ fontSize: 20 }} />, color: '#a29bfe', full: 'Mental Health' },
    { label: 'Cardiology',   icon: <FavoriteIcon sx={{ fontSize: 20 }} />, color: '#e17055', full: 'Cardiology' },
    { label: 'Orthopedics',  icon: <ScaleIcon sx={{ fontSize: 20 }} />, color: '#0984e3', full: 'Orthopedics' },
    { label: 'Infectious',   icon: <AirIcon sx={{ fontSize: 20 }} />, color: '#00cec9', full: 'Infectious Disease' },
  ];
  // Map DoctorProfile SPECIALIZATIONS names → SPEC_META keys
  const SPEC_NAME_MAP = {
    'General Physician': 'General Practice', 'Cardiologist': 'Cardiology',
    'Dermatologist': 'Dermatology', 'Neurologist': 'Neurology',
    'Orthopedist': 'Orthopedics', 'Pediatrician': 'Pediatrics',
    'Psychiatrist': 'Psychiatry', 'Radiologist': 'Radiology',
    'Surgeon': 'Surgery (General)', 'Gynecologist': 'Obstetrics & Gynecology',
    'Oncologist': 'Oncology', 'Ophthalmologist': 'Ophthalmology',
    'ENT Specialist': 'Otolaryngology (ENT)', 'Urologist': 'Urology',
    'Endocrinologist': 'Endocrinology', 'Gastroenterologist': 'Gastroenterology',
    'Pulmonologist': 'Pulmonology', 'Nephrologist': 'Nephrology',
    'Rheumatologist': 'Rheumatology',
  };
  const savedServices = (() => {
    const s = providerInfo?.services;
    if (!s) return [];
    if (Array.isArray(s)) return s.filter(Boolean);
    if (typeof s === 'string') {
      try { const p = JSON.parse(s); return Array.isArray(p) ? p.filter(Boolean) : []; } catch { return []; }
    }
    return [];
  })();
  // Normalise specialization into SPEC_META key and prepend if not already in services list
  const specNorm = providerInfo?.specialization
    ? (SPEC_NAME_MAP[providerInfo.specialization] || providerInfo.specialization)
    : null;
  const allServices = specNorm && !savedServices.includes(specNorm)
    ? [specNorm, ...savedServices]
    : savedServices;
  const quickServices = allServices.length > 0
    ? allServices.slice(0, 9).map((svc) => {
        const meta = SPEC_META[svc] || { icon: <LocalHospitalIcon sx={{ fontSize: 20 }} />, color: '#6c63ff' };
        return { label: SHORTEN[svc] || svc, icon: meta.icon, color: meta.color, full: svc };
      })
    : DEFAULT_QUICK_SVCS;

  // Collect all dept IDs the doctor is directly assigned to:
  // primary department_id + any in work_schedule.deptAssignments (with optional hospitalId per entry)
  const rawAssignments = (() => {
    const ws = providerInfo?.work_schedule;
    const parsed = typeof ws === 'string'
      ? (() => { try { return JSON.parse(ws); } catch { return {}; } })()
      : (ws || {});
    return (parsed.deptAssignments || []);
  })();

  // Build a map: deptId → { hospitalId, hospitalName } using per-entry hospitalId if present,
  // otherwise fall back to providerInfo.hospital_id / hospitalInfo.name
  const deptHospitalMap = {};
  rawAssignments.forEach((a) => {
    const dId = Number(a.deptId);
    if (dId) {
      deptHospitalMap[dId] = {
        hospitalId: Number(a.hospitalId || providerInfo?.hospital_id) || null,
        hospitalName: a.hospitalName || hospitalInfo?.name || null,
      };
    }
  });
  // Include primary department_id
  if (providerInfo?.department_id) {
    const pId = Number(providerInfo.department_id);
    if (!deptHospitalMap[pId]) {
      deptHospitalMap[pId] = {
        hospitalId: Number(providerInfo.hospital_id) || null,
        hospitalName: hospitalInfo?.name || null,
      };
    }
  }

  const providerDeptIds = new Set(Object.keys(deptHospitalMap).map(Number));
  const assignedDepts = departments.filter((d) => providerDeptIds.has(d.id));

  // Fuzzy match: direct containment OR 3-char chunk scan for short/abbreviated dept names
  const deptMatchesSvc = (deptName, svcName) => {
    const a = deptName.toLowerCase();
    const b = svcName.toLowerCase();
    if (a.includes(b) || b.includes(a)) return true;
    if (a.length <= 6) {
      for (let i = 0; i <= a.length - 3; i++) {
        if (b.includes(a.slice(i, i + 3))) return true;
      }
    }
    return false;
  };

  // Each service → ALL matched { hospitalId, hospitalName, deptId, deptName } pairs
  const quickServicesWithDept = quickServices.map((svc) => {
    const svcName = svc.full || svc.label;
    const matchedMappings = assignedDepts
      .filter((d) => d.name && deptMatchesSvc(d.name, svcName))
      .map((d) => ({
        deptId: d.id,
        deptName: d.name,
        hospitalId: deptHospitalMap[d.id]?.hospitalId || null,
        hospitalName: deptHospitalMap[d.id]?.hospitalName || null,
      }));
    return { ...svc, matchedMappings };
  });

  // Show only active (not yet completed/cancelled/no-show) appointments for the selected day
  const scheduledForDay = allAppointments.filter((a) => {
    const status = (a.status || '').toLowerCase();
    if (['cancelled', 'rejected', 'served', 'completed', 'discharged', 'no-show', 'noshow'].includes(status)) return false;
    const d = a.appointment_date || a.scheduled_date || a.date;
    if (!d) return true;
    try { return format(parseISO(d), 'yyyy-MM-dd') === format(selectedDay, 'yyyy-MM-dd'); } catch { return true; }
  });

  const filteredSchedule = searchQuery.trim()
    ? allAppointments.filter((a) => {
        const q = searchQuery.toLowerCase();
        const name = (a.patient_display_name || a.patientName || a.patient_name || '').toLowerCase();
        const id = String(a.patient_id || '');
        return name.includes(q) || id.includes(q);
      })
    : scheduledForDay;

  // Filter appointment requests by search query
  const filteredRequests = searchQuery.trim()
    ? allRequests.filter((a) => {
        const q = searchQuery.toLowerCase();
        const name = (a.patient_display_name || a.patientName || a.patient_name || '').toLowerCase();
        const id = String(a.patient_id || '');
        return name.includes(q) || id.includes(q);
      })
    : allRequests;

  // Search across ALL appointments (served + scheduled) — deduplicated by patient_id
  const patientSearchResults = (() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const seen = new Set();
    const results = [];
    for (const a of allAppointments) {
      const name = (a.patient_display_name || a.patientName || a.patient_name || '').toLowerCase();
      const id = String(a.patient_id || '');
      if ((name.includes(q) || id.includes(q)) && !seen.has(a.patient_id)) {
        seen.add(a.patient_id);
        results.push(a);
      }
    }
    return results.slice(0, 8);
  })();

  const typeColor = (type) => {
    const typeStr = (type || '').toLowerCase();
    if (typeStr.includes('video') || typeStr.includes('virtual')) return '#6c63ff';
    if (typeStr.includes('phone') || typeStr.includes('call')) return '#00b894';
    return '#74b9ff';
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <CircularProgress />
      </Box>
    );
  }

  const doctorInitials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'DR';
  const doctorAvatarSrc = user?.avatarUrl || null;

  return (
    <Box sx={{ bgcolor: '#e8e9eb', minHeight: '100vh', p: { xs: 1.5, md: 2.5 } }}>
      {/* ── Top header bar ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography variant="h5" fontWeight={700} color="#1a1a2e">
            Welcome back, Dr. {user?.firstName || 'Doctor'} 👋
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {format(new Date(), 'EEEE, dd MMMM yyyy')}
          </Typography>
        </Box>
        <IconButton
          sx={{ bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}
          onClick={(e) => setNotifAnchorEl(e.currentTarget)}
        >
          <Badge badgeContent={notifs.filter((n) => !n.is_read).length} color="error" max={9}>
            <NotificationsIcon />
          </Badge>
        </IconButton>

        {/* Notification popover */}
        <Popover
          open={Boolean(notifAnchorEl)}
          anchorEl={notifAnchorEl}
          onClose={() => setNotifAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{ sx: { width: 340, maxHeight: 440, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.14)' } }}
        >
          <Box sx={{ px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0f0f0' }}>
            <Typography variant="subtitle2" fontWeight={700}>{t('dashboard.notifs.title')}</Typography>
            {notifs.some((n) => !n.is_read) && (
              <Button size="small" sx={{ textTransform: 'none', color: '#6c63ff', fontSize: '0.72rem' }}
                onClick={async () => {
                  await api.patch('/notifications/read-all').catch(() => {});
                  setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
                }}
              >{t('dashboard.notifs.markRead')}</Button>
            )}
          </Box>
          {notifs.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">{t('dashboard.notifs.empty')}</Typography>
            </Box>
          ) : (
            <Box sx={{ overflowY: 'auto', maxHeight: 360 }}>
              {notifs.slice(0, 20).map((n) => (
                <Box key={n.id}
                  sx={{ px: 2, py: 1.25, borderBottom: '1px solid #f5f5f5', bgcolor: n.is_read ? 'transparent' : '#faf9ff', cursor: 'pointer', '&:hover': { bgcolor: '#f0eeff' } }}
                  onClick={async () => {
                    if (!n.is_read) {
                      await api.patch(`/notifications/${n.id}/read`).catch(() => {});
                      setNotifs((prev) => prev.map((x) => x.id === n.id ? { ...x, is_read: true } : x));
                    }
                  }}
                >
                  <Typography variant="body2" fontWeight={n.is_read ? 400 : 600} lineHeight={1.3}>{n.title}</Typography>
                  {n.body && <Typography variant="caption" color="text.secondary" display="block" noWrap>{n.body}</Typography>}
                  <Typography variant="caption" sx={{ color: '#a0a0b0', fontSize: '0.65rem' }}>
                    {n.created_at ? format(parseISO(n.created_at), 'dd MMM, h:mm a') : ''}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Popover>

      </Box>

      <Grid container spacing={2.5}>
        {/* ── LEFT / CENTER ── */}
        <Grid item xs={12} md={8.5}>

          {/* ── HERO BANNER ── */}
          <Paper sx={{
            borderRadius: 4,
            mb: 2.5,
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #f0f2f5 0%, #dde1e7 55%, #e8ecf0 100%)',
            boxShadow: '0 10px 36px rgba(180,190,200,0.45)',
            position: 'relative',
            minHeight: 180,
          }}>
            {/* decorative blobs */}
            <Box sx={{ position: 'absolute', top: -40, right: 100, width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', pointerEvents: 'none' }} />
            <Box sx={{ position: 'absolute', top: 30, right: -10, width: 110, height: 110, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />

            <Box sx={{ display: 'flex', alignItems: 'stretch', position: 'relative', zIndex: 1 }}>
              {/* text */}
              <Box sx={{ flex: 1, p: { xs: 2.5, md: 3.5 } }}>
                <Chip
                  label={providerInfo?.specialization || 'General Practice'}
                  size="small"
                  sx={{ bgcolor: 'rgba(0,0,0,0.07)', color: '#2d3748', fontWeight: 600, mb: 1.5, fontSize: '0.7rem' }}
                />
                <Typography variant="h4" fontWeight={800} color="#1a202c" lineHeight={1.2} gutterBottom>
                  Dr. {user?.firstName}<br />{user?.lastName}
                </Typography>
                <Typography variant="body2" sx={{ color: '#4a5568', mb: 2 }}>
                  {todayAppts} appointment{todayAppts !== 1 ? 's' : ''} scheduled today
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => navigate(`/doctor/${user?.id}/appointments`)}
                  sx={{ bgcolor: '#2d3748', color: 'white', fontWeight: 700, borderRadius: 2.5, textTransform: 'none', boxShadow: 'none', '&:hover': { bgcolor: '#4a5568' } }}
                >
                  {t('dashboard.viewSchedule')}
                </Button>
              </Box>

              {/* doctor avatar */}
              <Box sx={{ display: 'flex', alignItems: 'flex-end', pr: { xs: 2, md: 3 }, pb: 0, pt: 2, minWidth: 130 }}>
                <Avatar
                  src={doctorAvatarSrc || undefined}
                  sx={{
                    width: 140,
                    height: 140,
                    bgcolor: '#c8d0da',
                    color: '#2d3748',
                    fontSize: 48,
                    fontWeight: 700,
                    border: '3px solid rgba(255,255,255,0.9)',
                    boxShadow: '0 8px 28px rgba(0,0,0,0.14)',
                  }}
                >
                  {!doctorAvatarSrc && doctorInitials}
                </Avatar>
              </Box>
            </Box>

            {/* frosted glass bottom strip */}
            {appointments[0] && (() => {
              const nextAppt = appointments.find((a) => a.status !== 'cancelled' && a.status !== 'rejected');
              if (!nextAppt) return null;
              const d = nextAppt.appointment_date || nextAppt.scheduled_date || nextAppt.date;
              return (
                <Box sx={{
                  backdropFilter: 'blur(16px)',
                  background: 'rgba(0,0,0,0.06)',
                  borderTop: '1px solid rgba(0,0,0,0.08)',
                  px: 3, py: 1.5,
                  display: 'flex',
                  gap: 3,
                  flexWrap: 'wrap',
                }}>
                  <Box>
                    <Typography sx={{ color: '#718096', fontSize: '0.62rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.8 }}>{t('dashboard.next.patient')}</Typography>
                    <Typography sx={{ color: '#1a202c', fontWeight: 700, fontSize: '0.85rem' }}>
                      {nextAppt.patient_display_name || nextAppt.patientName || 'Patient'}
                    </Typography>
                  </Box>
                  <Box sx={{ borderLeft: '1px solid rgba(0,0,0,0.12)', pl: 3 }}>
                    <Typography sx={{ color: '#718096', fontSize: '0.62rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.8 }}>{t('dashboard.next.datetime')}</Typography>
                    <Typography sx={{ color: '#1a202c', fontWeight: 700, fontSize: '0.85rem' }}>
                      {d ? format(parseISO(d), 'dd MMM, h:mm a') : 'TBD'}
                    </Typography>
                  </Box>
                  <Box sx={{ borderLeft: '1px solid rgba(0,0,0,0.12)', pl: 3 }}>
                    <Typography sx={{ color: '#718096', fontSize: '0.62rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.8 }}>{t('dashboard.next.type')}</Typography>
                    <Typography sx={{ color: '#1a202c', fontWeight: 700, fontSize: '0.85rem' }}>
                      {nextAppt.type || t('dashboard.defaultType')}
                    </Typography>
                  </Box>
                  <Box sx={{ borderLeft: '1px solid rgba(0,0,0,0.12)', pl: 3 }}>
                    <Typography sx={{ color: '#718096', fontSize: '0.62rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.8 }}>{t('dashboard.next.booking')}</Typography>
                    <Typography sx={{ color: '#1a202c', fontWeight: 700, fontSize: '0.85rem' }}>
                      {(nextAppt.appointment_source === 'careplan' || nextAppt.care_plan_id)
                        ? `Care Plan: ${nextAppt.care_plan_name || '#' + nextAppt.care_plan_id}`
                        : (nextAppt.appointment_source === 'department' || nextAppt.department_id)
                          ? [nextAppt.hospital_name, nextAppt.department_name].filter(Boolean).join(' › ') || '—'
                          : t('dashboard.bookingType.individual')}
                    </Typography>
                  </Box>
                </Box>
              );
            })()}
          </Paper>

          {/* ── QUICK ACTIONS ── */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', bgcolor: 'white' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 1.5 }}>
              {[
                { label: t('dashboard.dr.myPatients'), icon: <PeopleIcon />, color: '#6c63ff', bg: '#f0eeff', path: '/doctor-patients' },
                { label: t('dashboard.dr.myQueue'), icon: <EventIcon />, color: '#00b894', bg: '#e8faf5', path: '/appointments' },
                { label: t('dashboard.dr.schedule'), icon: <CalendarTodayIcon />, color: '#0984e3', bg: '#e3f2fd', path: '/appointments' },
                { label: t('dashboard.stat.records'), icon: <DescriptionIcon />, color: '#e17055', bg: '#fff0ed', path: '/records' },
                { label: t('dashboard.stat.prescriptions'), icon: <LocalPharmacyIcon />, color: '#a29bfe', bg: '#f3f0ff', path: `/doctor/${user?.id}/doctor-prescriptions` },
                { label: t('dashboard.dr.more'), icon: <MoreVertIcon />, color: '#636e72', bg: '#f5f6fa', path: '/settings' },
              ].map((action) => (
                <Box
                  key={action.label}
                  onClick={() => navigate(action.path)}
                  sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, cursor: 'pointer', minWidth: 64 }}
                >
                  <Box sx={{
                    width: 56, height: 56, borderRadius: '50%',
                    bgcolor: action.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: action.color,
                    transition: 'transform 0.18s, box-shadow 0.18s',
                    '&:hover': { transform: 'translateY(-4px)', boxShadow: `0 8px 24px ${action.bg}` },
                  }}>
                    {action.icon}
                  </Box>
                  <Typography variant="caption" fontWeight={600} color="text.secondary" textAlign="center" sx={{ fontSize: '0.68rem', lineHeight: 1.2 }}>
                    {action.label}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          {/* ── HEALTH TIPS + RECENT RECORDS ── */}
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid item xs={12} sm={6}>
              <Paper sx={{ p: 2.5, borderRadius: 3, height: '100%', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <Typography variant="subtitle1" fontWeight={700} color="#1a1a2e" mb={2}>{t('dashboard.tips.title')}</Typography>
                <Stack spacing={1.5}>
                  {[
                    { emoji: '💧', title: 'Stay Hydrated', desc: 'Encourage patients to drink 6–8 glasses of water daily.' },
                    { emoji: '🚶', title: 'Move Every Hour', desc: 'Brief stretching improves circulation during long shifts.' },
                    { emoji: '🥦', title: 'Balanced Nutrition', desc: 'A varied diet helps maintain energy levels and immunity.' },
                  ].map((tip) => (
                    <Box key={tip.title} sx={{ display: 'flex', gap: 1.5, p: 1.25, borderRadius: 2.5, bgcolor: '#f8f9fc', '&:hover': { bgcolor: '#f0eeff' }, transition: 'background 0.15s', cursor: 'default' }}>
                      <Box sx={{ fontSize: 24, lineHeight: 1, flexShrink: 0 }}>{tip.emoji}</Box>
                      <Box>
                        <Typography variant="body2" fontWeight={700} lineHeight={1.3}>{tip.title}</Typography>
                        <Typography variant="caption" color="text.secondary" lineHeight={1.4}>{tip.desc}</Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Paper sx={{ p: 2.5, borderRadius: 3, height: '100%', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="#1a1a2e">{t('dashboard.recentRecords')}</Typography>
                  <Button size="small" onClick={() => navigate('/records')} sx={{ textTransform: 'none', color: '#6c63ff', minWidth: 0, p: 0 }}>{t('dashboard.seeAll')}</Button>
                </Box>
                {records.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 3 }}>
                    <DescriptionIcon sx={{ fontSize: 36, color: '#c5bfff', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">{t('dashboard.noRecords')}</Typography>
                  </Box>
                ) : (
                  <Stack spacing={1.25}>
                    {[...records]
                      .sort((a, b) => new Date(b.visit_date || b.created_at || 0) - new Date(a.visit_date || a.created_at || 0))
                      .slice(0, 4)
                      .map((rec) => {
                        const patientName = patientNamesMap[rec.patient_id] || null;
                        const dateStr = rec.visit_date || rec.created_at;
                        const recLabel = rec.title || rec.diagnosis || rec.record_type || 'Medical Record';
                        return (
                          <Box
                            key={rec.id}
                            onClick={() => setSelectedRecord(rec)}
                            sx={{
                              display: 'flex', alignItems: 'center', gap: 1.5,
                              px: 1.25, py: 1, borderRadius: 2, cursor: 'pointer',
                              '&:hover': { bgcolor: '#f0eeff' },
                              transition: 'background 0.15s',
                            }}
                          >
                            <Box sx={{
                              width: 34, height: 34, borderRadius: '50%',
                              bgcolor: '#f0eeff', color: '#6c63ff',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              flexShrink: 0,
                            }}>
                              <DescriptionIcon sx={{ fontSize: 18 }} />
                            </Box>
                            <Box flex={1} minWidth={0}>
                              <Typography variant="body2" fontWeight={600} noWrap>{recLabel}</Typography>
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {patientName ? `${patientName}` : `Patient #${rec.patient_id}`}
                                {dateStr ? ` · ${format(parseISO(dateStr), 'dd MMM yyyy')}` : ''}
                              </Typography>
                            </Box>
                            <Chip
                              label={rec.record_type || rec.type || 'record'}
                              size="small"
                              sx={{ height: 18, fontSize: '0.6rem', bgcolor: '#f0eeff', color: '#6c63ff', flexShrink: 0 }}
                            />
                          </Box>
                        );
                      })}
                  </Stack>
                )}
              </Paper>
            </Grid>
          </Grid>

          {/* ── STAT CARDS ── */}
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            {statCards.map((s) => (
              <Grid item xs={6} sm={4} key={s.label}>
                <Paper sx={{ p: 2, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box sx={{ p: 1, borderRadius: 2, bgcolor: s.bg, color: s.color, display: 'flex' }}>
                      {s.icon}
                    </Box>
                    <Chip
                      size="small"
                      icon={s.up ? <TrendingUpIcon style={{ fontSize: 12 }} /> : <TrendingDownIcon style={{ fontSize: 12 }} />}
                      label={s.trend}
                      sx={{ fontSize: '0.65rem', height: 20, bgcolor: s.up ? '#e8faf5' : '#fff0ed', color: s.up ? '#00b894' : '#e17055', fontWeight: 600, '& .MuiChip-icon': { color: 'inherit' } }}
                    />
                  </Box>
                  <Typography variant="h5" fontWeight={800} sx={{ mt: 1.5, color: '#1a1a2e' }}>
                    {s.value >= 1000 ? `${(s.value / 1000).toFixed(1)}K` : s.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" fontWeight={500}>{s.label}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* ── DATE CAROUSEL ── */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} color="#1a1a2e">{t('dashboard.upcomingAppts')}</Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none', color: '#6c63ff' }}>
                {format(today, 'MMMM yyyy')}
              </Button>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, mb: 1 }}>
              {calDays.map((day, i) => {
                const isSel = format(day, 'yyyy-MM-dd') === format(selectedDay, 'yyyy-MM-dd');
                const isT = isToday(day);
                const hasAppt = hasApptOnDay(day);
                return (
                  <Box
                    key={i}
                    onClick={() => setSelectedDay(day)}
                    sx={{
                      minWidth: 48, textAlign: 'center', py: 1, px: 0.5, cursor: 'pointer',
                      borderRadius: 3,
                      bgcolor: isSel ? '#6c63ff' : 'transparent',
                      color: isSel ? 'white' : isT ? '#6c63ff' : 'text.secondary',
                      border: isT && !isSel ? '1.5px solid #6c63ff' : '1.5px solid transparent',
                      transition: 'all 0.15s',
                      '&:hover': { bgcolor: isSel ? '#6c63ff' : '#f0eeff' },
                    }}
                  >
                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 600 }}>{format(day, 'EEE').toUpperCase()}</Typography>
                    <Typography sx={{ fontSize: '1rem', fontWeight: 700, mt: 0.25 }}>{format(day, 'd')}</Typography>
                    {hasAppt && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 0.5 }}>
                        <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: isSel ? 'rgba(255,255,255,0.8)' : '#6c63ff' }} />
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Paper>

          {/* ── SCHEDULE TABLE ── */}
          <Paper sx={{ p: 2.5, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} color="#1a1a2e">
                {searchQuery.trim() ? `Results for "${searchQuery}"` : t('dashboard.scheduleList')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" startIcon={<FilterListIcon />} variant="outlined" sx={{ textTransform: 'none', borderRadius: 2, borderColor: '#e0e0e0', color: 'text.secondary' }}>
                  {t('common.filter')}
                </Button>
                <Button size="small" startIcon={<AddIcon />} variant="contained" onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a52d5' } }}>
                  {t('dashboard.addNew')}
                </Button>
              </Box>
            </Box>

            {filteredSchedule.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                {searchQuery.trim()
                  ? `No patients match "${searchQuery}"`
                  : `No scheduled appointments for ${format(selectedDay, 'dd MMM yyyy')}`}
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', fontSize: '0.78rem', borderBottom: '2px solid #f0f0f0' } }}>
                    <TableCell>{t('dashboard.col.apptType')}</TableCell>
                    <TableCell>{t('roles.patient')}</TableCell>
                    <TableCell>{t('dashboard.next.datetime')}</TableCell>
                    <TableCell>{t('dashboard.next.type')}</TableCell>
                    <TableCell>{t('dashboard.next.booking')}</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredSchedule.slice(0, 8).map((appt) => {
                    const d = appt.appointment_date || appt.scheduled_date || appt.date;
                    const isVideo = (appt.type || '').toLowerCase().includes('video') || (appt.type || '').toLowerCase().includes('virtual');
                    return (
                      <TableRow key={appt.id} sx={{ '&:hover': { bgcolor: '#fafafa' }, '& td': { borderBottom: '1px solid #f5f5f5', py: 1.25 } }}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: typeColor(appt.type), flexShrink: 0 }} />
                            <Typography variant="body2" fontWeight={500}>{appt.type || t('dashboard.defaultType')}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar
                              src={appt.patient_avatar_url || undefined}
                              sx={{ width: 28, height: 28, fontSize: 11, bgcolor: '#e8eaf6', color: '#6c63ff', flexShrink: 0 }}
                            >
                              {!appt.patient_avatar_url && (appt.patient_display_name || appt.patientName || 'P').charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" fontWeight={500} noWrap sx={{ maxWidth: 130 }}>
                              {appt.patient_display_name || appt.patientName || `Patient #${appt.patient_id}`}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" noWrap>
                            {d ? format(parseISO(d), 'dd MMM, h:mm a') : 'TBD'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            {isVideo
                              ? <VideocamIcon sx={{ fontSize: 18, color: '#6c63ff' }} />
                              : <PhoneIcon sx={{ fontSize: 18, color: '#00b894' }} />}
                            <Chip
                              label={appt.status || 'scheduled'}
                              size="small"
                              sx={{
                                height: 20, fontSize: '0.62rem',
                                bgcolor: appt.status === 'cancelled' ? '#fff0ed' : appt.status === 'served' || appt.status === 'completed' ? '#e8faf5' : '#f0eeff',
                                color: appt.status === 'cancelled' ? '#e17055' : appt.status === 'served' || appt.status === 'completed' ? '#00b894' : '#6c63ff',
                              }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          {(appt.appointment_source === 'careplan' || appt.care_plan_id) ? (
                            <Chip
                              label={`Care Plan: ${appt.care_plan_name || '#' + appt.care_plan_id}`}
                              size="small"
                              sx={{ height: 20, fontSize: '0.62rem', bgcolor: '#f0eeff', color: '#6c63ff', fontWeight: 600 }}
                            />
                          ) : (appt.appointment_source === 'department' || appt.department_id) ? (
                            <Typography variant="caption" sx={{ fontSize: '0.72rem', color: '#0984e3', fontWeight: 600, lineHeight: 1.4 }}>
                              {[appt.hospital_name, appt.department_name].filter(Boolean).join(' › ') || '—'}
                            </Typography>
                          ) : (
                            <Chip
                              label={t('dashboard.bookingType.individual')}
                              size="small"
                              sx={{ height: 20, fontSize: '0.62rem', bgcolor: '#e8faf5', color: '#00b894', fontWeight: 600 }}
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            {(() => {
                              const isServed = ['served', 'completed', 'discharged'].includes((appt.status || '').toLowerCase());
                              return isServed ? (
                                <Tooltip title={t('dashboard.tooltip.completed')}>
                                  <span>
                                    <IconButton size="small" disabled sx={{ color: '#c0c0c0' }}>
                                      <ChatIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              ) : (
                                <Tooltip title={t('dashboard.tooltip.chatPatient')}>
                                  <IconButton size="small" onClick={() => setChatAppt(appt)} sx={{ color: unreadCounts[appt.id] ? '#e17055' : '#6c63ff' }}>
                                    <Badge badgeContent={unreadCounts[appt.id] || 0} color="error" max={9}
                                      sx={{ '& .MuiBadge-badge': { fontSize: '0.55rem', minWidth: 14, height: 14 } }}>
                                      <ChatIcon fontSize="small" />
                                    </Badge>
                                  </IconButton>
                                </Tooltip>
                              );
                            })()}
                            <IconButton size="small"><MoreVertIcon fontSize="small" /></IconButton>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Grid>

        {/* ── RIGHT PANEL ── */}
        <Grid item xs={12} md={3.5}>

          {/* Search Patients */}
          <Paper sx={{ p: 2, borderRadius: 3, mb: 2, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Typography variant="subtitle2" fontWeight={700} color="#1a1a2e" mb={1.5}>{t('dashboard.searchPatients')}</Typography>
            <TextField
              fullWidth
              placeholder={t('dashboard.searchPh')}
              size="small"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ '& fieldset': { borderRadius: 3 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
            />
            {/* Patient search results */}
            {searchQuery.trim() && (
              <Box mt={1.5}>
                {patientSearchResults.length === 0 ? (
                  <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>
                    No patients found matching "{searchQuery}"
                  </Typography>
                ) : (
                  <Stack spacing={0.75}>
                    {patientSearchResults.map((a) => {
                      const status = (a.status || '').toLowerCase();
                      const isServed = ['served', 'completed', 'discharged'].includes(status);
                      const d = a.appointment_date || a.scheduled_date || a.date;
                      return (
                        <Box
                          key={`${a.patient_id}-${a.id}`}
                          sx={{
                            display: 'flex', alignItems: 'center', gap: 1,
                            p: 1, borderRadius: 2,
                            bgcolor: '#f8f8fc',
                            border: '1px solid #efefef',
                            '&:hover': { bgcolor: '#f0eeff', borderColor: '#c5bfff' },
                            cursor: 'default',
                          }}
                        >
                          <Avatar
                            src={a.patient_avatar_url || undefined}
                            sx={{ width: 30, height: 30, bgcolor: '#e8eaf6', color: '#6c63ff', fontSize: 12, flexShrink: 0 }}
                          >
                            {!a.patient_avatar_url && (a.patient_display_name || a.patientName || 'P').charAt(0).toUpperCase()}
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {a.patient_display_name || a.patientName || `Patient #${a.patient_id}`}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap>
                              {d ? format(parseISO(d), 'dd MMM yyyy') : 'No date'}
                            </Typography>
                          </Box>
                          <Chip
                            label={isServed ? 'Served' : a.status || 'scheduled'}
                            size="small"
                            sx={{
                              height: 18, fontSize: '0.58rem', flexShrink: 0,
                              bgcolor: isServed ? '#e8faf5' : '#f0eeff',
                              color: isServed ? '#00b894' : '#6c63ff',
                            }}
                          />
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </Box>
            )}
          </Paper>

          {/* Quick Services specialty grid */}
          <Paper sx={{ p: 2, borderRadius: 3, mb: 2, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Typography variant="subtitle2" fontWeight={700} color="#1a1a2e" mb={1.5}>{t('dashboard.quickServices')}</Typography>
            <Grid container spacing={1}>
              {quickServicesWithDept.map((svc) => {
                const mapped = svc.matchedMappings.length > 0;
                return (
                <Grid item xs={4} key={svc.label}>
                  <Box
                    onClick={() => {
                      const params = new URLSearchParams({ specialization: svc.full || svc.label });
                      if (!mapped) {
                        params.set('unmapped', 'true');
                      } else {
                        const first = svc.matchedMappings[0];
                        // Filter by hospital — reliable since hospital_id is always set
                        if (first.hospitalId) params.set('hospitalId', String(first.hospitalId));
                        if (first.hospitalName) params.set('hospitalName', first.hospitalName);
                        // Dept names are context only (for banner display)
                        const deptNames = [...new Set(svc.matchedMappings.map((m) => m.deptName))].join(', ');
                        if (deptNames) params.set('deptNames', deptNames);
                      }
                      navigate(`/providers?${params.toString()}`);
                    }}
                    sx={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      py: 1.25, px: 0.5, borderRadius: 2.5,
                      bgcolor: mapped ? 'white' : '#fafafa',
                      cursor: 'pointer',
                      border: `1px solid ${mapped ? '#f0f0f0' : '#e8e8e8'}`,
                      gap: 0.5,
                      opacity: mapped ? 1 : 0.55,
                      '&:hover': { bgcolor: '#f0eeff', borderColor: '#c5bfff', opacity: 1 },
                      transition: 'all 0.15s',
                    }}
                  >
                    <Box sx={{ color: mapped ? svc.color : '#aaa' }}>{svc.icon}</Box>
                    <Typography sx={{ fontSize: '0.6rem', fontWeight: 600, color: mapped ? '#444' : '#aaa', textAlign: 'center', lineHeight: 1.2 }}>
                      {svc.label}
                    </Typography>
                  </Box>
                </Grid>
                );
              })}
            </Grid>
          </Paper>

          {/* Appointment Requests queue */}
          <Paper sx={{ p: 2.5, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#1a1a2e">{t('dashboard.apptRequests')}</Typography>
                {pendingRequests.length > 0 && (
                  <Chip label={`${pendingRequests.length} new`} size="small"
                    sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#fff0ed', color: '#e17055', fontWeight: 700 }} />
                )}
              </Box>
              <Button size="small" onClick={() => navigate(`/doctor/${user?.id}/appointments`)} sx={{ textTransform: 'none', color: '#6c63ff', fontWeight: 600 }}>
                {t('dashboard.seeAll')}
              </Button>
            </Box>

            {filteredRequests.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <CheckCircleIcon sx={{ fontSize: 36, color: '#00b894', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  {searchQuery.trim() ? `No requests match "${searchQuery}"` : t('dashboard.allCaughtUp')}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {filteredRequests.map((req, idx) => {
                  const d = req.appointment_date || req.scheduled_date || req.date;
                  const isProcessing = processingId === req.id;
                  return (
                    <Box key={req.id} sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #ede9ff', bgcolor: '#faf9ff' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Box sx={{
                          width: 28, height: 28, borderRadius: '50%', bgcolor: '#6c63ff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0,
                        }}>
                          #{idx + 1}
                        </Box>
                        <Box flex={1} minWidth={0}>
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {req.patient_display_name || req.patientName || `Patient #${req.patient_id}`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block" noWrap>
                            {d ? format(parseISO(d), 'dd MMM, h:mm a') : 'TBD'}{req.type ? ` · ${req.type}` : ''}
                          </Typography>
                        </Box>
                        <Tooltip title={t('dashboard.tooltip.chatPatient')}>
                          <IconButton size="small" onClick={() => setChatAppt(req)} sx={{ color: unreadCounts[req.id] ? '#e17055' : '#6c63ff', flexShrink: 0 }}>
                            <Badge badgeContent={unreadCounts[req.id] || 0} color="error" max={9}
                              sx={{ '& .MuiBadge-badge': { fontSize: '0.55rem', minWidth: 14, height: 14 } }}>
                              <ChatIcon fontSize="small" />
                            </Badge>
                          </IconButton>
                        </Tooltip>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 0.75 }}>
                        <Button size="small" variant="outlined" disabled={isProcessing}
                          onClick={() => handleRequest(req.id, 'reject')}
                          sx={{ flex: 1, textTransform: 'none', borderRadius: 2, borderColor: '#e0e0e0', color: '#e17055', fontSize: '0.7rem', '&:hover': { borderColor: '#e17055', bgcolor: '#fff0ed' } }}>
                          {t('dashboard.reject')}
                        </Button>
                        <Button size="small" variant="outlined" disabled={isProcessing}
                          onClick={() => { setProposeApptId(req.id); setProposeDialogOpen(true); }}
                          sx={{ flex: 1, textTransform: 'none', borderRadius: 2, borderColor: '#6c63ff', color: '#6c63ff', fontSize: '0.7rem', '&:hover': { bgcolor: '#f0eeff' } }}>
                          {t('dashboard.reschedule')}
                        </Button>
                        <Button size="small" variant="contained" disabled={isProcessing}
                          onClick={() => handleRequest(req.id, 'accept')}
                          sx={{ flex: 1, textTransform: 'none', borderRadius: 2, bgcolor: '#6c63ff', fontSize: '0.7rem', '&:hover': { bgcolor: '#5a52d5' } }}>
                          {isProcessing ? <CircularProgress size={14} sx={{ color: 'white' }} /> : t('dashboard.accept')}
                        </Button>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* ── Appointment Chat drawer ── */}
      <AppointmentChat
        open={Boolean(chatAppt)}
        onClose={() => setChatAppt(null)}
        appointment={chatAppt}
        currentUser={{ id: user?.id, role: 'doctor', firstName: user?.firstName, lastName: user?.lastName }}
        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}
      />

      {/* ── Propose New Time dialog ── */}
      <Dialog open={proposeDialogOpen} onClose={() => setProposeDialogOpen(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>{t('dashboard.propose.title')}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: 0.5 }}>
            Suggest an alternative date &amp; time to the patient.
          </Typography>
          <TextField
            fullWidth label={t('dashboard.propose.dateTime')} type="datetime-local"
            value={proposeTime}
            onChange={(e) => setProposeTime(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth label={t('dashboard.propose.note')} multiline rows={2}
            value={proposeNote}
            onChange={(e) => setProposeNote(e.target.value)}
            placeholder={t('dashboard.propose.ph')}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setProposeDialogOpen(false)} sx={{ textTransform: 'none' }}>{t('common.cancel')}</Button>
          <Button
            variant="contained" onClick={handlePropose} disabled={!proposeTime || proposing}
            sx={{ textTransform: 'none', bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a52d5' } }}
          >
            {proposing ? <CircularProgress size={16} sx={{ color: 'white' }} /> : t('dashboard.propose.send')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Record Detail Dialog ── */}
      <Dialog
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        {selectedRecord && (() => {
          const rec = selectedRecord;
          const patientName = patientNamesMap[rec.patient_id] || `Patient #${rec.patient_id}`;
          const dateStr = rec.visit_date || rec.created_at;
          const meds = rec.medications
            ? (Array.isArray(rec.medications) ? rec.medications : [rec.medications])
            : [];
          return (
            <>
              <DialogTitle sx={{ fontWeight: 700, pb: 0.5, borderBottom: '1px solid #f0f0f0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: '#f0eeff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6c63ff', flexShrink: 0 }}>
                    <DescriptionIcon />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                      {rec.title || rec.diagnosis || rec.record_type || t('dashboard.defaultRecordTitle')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {patientName}{dateStr ? ` · ${format(parseISO(dateStr), 'dd MMM yyyy')}` : ''}
                    </Typography>
                  </Box>
                </Box>
              </DialogTitle>
              <DialogContent sx={{ pt: 2 }}>
                <Stack spacing={2}>
                  {/* Type + Status row */}
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip label={rec.record_type || 'record'} size="small" sx={{ bgcolor: '#f0eeff', color: '#6c63ff', fontWeight: 600 }} />
                    {rec.appointment_id && (
                      <Chip label={`Appt #${rec.appointment_id}`} size="small" sx={{ bgcolor: '#f8f9fc', color: '#636e72' }} />
                    )}
                  </Box>

                  {/* Diagnosis */}
                  {rec.diagnosis && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>{t('dashboard.rec.diagnosis')}</Typography>
                      <Typography variant="body2" sx={{ mt: 0.5, p: 1.25, bgcolor: '#faf9ff', borderRadius: 2, border: '1px solid #ede9ff' }}>
                        {rec.diagnosis}
                      </Typography>
                    </Box>
                  )}

                  {/* Description / Notes */}
                  {rec.description && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>{t('dashboard.rec.notes')}</Typography>
                      <Typography variant="body2" sx={{ mt: 0.5, p: 1.25, bgcolor: '#f8f9fc', borderRadius: 2, border: '1px solid #f0f0f0', whiteSpace: 'pre-wrap' }}>
                        {rec.description}
                      </Typography>
                    </Box>
                  )}

                  {/* Medications */}
                  {meds.length > 0 && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>{t('dashboard.rec.medications')}</Typography>
                      <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                        {meds.map((m, i) => (
                          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.25, py: 0.75, bgcolor: '#e8faf5', borderRadius: 2 }}>
                            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#00b894', flexShrink: 0 }} />
                            <Typography variant="body2">{typeof m === 'object' ? (m.name || JSON.stringify(m)) : m}</Typography>
                          </Box>
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {/* Vitals summary */}
                  {rec.vitals && rec.vitals.length > 0 && (() => {
                    const v = rec.vitals[0];
                    return (
                      <Box>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>{t('dashboard.rec.vitals')}</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                          {v.bp    && <Chip size="small" label={`BP: ${v.bp}`}     sx={{ bgcolor: '#ffeaa7', color: '#636e72' }} />}
                          {v.hr    && <Chip size="small" label={`HR: ${v.hr}`}     sx={{ bgcolor: '#ffeaa7', color: '#636e72' }} />}
                          {v.temp  && <Chip size="small" label={`Temp: ${v.temp}`} sx={{ bgcolor: '#ffeaa7', color: '#636e72' }} />}
                          {v.spo2  && <Chip size="small" label={`SpO2: ${v.spo2}`} sx={{ bgcolor: '#ffeaa7', color: '#636e72' }} />}
                          {v.weight && <Chip size="small" label={`Wt: ${v.weight}`} sx={{ bgcolor: '#ffeaa7', color: '#636e72' }} />}
                        </Box>
                      </Box>
                    );
                  })()}
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid #f0f0f0' }}>
                <Button onClick={() => setSelectedRecord(null)} sx={{ textTransform: 'none' }}>{t('common.close')}</Button>
                <Button
                  variant="contained"
                  onClick={() => { setSelectedRecord(null); navigate('/records'); }}
                  sx={{ textTransform: 'none', bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a52d5' } }}
                >
                  {t('dashboard.rec.seeAll')}
                </Button>
              </DialogActions>
            </>
          );
        })()}
      </Dialog>
    </Box>
  );
};
// ─────────────────────────────────────────────────────────────────────────────

// ─── Patient-only dashboard ────────────────────────────────────────────────
const PatientDashboard = ({ user }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [records, setRecords] = useState([]);
  const [providers, setProviders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportTab, setReportTab] = useState(0);
  const [analyticsTab, setAnalyticsTab] = useState(0);
  const [bookOpen, setBookOpen] = useState(false);
  const [patientProcessingId, setPatientProcessingId] = useState(null);
  const [chatAppt, setChatAppt] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [uploadDocOpen, setUploadDocOpen] = useState(false);

  const fetchUnreadCounts = async () => {
    try {
      const res = await api.get('/messages/unread-counts');
      setUnreadCounts(res.data?.counts || {});
    } catch (_) {}
  };

  useEffect(() => {
    loadAllData();
    fetchUnreadCounts();
    const unreadIv = setInterval(fetchUnreadCounts, 10000);
    return () => clearInterval(unreadIv);
  }, []);

  const handlePatientRespond = async (apptId, accept) => {
    setPatientProcessingId(apptId);
    try {
      await api.patch(`/appointments/${apptId}/status`, { status: accept ? 'scheduled' : 'cancelled' });
      await loadAllData();
    } catch (e) {
      console.error('Failed to respond to proposal', e);
    } finally {
      setPatientProcessingId(null);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    const [apptRes, recRes, provRes, billRes, enrRes] = await Promise.allSettled([
      api.get('/appointments', { params: { patientId: user?.id } }),
      api.get('/medical-records', { params: { patientId: user?.id } }),
      api.get('/providers', { params: { type: 'doctor' } }),
      api.get('/billing/transactions', { params: { userId: user?.id } }),
      api.get('/care-plans/my/enrollments'),
    ]);
    if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data?.appointments || []);
    if (recRes.status === 'fulfilled') setRecords(recRes.value.data?.records || []);
    if (provRes.status === 'fulfilled') setProviders(provRes.value.data?.providers || []);
    if (billRes.status === 'fulfilled') setTransactions(billRes.value.data?.transactions || []);
    if (enrRes.status === 'fulfilled') setEnrollments(Array.isArray(enrRes.value.data) ? enrRes.value.data : []);
    setLoading(false);
  };

  // Vitals from most recent record that actually has vitals
  const latestVitals = records.find((r) => r.vitals?.length > 0)?.vitals[0] || null;
  const hr = latestVitals?.hr || null;
  const bpValue = latestVitals?.bp || null;
  const spo2 = latestVitals?.spo2 || null;
  const temp = latestVitals?.temp || null;
  const weight = latestVitals?.weight || null;
  const height = latestVitals?.height || null;
  const bmi = weight && height ? (weight / Math.pow(height / 100, 2)).toFixed(1) : null;

  // Proposed reschedule requests from doctor
  const proposedAppts = appointments.filter((a) => (a.status || '').toLowerCase() === 'proposed');

  // Appointment splits
  const upcomingAppts = appointments
    .filter((a) => {
      const d = a.appointment_date || a.scheduled_date || a.date;
      if (!d) return false;
      try { return isFuture(parseISO(d)) || isToday(parseISO(d)); } catch { return false; }
    })
    .slice(0, 3);

  const pastAppts = appointments
    .filter((a) => ['served', 'completed', 'discharged', 'cancelled', 'no-show'].includes((a.status || '').toLowerCase()))
    .sort((a, b) => {
      const da = a.appointment_date || a.scheduled_date || a.date || '';
      const db = b.appointment_date || b.scheduled_date || b.date || '';
      return new Date(db) - new Date(da);
    })
    .slice(0, 3);

  // Week calendar – Mon-Sun of current week
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const hasApptOnDay = (day) =>
    appointments.some((a) => {
      const d = a.appointment_date || a.scheduled_date || a.date;
      if (!d) return false;
      try { return format(parseISO(d), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'); } catch { return false; }
    });

  // Top doctors for favourites
  const topProviders = [...providers]
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 4);

  const lastVisit = records.length > 0 ? records[0]?.created_at || records[0]?.date : null;
  const healthScore = 85;
  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'P';
  const avatarSrc = user?.avatarUrl || null;

  const vitalsMetrics = [
    { label: 'Heart Rate',      value: hr     ? `${hr} Bpm`      : '— Bpm',   icon: <MonitorHeartIcon />, color: '#e91e63', bg: '#fce4ec' },
    { label: 'Body Temp',       value: temp   ? `${temp}°C`      : '—°C',     icon: <ThermostatIcon />,   color: '#ff5722', bg: '#fbe9e7' },
    { label: 'Glucose',         value: '70-90 mg/dL',                          icon: <WaterDropIcon />,    color: '#2196f3', bg: '#e3f2fd' },
    { label: 'SpO2',            value: spo2   ? `${spo2}%`       : '—%',      icon: <AirIcon />,          color: '#00bcd4', bg: '#e0f7fa' },
    { label: 'Blood Pressure',  value: bpValue || '—',                         icon: <MonitorHeartIcon />, color: '#9c27b0', bg: '#f3e5f5' },
    { label: 'BMI',             value: bmi    ? `${bmi} kg/m²`   : '—',       icon: <ScaleIcon />,        color: '#4caf50', bg: '#e8f5e9' },
  ];

  // Sample bar heights for analytics chart (relative %)
  const barHeights = {
    0: [60, 75, 55, 80, 65, 70, 50], // Heart Rate
    1: [65, 70, 80, 60, 75, 55, 68], // Blood Pressure
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 1, md: 2 } }}>
      {bookOpen && (
        <BookAppointmentDialog
          open={bookOpen}
          patientId={user?.id}
          onClose={() => setBookOpen(false)}
          onBooked={() => { setBookOpen(false); loadAllData(); }}
        />
      )}
      <UploadDocDialog
        open={uploadDocOpen}
        patientId={user?.id}
        onClose={() => setUploadDocOpen(false)}
        onSuccess={() => {}}
      />
      <AppointmentChat
        open={Boolean(chatAppt)}
        onClose={() => setChatAppt(null)}
        appointment={chatAppt}
        currentUser={{ id: user?.id, role: 'patient', firstName: user?.firstName, lastName: user?.lastName }}
        onUnreadCleared={(apptId) => setUnreadCounts((prev) => ({ ...prev, [apptId]: 0 }))}
      />

      <Grid container spacing={2.5}>
        {/* ── LEFT SIDEBAR ── */}
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2.5, borderRadius: 3, textAlign: 'center', mb: 2 }}>
            <Avatar src={avatarSrc || undefined} sx={{ width: 80, height: 80, bgcolor: 'primary.main', fontSize: 28, mx: 'auto', mb: 1.5 }}>
              {!avatarSrc && initials}
            </Avatar>
            <Typography variant="h6" fontWeight={700}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              Patient ID #{user?.id}
            </Typography>
            <Chip label={t('roles.patient')} size="small" color="primary" variant="outlined" sx={{ mb: 1.5 }} />
            <Divider sx={{ my: 1.5 }} />
            <Stack spacing={0.25} alignItems="stretch">
              {[
                { icon: <EventIcon fontSize="small" />,          label: t('dashboard.pt.myAppts'),     path: '/appointments'    },
                { icon: <FavoriteBorderIcon fontSize="small" />, label: t('dashboard.pt.favourites'),  path: '/providers'       },
                { icon: <DescriptionIcon fontSize="small" />,    label: t('dashboard.pt.medRecords'),  path: '/records'         },
                { icon: <ScienceIcon fontSize="small" />,        label: t('dashboard.pt.labTests'),    path: '/lab-consent'     },
                { icon: <PaymentIcon fontSize="small" />,        label: t('dashboard.pt.invoices'),    path: '/billing'         },
                { icon: <MonitorHeartIcon fontSize="small" />,   label: t('dashboard.pt.vitals'),      path: '/vitals'          },
                { icon: <LocalPharmacyIcon fontSize="small" />,  label: t('dashboard.pt.prescriptions'), path: '/prescriptions'   },
                { icon: <CardMembershipIcon fontSize="small" />, label: t('dashboard.pt.carePlans'),   path: `/patient/${user.id}/careplan` },
              ].map((item) => (
                <Button
                  key={item.label}
                  startIcon={item.icon}
                  onClick={() => navigate(item.path)}
                  fullWidth
                  sx={{
                    justifyContent: 'flex-start',
                    color: 'text.secondary',
                    textTransform: 'none',
                    borderRadius: 2,
                    '&:hover': { bgcolor: 'primary.light', color: 'primary.main' },
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            <Button
              fullWidth
              variant="outlined"
              color="primary"
              startIcon={<CloudUploadIcon />}
              onClick={() => setUploadDocOpen(true)}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              {t('dashboard.pt.uploadDoc')}
            </Button>
          </Paper>
        </Grid>

        {/* ── CENTER COLUMN ── */}
        <Grid item xs={12} md={6}>
          {/* Book button */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2, gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="error"
              startIcon={<AirportShuttleIcon />}
              onClick={() => navigate('/emergency-flow')}
              sx={{
                borderRadius: 2, fontWeight: 700, bgcolor: '#C62828',
                '&:hover': { bgcolor: '#B71C1C' },
                animation: 'emergencePulse 2s ease-in-out infinite',
                '@keyframes emergencePulse': {
                  '0%, 100%': { boxShadow: '0 0 0 0 rgba(198,40,40,0.4)' },
                  '50%':       { boxShadow: '0 0 0 8px rgba(198,40,40,0)' },
                },
              }}
            >
              🚨 {t('dashboard.pt.emergency')}
            </Button>
            <Button
              variant="contained"
              startIcon={<CalendarTodayIcon />}
              onClick={() => setBookOpen(true)}
              sx={{ borderRadius: 3, fontWeight: 600, textTransform: 'none', px: 3 }}
            >
              {t('dashboard.pt.bookAppt')}
            </Button>
          </Box>

          {/* Health Records */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>{t('dashboard.pt.healthRecords')}</Typography>
            <Grid container spacing={1.5}>
              {vitalsMetrics.map((m) => (
                <Grid item xs={6} sm={4} key={m.label}>
                  <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: m.bg }}>
                    <Box sx={{ color: m.color, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                      {m.icon}
                      <Typography variant="caption" fontWeight={600} color="text.secondary">{m.label}</Typography>
                    </Box>
                    <Typography variant="h6" fontWeight={700} sx={{ color: m.color }}>{m.value}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            {/* Overall Report */}
            <Box sx={{ mt: 2, p: 2, borderRadius: 2.5, bgcolor: '#f0f4ff', display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                <CircularProgress variant="determinate" value={healthScore} size={72} thickness={6} sx={{ color: 'primary.main' }} />
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="caption" fontWeight={700} color="primary">{healthScore}%</Typography>
                </Box>
              </Box>
              <Box flex={1}>
                <Typography variant="subtitle2" fontWeight={700}>{t('dashboard.pt.overallReport')}</Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {lastVisit ? `Last visit: ${format(parseISO(lastVisit), 'dd MMM yyyy')}` : 'No visits yet'}
                </Typography>
                <Typography variant="caption" color="success.main" fontWeight={600}>
                  Your health is {healthScore}% Normal
                </Typography>
              </Box>
              <Button variant="outlined" size="small" onClick={() => navigate('/records')} sx={{ borderRadius: 2, textTransform: 'none', flexShrink: 0 }}>
                View Details
              </Button>
            </Box>
          </Paper>

          {/* Doctor Proposed Reschedule Requests */}
          {proposedAppts.length > 0 && (
            <Paper sx={{ p: 2, borderRadius: 3, mb: 2.5, border: '1.5px solid #1976d2', bgcolor: '#e3f2fd' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <CalendarTodayIcon sx={{ color: '#1976d2', fontSize: 20 }} />
                <Typography variant="subtitle1" fontWeight={700} color="#1976d2">
                  Doctor Proposed New Time{proposedAppts.length > 1 ? `s (${proposedAppts.length})` : ''}
                </Typography>
              </Box>
              <Stack spacing={1.5}>
                {proposedAppts.map((appt) => {
                  const proposed = appt.proposed_time;
                  const isProcessing = patientProcessingId === appt.id;
                  return (
                    <Box key={appt.id} sx={{ bgcolor: 'white', borderRadius: 2.5, p: 1.5, border: '1px solid #bbdefb' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                        <Avatar sx={{ width: 36, height: 36, bgcolor: '#e3f2fd', color: '#1976d2', fontSize: 13 }}>
                          <LocalHospitalIcon fontSize="small" />
                        </Avatar>
                        <Box minWidth={0} flex={1}>
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {appt.doctor_name || appt.doctorName || 'Your Doctor'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Type: {appt.type || 'Consultation'}
                          </Typography>
                        </Box>
                      </Box>
                      {proposed && (
                        <Box sx={{ mb: 0.75, px: 0.5 }}>
                          <Typography variant="caption" color="#1976d2" fontWeight={600}>
                            Proposed: {format(parseISO(proposed), 'dd MMM yyyy, h:mm a')}
                          </Typography>
                          {appt.proposed_note && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Note: {appt.proposed_note}
                            </Typography>
                          )}
                        </Box>
                      )}
                      <Box sx={{ display: 'flex', gap: 0.75 }}>
                        <Button
                          size="small" variant="outlined" color="error"
                          disabled={isProcessing}
                          onClick={() => handlePatientRespond(appt.id, false)}
                          sx={{ flex: 1, textTransform: 'none', borderRadius: 2, fontSize: '0.72rem' }}
                        >
                          Decline
                        </Button>
                        <Button
                          size="small" variant="contained"
                          disabled={isProcessing}
                          onClick={() => handlePatientRespond(appt.id, true)}
                          sx={{ flex: 1, textTransform: 'none', borderRadius: 2, bgcolor: '#1976d2', fontSize: '0.72rem' }}
                        >
                          {isProcessing ? <CircularProgress size={14} sx={{ color: 'white' }} /> : 'Accept'}
                        </Button>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            </Paper>
          )}

          {/* Appointments */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight={700}>{t('appt.title')}</Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/appointments')} sx={{ textTransform: 'none' }}>
                View All
              </Button>
            </Box>

            {/* Active Care Plan Enrollments */}
            {enrollments.filter((e) => (e.status || 'pending') !== 'cancelled').length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ mb: 1, display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Care Plan Subscriptions
                </Typography>
                <Stack spacing={1}>
                  {enrollments.filter((e) => (e.status || 'pending') !== 'cancelled').map((enr) => (
                    <Box
                      key={`enr-${enr.id}`}
                      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 2.5, bgcolor: '#f0eeff', border: '1px solid #d0c4ff', cursor: 'pointer' }}
                      onClick={() => navigate(`/patient/${user.id}/careplan`)}
                    >
                      <Avatar sx={{ bgcolor: '#6c63ff', color: 'white', width: 40, height: 40 }}>
                        <CardMembershipIcon fontSize="small" />
                      </Avatar>
                      <Box flex={1} minWidth={0}>
                        <Typography variant="subtitle2" fontWeight={700} noWrap>{enr.plan_name}</Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Care Plan &middot; {enr.tier ? enr.tier.charAt(0).toUpperCase() + enr.tier.slice(1) : ''} Tier
                        </Typography>
                        <Typography variant="caption" color="primary" fontWeight={600}>
                          Enrolled {enr.enrolled_at ? format(parseISO(enr.enrolled_at), 'dd MMM yyyy') : ''}
                        </Typography>
                      </Box>
                      <Chip
                        label={enr.status || 'pending'}
                        size="small"
                        sx={{
                          height: 18, fontSize: '0.62rem', fontWeight: 700,
                          bgcolor: enr.status === 'active' ? '#e8f5e9' : '#fff8e1',
                          color: enr.status === 'active' ? '#2e7d32' : '#f59e0b',
                        }}
                      />
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
              </Box>
            )}

            {/* Week calendar */}
            <Box sx={{ display: 'flex', gap: 0.75, mb: 2.5, overflowX: 'auto', pb: 0.5 }}>
              {weekDays.map((day, i) => {
                const isT = isToday(day);
                const hasAppt = hasApptOnDay(day);
                return (
                  <Box
                    key={i}
                    onClick={() => navigate('/appointments')}
                    sx={{
                      flex: '1 0 40px',
                      minWidth: 40,
                      textAlign: 'center',
                      p: 1,
                      borderRadius: 2.5,
                      bgcolor: isT ? 'primary.main' : hasAppt ? '#e3f2fd' : 'grey.100',
                      color: isT ? 'white' : hasAppt ? 'primary.main' : 'text.secondary',
                      cursor: 'pointer',
                      '&:hover': { opacity: 0.8, transform: 'scale(1.05)', transition: 'all 0.15s' },
                    }}
                  >
                    <Typography variant="caption" display="block" fontWeight={600}>{format(day, 'EEE')}</Typography>
                    <Typography variant="body2" fontWeight={700}>{format(day, 'd')}</Typography>
                    {hasAppt && (
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: isT ? 'white' : 'primary.main', mx: 'auto', mt: 0.5 }} />
                    )}
                  </Box>
                );
              })}
            </Box>

            {/* Upcoming cards */}
            {upcomingAppts.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>{t('dashboard.pt.noAppts')}</Typography>
            ) : (
              <Stack spacing={1.5}>
                {upcomingAppts.map((appt) => {
                  const apptDate = appt.appointment_date || appt.scheduled_date || appt.date;
                  const st = (appt.status || '').toLowerCase();
                  const filterParam = st === 'cancelled' ? 'cancelled' : ['served','completed','discharged','no-show'].includes(st) ? 'served' : 'upcoming';
                  const chipColor = st === 'scheduled' || st === 'confirmed' ? { bg: '#e8f5e9', color: '#2e7d32' }
                    : st === 'proposed' ? { bg: '#e3f2fd', color: '#1976d2' }
                    : st === 'admitted' ? { bg: '#ede7f6', color: '#6a1b9a' }
                    : st === 'served' || st === 'completed' || st === 'discharged' ? { bg: '#e8f5e9', color: '#00796b' }
                    : st === 'cancelled' ? { bg: '#fdecea', color: '#c62828' }
                    : st === 'no-show' ? { bg: '#fff8e1', color: '#e65100' }
                    : { bg: '#fff8e1', color: '#f59e0b' };
                  return (
                    <Box
                      key={appt.id}
                      onClick={() => navigate(`/appointments?filter=${filterParam}&apptId=${appt.id}`)}
                      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 2.5, border: '1px solid', borderColor: 'grey.200', cursor: 'pointer', '&:hover': { bgcolor: 'grey.50', borderColor: 'primary.light' } }}
                    >
                      <Avatar sx={{ bgcolor: '#e3f2fd', color: 'primary.main', width: 44, height: 44 }}>
                        <LocalHospitalIcon />
                      </Avatar>
                      <Box flex={1} minWidth={0}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle2" fontWeight={700} noWrap>
                            {appt.doctor_name || appt.doctorName || 'Doctor'}
                          </Typography>
                          <Chip
                            label={appt.status || 'pending'}
                            size="small"
                            sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, bgcolor: chipColor.bg, color: chipColor.color }}
                          />
                        </Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {appt.department_name || appt.type || 'General'}
                        </Typography>
                        <Typography variant="caption" color="primary" fontWeight={600}>
                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy, HH:mm') : 'Date TBD'}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={0.75} flexShrink={0}>
                        <Tooltip title={t('dashboard.tooltip.chatDr')}>
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setChatAppt(appt); }}
                            sx={{ bgcolor: unreadCounts[appt.id] ? '#fdecea' : '#e3f2fd', color: unreadCounts[appt.id] ? '#e17055' : 'primary.main', borderRadius: 2 }}>
                            <Badge badgeContent={unreadCounts[appt.id] || 0} color="error" max={9}
                              sx={{ '& .MuiBadge-badge': { fontSize: '0.55rem', minWidth: 14, height: 14 } }}>
                              <ChatIcon fontSize="small" />
                            </Badge>
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={t('dashboard.tooltip.video')}>
                          <IconButton size="small" onClick={(e) => e.stopPropagation()} sx={{ bgcolor: '#e8f5e9', color: 'success.main', borderRadius: 2 }}>
                            <VideocamIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>

          {/* Notifications */}
          <Paper sx={{ p: 2.5, borderRadius: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="h6" fontWeight={700}>{t('dashboard.notifs.title')}</Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/appointments')} sx={{ textTransform: 'none' }}>
                {t('dashboard.seeAll')}
              </Button>
            </Box>
            {appointments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">{t('dashboard.pt.noNotifs')}</Typography>
            ) : (
              <Stack divider={<Divider flexItem />}>
                {[...appointments]
                  .sort((a, b) => {
                    const da = a.appointment_date || a.scheduled_date || a.date || '';
                    const db = b.appointment_date || b.scheduled_date || b.date || '';
                    return new Date(db) - new Date(da);
                  })
                  .slice(0, 4)
                  .map((appt) => {
                  const apptDate = appt.appointment_date || appt.scheduled_date || appt.date;
                  const st = (appt.status || '').toLowerCase();
                  const filterParam = st === 'cancelled' ? 'cancelled' : ['served','completed','discharged','no-show'].includes(st) ? 'served' : 'upcoming';
                  return (
                    <Box
                      key={appt.id}
                      onClick={() => navigate(`/appointments?filter=${filterParam}&apptId=${appt.id}`)}
                      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25, cursor: 'pointer', borderRadius: 1.5, mx: -0.5, px: 0.5, '&:hover': { bgcolor: 'grey.50' } }}
                    >
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }} />
                      <Box flex={1} minWidth={0}>
                        <Typography variant="body2">
                          Appointment with <b>{appt.doctor_name || appt.doctorName || 'a doctor'}</b>
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''} · {appt.status || 'Scheduled'}
                        </Typography>
                      </Box>
                      <Chip
                        label={appt.status || 'Scheduled'}
                        size="small"
                        color={st === 'cancelled' ? 'error' : (st === 'served' || st === 'completed') ? 'success' : st === 'no-show' ? 'warning' : 'primary'}
                        variant="outlined"
                      />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* ── RIGHT COLUMN ── */}
        <Grid item xs={12} md={3}>
          {/* Analytics */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>{t('dashboard.pt.analytics')}</Typography>
            <Tabs
              value={analyticsTab}
              onChange={(_, v) => setAnalyticsTab(v)}
              sx={{ mb: 1.5, minHeight: 32 }}
              TabIndicatorProps={{ sx: { height: 2 } }}
            >
              <Tab label={t('dashboard.pt.heartRate')} sx={{ textTransform: 'none', minHeight: 32, py: 0.5, fontSize: '0.78rem', px: 1 }} />
              <Tab label={t('dashboard.pt.bloodPressure')} sx={{ textTransform: 'none', minHeight: 32, py: 0.5, fontSize: '0.78rem', px: 1 }} />
            </Tabs>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.75, height: 80 }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                <Box key={i} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
                  <Box
                    sx={{
                      width: '100%',
                      height: `${barHeights[analyticsTab][i]}%`,
                      bgcolor: i === new Date().getDay() % 7 ? 'primary.main' : '#bbdefb',
                      borderRadius: '3px 3px 0 0',
                    }}
                  />
                  <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>{day}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          {/* Past Appointments */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>{t('dashboard.pt.pastAppts')}</Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/appointments')} sx={{ textTransform: 'none' }}>
                {t('dashboard.seeAll')}
              </Button>
            </Box>
            {pastAppts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">{t('dashboard.pt.noPastAppts')}</Typography>
            ) : (
              <Stack spacing={1.5}>
                {pastAppts.map((appt) => {
                  const apptDate = appt.appointment_date || appt.scheduled_date || appt.date;
                  const apptRef = appt.appointment_id || `#${appt.id}`;
                  const filterParam = (appt.status || '').toLowerCase() === 'cancelled' ? 'cancelled' : 'served';
                  return (
                    <Box key={appt.id} sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'grey.200' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Avatar sx={{ bgcolor: '#e8f5e9', color: 'success.main', width: 36, height: 36 }}>
                          <LocalHospitalIcon fontSize="small" />
                        </Avatar>
                        <Box minWidth={0} flex={1}>
                          <Typography variant="caption" sx={{ color: '#1565c0', fontWeight: 700, fontFamily: 'monospace', display: 'block', lineHeight: 1.2 }}>
                            {apptRef}
                          </Typography>
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {appt.doctor_name || appt.doctorName || 'Doctor'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {apptDate ? format(parseISO(apptDate), 'dd MMM yyyy') : ''}
                          </Typography>
                          <Chip
                            label={appt.status}
                            size="small"
                            sx={{
                              height: 16, fontSize: '0.6rem', fontWeight: 700, mt: 0.25,
                              bgcolor: appt.status === 'cancelled' ? '#fff0ed' : '#e8faf5',
                              color: appt.status === 'cancelled' ? '#e17055' : '#00b894',
                            }}
                          />
                        </Box>
                      </Box>
                      <Button
                        size="small" variant="outlined" fullWidth
                        onClick={() => navigate(`/appointments?filter=${filterParam}&apptId=${appt.id}`)}
                        sx={{ textTransform: 'none', borderRadius: 2, fontSize: '0.72rem' }}
                      >
                        View Details — {apptRef}
                      </Button>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>

          {/* Dependants */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>{t('dashboard.pt.dependants')}</Typography>
              <Button size="small" endIcon={<PersonAddIcon sx={{ fontSize: 14 }} />} sx={{ textTransform: 'none' }}>
                Add New
              </Button>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, px: 1.5, borderRadius: 2, bgcolor: 'grey.50' }}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: '#e8eaf6', color: '#3f51b5', fontSize: 14 }}>F</Avatar>
              <Box>
                <Typography variant="body2" fontWeight={600}>{t('dashboard.pt.familyMembers')}</Typography>
                <Typography variant="caption" color="text.secondary">{t('dashboard.pt.addDependants')}</Typography>
              </Box>
            </Box>
          </Paper>

          {/* Reports */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{t('dashboard.pt.reports')}</Typography>
            <Tabs
              value={reportTab}
              onChange={(_, v) => setReportTab(v)}
              variant="scrollable"
              scrollButtons={false}
              sx={{ mb: 1.5, minHeight: 28, borderBottom: '1px solid', borderColor: 'divider' }}
              TabIndicatorProps={{ sx: { height: 2 } }}
            >
              {[t('appt.title'), t('dashboard.pt.medRecords'), t('dashboard.pt.invoices')].map((label) => (
                <Tab key={label} label={label} sx={{ textTransform: 'none', minHeight: 28, py: 0.5, fontSize: '0.72rem', minWidth: 'unset', px: 1 }} />
              ))}
            </Tabs>

            {reportTab === 0 && (
              appointments.slice(0, 4).length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('dashboard.pt.noApptList')}</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('roles.doctor')}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('common.status')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {appointments.slice(0, 4).map((appt) => (
                      <TableRow key={appt.id}>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#{appt.id}</TableCell>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5, maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {(appt.doctor_name || appt.doctorName || '—').split(' ')[0]}
                        </TableCell>
                        <TableCell sx={{ py: 0.5, px: 0.5 }}>
                          <Chip label={appt.status || 'scheduled'} size="small"
                            color={appt.status === 'served' ? 'success' : appt.status === 'cancelled' ? 'error' : 'primary'}
                            sx={{ fontSize: '0.62rem', height: 18 }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            )}

            {reportTab === 1 && (
              records.slice(0, 4).length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('dashboard.pt.noRecords')}</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('appt.col.type')}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('dashboard.col.date')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {records.slice(0, 4).map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#{rec.id}</TableCell>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{rec.record_type || rec.type || 'General'}</TableCell>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>
                          {rec.created_at ? format(parseISO(rec.created_at), 'dd/MM/yy') : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            )}

            {reportTab === 2 && (
              transactions.slice(0, 4).length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('dashboard.pt.noInvoices')}</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('dashboard.col.amount')}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.68rem', py: 0.5, px: 0.5 }}>{t('common.status')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {transactions.slice(0, 4).map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>#{tx.id}</TableCell>
                        <TableCell sx={{ fontSize: '0.68rem', py: 0.5, px: 0.5 }}>${tx.amount || '—'}</TableCell>
                        <TableCell sx={{ py: 0.5, px: 0.5 }}>
                          <Chip label={tx.status || 'pending'} size="small"
                            color={(tx.status === 'paid' || tx.status === 'completed') ? 'success' : 'default'}
                            sx={{ fontSize: '0.62rem', height: 18 }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            )}
          </Paper>

          {/* Favourite Doctors */}
          <Paper sx={{ p: 2.5, borderRadius: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>{t('dashboard.pt.favDoctors')}</Typography>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/providers')} sx={{ textTransform: 'none' }}>
                View All
              </Button>
            </Box>
            {topProviders.length === 0 ? (
              <Typography variant="body2" color="text.secondary">{t('dashboard.pt.noDoctors')}</Typography>
            ) : (
              <Stack spacing={1} divider={<Divider flexItem />}>
                {topProviders.map((prov) => (
                  <Box key={prov.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                    <Avatar sx={{ bgcolor: '#e8eaf6', color: '#3f51b5', width: 36, height: 36, fontSize: 14, flexShrink: 0 }}>
                      {(prov.name || 'D').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box flex={1} minWidth={0}>
                      <Typography variant="body2" fontWeight={600} noWrap>{prov.name || 'Doctor'}</Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>{prov.specialization || 'Specialist'}</Typography>
                    </Box>
                    <FavoriteIcon sx={{ fontSize: 18, color: 'error.light', flexShrink: 0 }} />
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      <SymptomBookingBot />
    </Box>
  );
};
// ─────────────────────────────────────────────────────────────────────────────

const Dashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [stats, setStats] = useState({ patients: 0, doctors: 0, providers: 0 });
  const [doctorStats, setDoctorStats] = useState({
    appointments: 0,
    providers: 0,
    records: 0,
    billing: 0,
    prescriptions: 0,
    appointmentBreakdown: { scheduled: 0, served: 0, cancelled: 0, completed: 0 },
  });
  const [patientStats, setPatientStats] = useState({
    appointments: 0,
    records: 0,
    billing: 0,
  });
  const [hospitalStats, setHospitalStats] = useState({ appointments: 0, departments: 0, providerId: null });
  const [doctorProviderId, setDoctorProviderId] = useState(null);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadStats();
    } else if (user?.role === 'doctor') {
      loadDoctorStats();
      const interval = setInterval(loadDoctorStats, 15000);
      return () => clearInterval(interval);
    } else if (user?.role === 'hospital') {
      loadHospitalStats();
    } else if (user?.role === 'patient') {
      loadPatientStats();
    }
  }, [user?.role]);

  const loadStats = async () => {
    try {
      const [patientsRes, doctorsRes, providersRes] = await Promise.all([
        api.get('/users', { params: { role: 'patient' } }),
        api.get('/users', { params: { role: 'doctor' } }),
        api.get('/providers', { params: { type: 'doctor' } }),
      ]);

      setStats({
        patients: patientsRes.data?.count || 0,
        doctors: doctorsRes.data?.count || 0,
        providers: providersRes.data?.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats', error);
    }
  };

  const loadDoctorStats = async () => {
    try {
      // Find this doctor's provider record
      const providersRes = await api.get('/providers');
      const list = providersRes.data?.providers || [];
      const matchByEmail = list.find(
        (p) => p.type === 'doctor' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      );
      // Fallback: if no email match, grab the first doctor provider so counts still show
      const fallbackDoctor = list.find((p) => p.type === 'doctor');
      const providerId = matchByEmail ? matchByEmail.id : fallbackDoctor ? fallbackDoctor.id : null;
      setDoctorProviderId(providerId);

      // Appointments count
      let appointmentCount = 0;
      let breakdown = { scheduled: 0, served: 0, cancelled: 0, completed: 0 };
      if (providerId) {
        const apptRes = await api.get('/appointments', { params: { providerId } });
        appointmentCount = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
        const list = apptRes.data?.appointments || [];
        breakdown = list.reduce(
          (acc, appt) => {
            const key = (appt.status || '').toLowerCase();
            if (key === 'served') acc.served += 1;
            else if (key === 'cancelled') acc.cancelled += 1;
            else if (key === 'completed') acc.completed += 1;
            else acc.scheduled += 1;
            return acc;
          },
          { scheduled: 0, served: 0, cancelled: 0, completed: 0 }
        );
      }

      // Medical records count
      let recordCount = 0;
      if (providerId) {
        try {
          const recordsRes = await api.get('/medical-records', { params: { providerId } });
          recordCount = recordsRes.data?.count ?? (recordsRes.data?.records?.length || 0);
        } catch (err) {
          console.warn('Medical records fetch failed', err?.response?.status);
        }
      }

        // Prescription count (from prescriptions table)
        let prescriptionCount = 0;
        if (providerId) {
          try {
            const rxRes = await api.get('/prescriptions', { params: { providerId } });
            prescriptionCount = rxRes.data?.count ?? (rxRes.data?.records?.length || 0);
          } catch (err) {
            console.warn('Prescription fetch failed', err?.response?.status);
          }
        }

      // Billing count (transactions for this doctor user)
      let billingCount = 0;
      try {
        const billingRes = await api.get('/billing/transactions', { params: { userId: user?.id } });
        billingCount = billingRes.data?.count ?? (billingRes.data?.transactions?.length || 0);
      } catch (err) {
        console.warn('Billing fetch failed', err?.response?.status);
      }

      setDoctorStats({
        appointments: appointmentCount,
        providers: providerId ? 1 : 0,
        records: recordCount,
        billing: billingCount,
        prescriptions: prescriptionCount,
        appointmentBreakdown: breakdown,
      });
    } catch (error) {
      console.error('Error loading doctor stats', error);
      setDoctorStats({
        appointments: 0,
        providers: 0,
        records: 0,
        billing: 0,
        prescriptions: 0,
        appointmentBreakdown: { scheduled: 0, served: 0, cancelled: 0, completed: 0 },
      });
    }
  };

  const loadPatientStats = async () => {
    try {
      // Appointments for this patient
      let appointmentCount = 0;
      try {
        const apptRes = await api.get('/appointments', { params: { patientId: user?.id } });
        appointmentCount = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
      } catch (err) {
        console.warn('Patient appointments fetch failed', err?.response?.status);
      }

      // Medical records for this patient
      let recordCount = 0;
      try {
        const recRes = await api.get('/medical-records', { params: { patientId: user?.id } });
        recordCount = recRes.data?.count ?? (recRes.data?.records?.length || 0);
      } catch (err) {
        console.warn('Patient records fetch failed', err?.response?.status);
      }

      // Billing transactions for this patient
      let billingCount = 0;
      try {
        const billRes = await api.get('/billing/transactions', { params: { userId: user?.id } });
        billingCount = billRes.data?.count ?? (billRes.data?.transactions?.length || 0);
      } catch (err) {
        console.warn('Patient billing fetch failed', err?.response?.status);
      }

      setPatientStats({ appointments: appointmentCount, records: recordCount, billing: billingCount });
    } catch (error) {
      console.error('Error loading patient stats', error);
      setPatientStats({ appointments: 0, records: 0, billing: 0 });
    }
  };

  const loadHospitalStats = async () => {
    try {
      let providerId = null;
      let departments = 0;
      let appointments = 0;

      const providersRes = await api.get('/providers');
      const list = providersRes.data?.providers || [];
      const match = list.find(
        (p) => p.type === 'hospital' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
      );

      const normalizeServices = (value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value.filter(Boolean);
        if (typeof value === 'string') {
          // Try JSON first
          try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
          } catch (e) {
            // fall through to manual parsing
          }
          // Handle serialized brace-wrapped strings like {"{\"A\",\"B\"}","C"}
          const trimmed = value.trim().replace(/^\{/, '').replace(/\}$/, '');
          const parts = trimmed
            .split(',')
            .map((s) => s.replace(/^"|"$/g, '').replace(/^'|'$/g, '').replace(/\\"/g, '"').trim())
            .filter(Boolean);
          // If we got a single part that is itself an encoded JSON array, try once more
          if (parts.length === 1) {
            try {
              const nested = JSON.parse(parts[0]);
              if (Array.isArray(nested)) return nested.filter(Boolean);
            } catch (e) {
              // keep parts as-is
            }
          }
          return parts;
        }
        return [];
      };

      if (match) {
        providerId = match.id;
        try {
          const depRes = await api.get(`/providers/${providerId}/departments`);
          departments = depRes.data?.count ?? (depRes.data?.departments?.length || 0);
        } catch (err) {
          departments = normalizeServices(match.services).length;
        }
      }

      if (providerId) {
        try {
          const apptRes = await api.get('/appointments', { params: { providerId } });
          appointments = apptRes.data?.count ?? (apptRes.data?.appointments?.length || 0);
        } catch (err) {
          console.warn('Hospital appointments fetch failed', err?.response?.status);
        }
      }

      setHospitalStats({ appointments, departments, providerId });
    } catch (error) {
      console.error('Error loading hospital stats', error);
      setHospitalStats({ appointments: 0, departments: 0, providerId: null });
    }
  };

  const dashboardCards = [
    {
      title: t('dashboard.stat.appointments'),
      icon: <EventIcon sx={{ fontSize: 40 }} />,
      color: '#1976d2',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.appointments} total | Scheduled ${doctorStats.appointmentBreakdown.scheduled} · Served ${doctorStats.appointmentBreakdown.served} · Cancelled ${doctorStats.appointmentBreakdown.cancelled}`
          : user?.role === 'hospital'
          ? `${hospitalStats.appointments} for this hospital`
          : user?.role === 'patient'
          ? `${patientStats.appointments} scheduled`
          : 'Manage your appointments',
    },
    {
      title: t('dashboard.stat.providers'),
      icon: <LocalHospitalIcon sx={{ fontSize: 40 }} />,
      color: '#388e3c',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.providers} linked`
          : user?.role === 'hospital'
          ? `${hospitalStats.departments} departments`
          : 'Find healthcare providers',
    },
    {
      title: t('dashboard.stat.records'),
      icon: <DescriptionIcon sx={{ fontSize: 40 }} />,
      color: '#f57c00',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.records} records`
          : user?.role === 'patient'
          ? `${patientStats.records} records`
          : 'View your medical records',
    },
    {
      title: t('dashboard.stat.billing'),
      icon: <PaymentIcon sx={{ fontSize: 40 }} />,
      color: '#d32f2f',
      description:
        user?.role === 'doctor'
          ? `${doctorStats.billing} transactions`
          : user?.role === 'patient'
          ? `${patientStats.billing} transactions`
          : 'Manage billing & subscriptions',
    },
  ];

  if (user?.role === 'doctor') {
    dashboardCards.push({
      title: t('dashboard.stat.prescriptions'),
      icon: <LocalPharmacyIcon sx={{ fontSize: 40 }} />,
      color: '#7b1fa2',
      description: `${doctorStats.prescriptions} prescriptions`,
    });
  }

  const adminCards = [
    {
      title: t('dashboard.stat.patients'),
      value: stats.patients,
      color: '#1976d2',
    },
    {
      title: t('dashboard.stat.doctors'),
      value: stats.doctors,
      color: '#388e3c',
    },
    {
      title: t('dashboard.stat.providers'),
      value: stats.providers,
      color: '#f57c00',
    },
  ];

  return (
    <Container maxWidth="xl" disableGutters sx={{ px: { xs: 1, md: 2 } }}>
      {/* ── Patient role ── */}
      {user?.role === 'patient' && <PatientDashboard user={user} />}

      {/* ── Doctor role ── */}
      {user?.role === 'doctor' && <DoctorDashboard user={user} />}

      {/* ── All other roles ── */}
      {user?.role !== 'patient' && user?.role !== 'doctor' && (
        <>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h4" gutterBottom>
              {t('dashboard.welcome', { name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() })}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Role: {user?.role}
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {dashboardCards.map((card, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': { boxShadow: 6, transform: 'translateY(-4px)', transition: 'all 0.3s' },
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2, color: card.color }}>
                      {card.icon}
                    </Box>
                    <Typography variant="h6" align="center" gutterBottom>{card.title}</Typography>
                    <Typography variant="body2" color="text.secondary" align="center">{card.description}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {user?.role === 'admin' && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>Admin Overview</Typography>
              <Grid container spacing={3}>
                {adminCards.map((card, idx) => (
                  <Grid item xs={12} sm={6} md={4} key={idx}>
                    <Card>
                      <CardContent>
                        <Typography variant="body2" color="text.secondary">{card.title}</Typography>
                        <Typography variant="h4" sx={{ color: card.color, mt: 1 }}>{card.value}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          <Box sx={{ mt: 4 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>Recent Activity</Typography>
              <Typography variant="body2" color="text.secondary">No recent activity to display.</Typography>
            </Paper>
          </Box>
        </>
      )}
    </Container>
  );};

export default Dashboard;
