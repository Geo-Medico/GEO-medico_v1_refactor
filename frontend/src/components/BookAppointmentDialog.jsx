import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PersonIcon from '@mui/icons-material/Person';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import VideocamIcon from '@mui/icons-material/Videocam';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay, isBefore, isWeekend, startOfDay } from 'date-fns';
import api from '../utils/api';
import PatientLookupField from './PatientLookupField';
import { useAuth } from '../context/AuthContext';

const APPT_TYPES = ['consultation', 'follow-up', 'telehealth', 'video-consultation', 'emergency', 'procedure'];
const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function BookAppointmentDialog({ open, onClose, patientId, onBooked, carePlanId = null, carePlanDoctors = null, initialDoctor = null, carePlanLabId = null, carePlanLabName = null }) {
  const { user } = useAuth();
  const isPatient = user?.role === 'patient';

  // ── Mode + step ─────────────────────────────────────────────────────────────
  const [mode, setMode] = useState('direct'); // 'direct' | 'hospital' | 'video'
  const [step, setStep] = useState(0); // 0=select doctor, 1=pick date+slot, 2=confirm

  // ── Online doctors (video mode) ──────────────────────────────────────────────
  const [onlineDoctors, setOnlineDoctors] = useState([]);
  const [onlineDoctorIds, setOnlineDoctorIds] = useState(new Set());
  const [onlineDoctorLoading, setOnlineDoctorLoading] = useState(false);

  // ── Direct mode ─────────────────────────────────────────────────────────────
  const [allDoctors, setAllDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [doctorLoading, setDoctorLoading] = useState(false);

  // ── Hospital cascade ─────────────────────────────────────────────────────────
  const [hospitals, setHospitals] = useState([]);
  const [hospitalId, setHospitalId] = useState('');
  const [depts, setDepts] = useState([]);
  const [deptId, setDeptId] = useState('');
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptDoctors, setDeptDoctors] = useState([]);
  const [deptDoctorLoading, setDeptDoctorLoading] = useState(false);

  // ── Shared selected doctor ───────────────────────────────────────────────────
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // ── Walk-in patient (hospital mode only) ─────────────────────────────────────
  const [walkinPatient, setWalkinPatient] = useState(null);
  const [walkinPatientId, setWalkinPatientId] = useState(null);

  // ── Calendar ─────────────────────────────────────────────────────────────────
  const [calMonth, setCalMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // ── Confirm form ─────────────────────────────────────────────────────────────
  const [apptType, setApptType] = useState('consultation');
  const [apptReason, setApptReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookStatus, setBookStatus] = useState({ type: '', message: '' });

  // ── Duplicate appointment warning ────────────────────────────────────────────
  const [dupWarning, setDupWarning] = useState(null); // { doctorName, source, date } | null
  const [pendingBook, setPendingBook] = useState(false); // true when user confirmed dup

  // ── Init ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    // Reset on open
    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
    setBookStatus({ type: '', message: '' });
    setApptType('consultation');
    setApptReason('');
    setCalMonth(new Date());
    setWalkinPatient(null);
    setWalkinPatientId(null);

    if (carePlanDoctors !== null) {
      // Care plan mode: use the provided doctor list, lock to direct, auto-advance if doctor pre-selected
      setAllDoctors(carePlanDoctors);
      setMode('direct');
      if (initialDoctor) {
        setSelectedDoctor(initialDoctor);
        setStep(1);
      } else {
        setSelectedDoctor(null);
        setStep(0);
      }
    } else {
      setStep(0);
      setSelectedDoctor(null);
      if (mode === 'direct') fetchAllDoctors();
      else if (mode === 'hospital') fetchHospitals();
      else if (mode === 'video') { fetchAllDoctors(); fetchOnlineDoctors(); }
    }
    setSlots([]);
    setSelectedSlot(null);
    setBookStatus({ type: '', message: '' });
    setApptType('consultation');
    setApptReason('');
    setCalMonth(new Date());
    setWalkinPatient(null);
    setWalkinPatientId(null);
    if (mode === 'direct') fetchAllDoctors();
    else if (mode === 'hospital') fetchHospitals();
    else if (mode === 'video') { fetchAllDoctors(); fetchOnlineDoctors(); }
  }, [open]);

  useEffect(() => {
    if (!open || carePlanDoctors !== null) return;
    setSelectedDoctor(null);
    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
    setStep(0);
    setWalkinPatient(null);
    setWalkinPatientId(null);
    if (mode === 'direct') fetchAllDoctors();
    else if (mode === 'hospital') fetchHospitals();
    else if (mode === 'video') { fetchAllDoctors(); fetchOnlineDoctors(); }
  }, [mode]);

  useEffect(() => {
    if (hospitalId) loadDepts(hospitalId);
    else { setDepts([]); setDeptId(''); setDeptDoctors([]); }
  }, [hospitalId]);

  useEffect(() => {
    if (deptId) loadDeptDoctors(deptId);
    else setDeptDoctors([]);
  }, [deptId]);

  useEffect(() => {
    if (selectedDoctor && selectedDate) fetchSlots(selectedDoctor.id, selectedDate);
  }, [selectedDate]);

  // ── Data fetchers ─────────────────────────────────────────────────────────────
  const fetchAllDoctors = async () => {
    setDoctorLoading(true);
    try {
      const res = await api.get('/providers', { params: { type: 'doctor' } });
      setAllDoctors((res.data?.providers || []).sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    } catch (e) { console.error(e); }
    finally { setDoctorLoading(false); }
  };

  const fetchOnlineDoctors = async () => {
    setOnlineDoctorLoading(true);
    try {
      const res = await fetch('/api/providers/online');
      const data = res.ok ? await res.json() : {};
      const list = Array.isArray(data) ? data : (data.providers || []);
      setOnlineDoctors(list.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
      setOnlineDoctorIds(new Set(list.map((d) => String(d.id))));
      // Also merge into allDoctors so search works across full list but we mark online ones
      setAllDoctors((prev) => {
        const existingIds = new Set(prev.map((d) => String(d.id)));
        const newDocs = list.filter((d) => !existingIds.has(String(d.id)));
        return [...prev, ...newDocs].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      });
    } catch (e) { console.error(e); }
    finally { setOnlineDoctorLoading(false); }
  };

  const fetchHospitals = async () => {
    try {
      const res = await api.get('/providers', { params: { type: 'hospital' } });
      setHospitals((res.data?.providers || []).sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    } catch (e) { console.error(e); }
  };

  const loadDepts = async (hid) => {
    setDeptLoading(true);
    setDepts([]); setDeptId(''); setDeptDoctors([]);
    try {
      const res = await api.get(`/providers/${hid}/departments`);
      let d = res.data?.departments || [];
      if (!d.length) { const c = await api.get('/departments'); d = c.data?.departments || []; }
      setDepts(d.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    } catch (e) { console.error(e); }
    finally { setDeptLoading(false); }
  };

  const loadDeptDoctors = async (did) => {
    setDeptDoctorLoading(true);
    setDeptDoctors([]);
    try {
      const res = await api.get('/providers', { params: { departmentId: did, type: 'doctor' } });
      setDeptDoctors((res.data?.providers || []).sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    } catch (e) { console.error(e); }
    finally { setDeptDoctorLoading(false); }
  };

  const fetchSlots = async (docId, date) => {
    setSlotsLoading(true);
    setSlots([]);
    setSelectedSlot(null);
    try {
      const res = await api.get('/appointments/available-slots', {
        params: { providerId: docId, date: format(date, 'yyyy-MM-dd') },
      });
      setSlots(res.data?.slots || []);
    } catch (e) { console.error(e); }
    finally { setSlotsLoading(false); }
  };

  // ── Calendar helpers ──────────────────────────────────────────────────────────
  const calDays = useMemo(() => {
    const first = startOfMonth(calMonth);
    const last  = endOfMonth(calMonth);
    const days  = eachDayOfInterval({ start: first, end: last });
    const prefixBlanks = getDay(first); // 0=Sun
    return { days, prefixBlanks };
  }, [calMonth]);

  const today = startOfDay(new Date());

  const dayDisabled = (day) => isBefore(day, today) || isWeekend(day);

  const SOURCE_LABEL = (src) => {
    if (!src) return 'direct booking';
    if (src === 'careplan') return 'a Care Plan';
    if (src === 'hospital') return 'a Hospital / Department';
    if (src === 'video') return 'Video Consultation';
    return 'direct booking';
  };

  // ── Booking submit ────────────────────────────────────────────────────────────
  const handleBook = async () => {
    if (!selectedDoctor || !selectedSlot) return;

    const effectivePatientId = (mode === 'hospital' && walkinPatientId) ? Number(walkinPatientId) : Number(patientId);

    // Check for existing active appointments with same doctor + patient
    if (!pendingBook) {
      try {
        const { data } = await api.get('/appointments', {
          params: { patientId: effectivePatientId, providerId: Number(selectedDoctor.id) },
        });
        const existing = (data.appointments || []).find(
          (a) => !['cancelled', 'completed', 'served', 'no-show', 'discharged', 'rejected'].includes(a.status)
        );
        if (existing) {
          const dateStr = existing.appointment_date
            ? new Date(existing.appointment_date).toLocaleDateString('en-US', { dateStyle: 'medium' })
            : 'TBD';
          setDupWarning({
            doctorName: selectedDoctor.name || `Doctor ${selectedDoctor.id}`,
            source: SOURCE_LABEL(existing.appointment_source),
            date: dateStr,
          });
          return;
        }
      } catch (_) {
        // If check fails, proceed with booking anyway
      }
    }

    setPendingBook(false);
    setSubmitting(true);
    setBookStatus({ type: '', message: '' });
    try {
      // Build notes — append care plan lab hint if provided
      const labNote = carePlanLabName ? `\n[Care Plan Lab: ${carePlanLabName}]` : '';
      const finalNotes = carePlanId ? `[Care Plan #${carePlanId}]${labNote}` : undefined;
      await api.post('/appointments', {
        patientId: effectivePatientId,
        providerId: Number(selectedDoctor.id),
        appointmentDate: selectedSlot.isoTime,
        type: mode === 'video' ? 'video-consultation' : apptType,
        reason: apptReason,
        notes: finalNotes,
        status: 'pending',
        appointmentSource: carePlanId ? 'careplan' : (mode === 'video' ? 'video' : mode === 'hospital' ? 'hospital' : 'direct'),
        ...(mode === 'hospital' && deptId ? { departmentId: Number(deptId) } : {}),
        ...(mode === 'hospital' && hospitalId ? { hospitalId: Number(hospitalId) } : {}),
        ...(carePlanId ? { carePlanId: Number(carePlanId) } : {}),
        ...(carePlanLabId ? { carePlanLabId: Number(carePlanLabId) } : {}),
      });
      setBookStatus({ type: 'success', message: 'Appointment request sent! Awaiting doctor approval.' });
      onBooked && onBooked();
      setTimeout(onClose, 1400);
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to book appointment';
      setBookStatus({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Derived ───────────────────────────────────────────────────────────────────
  const currentDoctors = mode === 'hospital' ? deptDoctors : (mode === 'video' ? onlineDoctors : allDoctors);
  const filteredDoctors = useMemo(() => {
    let base = currentDoctors;
    if (doctorSearch.trim()) {
      const q = doctorSearch.toLowerCase();
      base = base.filter(
        (d) => (d.name || '').toLowerCase().includes(q) ||
               (d.specialization || '').toLowerCase().includes(q) ||
               (d.email || '').toLowerCase().includes(q)
      );
    }
    return base;
  }, [currentDoctors, doctorSearch]);

  const availableSlots = useMemo(() => slots.filter((s) => s.available), [slots]);
  const canProceedStep0 = !!selectedDoctor && (mode !== 'hospital' || !!walkinPatientId || isPatient);
  const canProceedStep1 = !!selectedSlot;

  const steps = ['Select Doctor', 'Pick Date & Time', 'Confirm'];

  const doctorLabel = (d) => {
    let label = d.name || d.email || `Doctor ${d.id}`;
    if (d.specialization) label += ` — ${d.specialization}`;
    return label;
  };

  // ── Duplicate warning dialog ──────────────────────────────────────────────────
  const dupDialog = dupWarning && (
    <Dialog open onClose={() => setDupWarning(null)} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Appointment Already Exists</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          You already have an active appointment with <strong>{dupWarning.doctorName}</strong> booked
          on <strong>{dupWarning.date}</strong> through <strong>{dupWarning.source}</strong>.
        </Alert>
        <Typography variant="body2">
          Do you still want to book another appointment? You will be asked to choose a different time slot.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDupWarning(null)} color="inherit">No, Cancel</Button>
        <Button
          variant="contained"
          color="warning"
          onClick={() => {
            setDupWarning(null);
            setPendingBook(true);
            // Clear the selected slot so the user picks a new one
            setSelectedSlot(null);
            setStep(1);
          }}
        >
          Yes, Pick a Different Slot
        </Button>
      </DialogActions>
    </Dialog>
  );

  return (
    <>
      {dupDialog}
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { minHeight: 560 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h6" fontWeight={700}>
          Book Appointment{carePlanId ? ' · Via Care Plan' : ''}
        </Typography>
        {carePlanId && (
          <Typography variant="caption" color="primary" fontWeight={600}>
            Booking through care plan #{carePlanId}
            {carePlanLabName ? ` · Lab: ${carePlanLabName}` : ''}
          </Typography>
        )}
        <Stepper activeStep={step} sx={{ mt: 1.5 }} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}><StepLabel>{label}</StepLabel></Step>
          ))}
        </Stepper>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {/* ── STEP 0: Select Doctor ───────────────────────────────────────── */}
        {step === 0 && (
          <Stack spacing={2}>
            {/* Hide mode toggle in care plan mode */}
            {!carePlanDoctors && (
              <ToggleButtonGroup
                value={mode}
                exclusive
                onChange={(_, v) => v && setMode(v)}
                size="small"
                fullWidth
              >
                <ToggleButton value="direct" sx={{ gap: 1 }}>
                  <PersonIcon fontSize="small" /> Direct Doctor
                </ToggleButton>
                <ToggleButton value="hospital" sx={{ gap: 1 }}>
                  <LocalHospitalIcon fontSize="small" /> Via Hospital &amp; Department
                </ToggleButton>
                <ToggleButton value="video" sx={{ gap: 1, color: mode === 'video' ? 'success.main' : undefined }}>
                  <VideocamIcon fontSize="small" /> Video Consultation
                </ToggleButton>
              </ToggleButtonGroup>
            )}

            {/* Hospital cascade */}
            {mode === 'hospital' && (
              <Stack spacing={2}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      select label="Hospital" fullWidth size="small"
                      value={hospitalId} onChange={(e) => setHospitalId(e.target.value)}
                      helperText="Select a hospital"
                    >
                      {hospitals.map((h) => (
                        <MenuItem key={h.id} value={h.id}>{h.name || h.email || `Hospital ${h.id}`}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      select label="Department" fullWidth size="small"
                      value={deptId} onChange={(e) => setDeptId(e.target.value)}
                      disabled={!hospitalId || deptLoading}
                      helperText={!hospitalId ? 'Select hospital first' : deptLoading ? 'Loading…' : 'Select department'}
                    >
                      {depts.map((d) => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                    </TextField>
                  </Grid>
                </Grid>

                {/* Patient lookup / walk-in registration — only for staff booking on behalf of others */}
                {!isPatient && (
                  <>
                    <Divider />
                    <PatientLookupField
                      onPatientFound={(p) => {
                        setWalkinPatient(p);
                        setWalkinPatientId(p.userId);
                      }}
                      onClear={() => {
                        setWalkinPatient(null);
                        setWalkinPatientId(null);
                      }}
                    />
                  </>
                )}

                {/* Doctor dropdown — dept doctors as a select */}
                <Divider />
                <TextField
                  select
                  label="Attending Doctor"
                  fullWidth
                  size="small"
                  value={selectedDoctor?.id || ''}
                  onChange={(e) => {
                    const doc = deptDoctors.find((d) => String(d.id) === String(e.target.value));
                    setSelectedDoctor(doc || null);
                  }}
                  disabled={!deptId || deptDoctorLoading}
                  helperText={
                    !deptId ? 'Select a department first'
                    : deptDoctorLoading ? 'Loading doctors…'
                    : deptDoctors.length === 0 ? 'No doctors linked to this department yet'
                    : 'Select the attending doctor'
                  }
                >
                  <MenuItem value=""><em>— Select doctor —</em></MenuItem>
                  {deptDoctors.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name || d.email || `Dr. ${d.id}`}
                      {d.specialization ? ` — ${d.specialization}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            )}

            {/* Direct mode: search + card grid */}
            {(mode === 'direct' || mode === 'video') && (
              <>
                {mode === 'video' && (
                  <Alert severity="info" icon={<VideocamIcon />} sx={{ py: 0.5 }}>
                    Only doctors <strong>currently online</strong> are shown. The appointment will be booked as a video consultation.
                    {onlineDoctors.length === 0 && !onlineDoctorLoading && ' No doctors are online right now — try again shortly.'}
                  </Alert>
                )}
                <TextField
                  size="small" fullWidth placeholder="Search doctor by name or specialization…"
                  value={doctorSearch} onChange={(e) => setDoctorSearch(e.target.value)}
                />
                {(doctorLoading || onlineDoctorLoading) ? (
                  <Box sx={{ textAlign: 'center', py: 3 }}><CircularProgress size={28} /></Box>
                ) : filteredDoctors.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                    {mode === 'video' ? 'No doctors online right now' : 'No doctors found'}
                  </Typography>
                ) : (
                  <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                    <Grid container spacing={1.5}>
                      {filteredDoctors.map((doc) => {
                        const selected = selectedDoctor?.id === doc.id;
                        const isOnline = mode === 'video' || onlineDoctorIds.has(String(doc.id));
                        return (
                          <Grid item xs={12} sm={6} key={doc.id}>
                            <Paper
                              variant="outlined"
                              onClick={() => setSelectedDoctor(selected ? null : doc)}
                              sx={{
                                p: 1.5, cursor: 'pointer', borderRadius: 2,
                                border: selected ? '2px solid' : undefined,
                                borderColor: selected ? 'primary.main' : undefined,
                                bgcolor: selected ? 'primary.50' : 'background.paper',
                                '&:hover': { bgcolor: 'action.hover' },
                              }}
                            >
                              <Stack direction="row" spacing={1.5} alignItems="center">
                                <Box sx={{ position: 'relative' }}>
                                  <Avatar sx={{ bgcolor: selected ? 'primary.main' : 'grey.300', width: 38, height: 38 }}>
                                    {(doc.name || 'D')[0].toUpperCase()}
                                  </Avatar>
                                  {isOnline && (
                                    <FiberManualRecordIcon
                                      sx={{
                                        position: 'absolute', bottom: -2, right: -2,
                                        fontSize: 14, color: 'success.main',
                                        bgcolor: 'background.paper', borderRadius: '50%',
                                      }}
                                    />
                                  )}
                                </Box>
                                <Box sx={{ flex: 1, overflow: 'hidden' }}>
                                  <Typography variant="body2" fontWeight={600} noWrap>
                                    {doc.name || doc.email || `Doctor ${doc.id}`}
                                  </Typography>
                                  {doc.specialization && (
                                    <Typography variant="caption" color="text.secondary" noWrap>
                                      {doc.specialization}
                                    </Typography>
                                  )}
                                  {doc.city && (
                                    <Typography variant="caption" color="text.secondary" display="block" noWrap>
                                      📍 {doc.city}
                                    </Typography>
                                  )}
                                </Box>
                                {isOnline && <Chip label="Online" size="small" color="success" />}
                                {selected && !isOnline && <Chip label="Selected" size="small" color="primary" />}
                              </Stack>
                            </Paper>
                          </Grid>
                        );
                      })}
                    </Grid>
                  </Box>
                )}
                {selectedDoctor && (
                  <Alert severity="info" sx={{ py: 0.5 }}>
                    Selected: <strong>{doctorLabel(selectedDoctor)}</strong>
                  </Alert>
                )}
              </>
            )}
          </Stack>
        )}

        {/* ── STEP 1: Date & Slot ─────────────────────────────────────────── */}
        {step === 1 && selectedDoctor && (
          <Grid container spacing={3}>
            {/* Left: calendar */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                {/* Month nav */}
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                  <IconButton size="small" onClick={() => setCalMonth((m) => subMonths(m, 1))}>
                    <ChevronLeftIcon />
                  </IconButton>
                  <Typography fontWeight={600}>{format(calMonth, 'MMMM yyyy')}</Typography>
                  <IconButton size="small" onClick={() => setCalMonth((m) => addMonths(m, 1))}>
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>

                {/* Day labels */}
                <Grid container columns={7} sx={{ mb: 0.5 }}>
                  {DAY_LABELS.map((d) => (
                    <Grid item xs={1} key={d}>
                      <Typography variant="caption" textAlign="center" display="block" color="text.secondary" fontWeight={600}>
                        {d}
                      </Typography>
                    </Grid>
                  ))}
                </Grid>

                {/* Day cells */}
                <Grid container columns={7}>
                  {/* prefix blanks */}
                  {Array.from({ length: calDays.prefixBlanks }).map((_, i) => (
                    <Grid item xs={1} key={`b${i}`} />
                  ))}
                  {calDays.days.map((day) => {
                    const disabled = dayDisabled(day);
                    const isSelected = selectedDate && isSameDay(day, selectedDate);
                    const isToday = isSameDay(day, today);
                    return (
                      <Grid item xs={1} key={day.toISOString()}>
                        <Tooltip title={disabled ? (isWeekend(day) ? 'Weekend' : 'Past date') : format(day, 'EEE, MMM d')}>
                          <span>
                            <Button
                              size="small"
                              disabled={disabled}
                              onClick={() => setSelectedDate(day)}
                              sx={{
                                minWidth: 0, width: '100%', aspectRatio: '1',
                                borderRadius: '50%', p: 0,
                                fontWeight: isToday ? 800 : 400,
                                bgcolor: isSelected ? 'primary.main' : 'transparent',
                                color: isSelected ? 'white' : isToday ? 'primary.main' : 'inherit',
                                '&:hover': { bgcolor: isSelected ? 'primary.dark' : 'action.hover' },
                              }}
                            >
                              {format(day, 'd')}
                            </Button>
                          </span>
                        </Tooltip>
                      </Grid>
                    );
                  })}
                </Grid>
              </Paper>

              <Box mt={1.5}>
                <Typography variant="body2" color="text.secondary">
                  Doctor: <strong>{selectedDoctor.name || selectedDoctor.email}</strong>
                  {selectedDoctor.specialization && ` — ${selectedDoctor.specialization}`}
                </Typography>
                {selectedDate && (
                  <Typography variant="body2" color="text.secondary">
                    Date: <strong>{format(selectedDate, 'EEEE, MMMM d yyyy')}</strong>
                  </Typography>
                )}
              </Box>
            </Grid>

            {/* Right: time slots */}
            <Grid item xs={12} md={6}>
              {!selectedDate ? (
                <Box sx={{ textAlign: 'center', pt: 5, color: 'text.secondary' }}>
                  <Typography>Select a date to see available slots</Typography>
                </Box>
              ) : slotsLoading ? (
                <Box sx={{ textAlign: 'center', pt: 5 }}><CircularProgress size={28} /></Box>
              ) : (
                <Stack spacing={1.5}>
                  <Typography variant="subtitle2" fontWeight={600}>
                    Available Slots for {format(selectedDate, 'MMM d')}
                    <Typography component="span" variant="caption" color="text.secondary" ml={1}>
                      ({availableSlots.length} open)
                    </Typography>
                  </Typography>

                  {slots.length === 0 ? (
                    <Alert severity="warning">No slots generated — this day may be a holiday.</Alert>
                  ) : (
                    <>
                      <Grid container spacing={1}>
                        {slots.map((slot) => {
                          const chosen = selectedSlot?.time === slot.time;
                          return (
                            <Grid item xs={4} sm={3} key={slot.time}>
                              <Button
                                fullWidth
                                size="small"
                                variant={chosen ? 'contained' : 'outlined'}
                                color={slot.available ? (chosen ? 'primary' : 'success') : 'inherit'}
                                disabled={!slot.available}
                                onClick={() => setSelectedSlot(slot)}
                                sx={{
                                  fontSize: 12,
                                  fontWeight: chosen ? 700 : 400,
                                  opacity: slot.available ? 1 : 0.45,
                                  textDecoration: slot.available ? 'none' : 'line-through',
                                }}
                              >
                                {slot.time}
                              </Button>
                            </Grid>
                          );
                        })}
                      </Grid>

                      <Stack direction="row" spacing={2} mt={1}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: 'success.main' }} />
                          <Typography variant="caption">Available</Typography>
                        </Stack>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: 'grey.400' }} />
                          <Typography variant="caption">Booked / Past</Typography>
                        </Stack>
                        {selectedSlot && (
                          <Stack direction="row" alignItems="center" spacing={0.5}>
                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: 'primary.main' }} />
                            <Typography variant="caption" fontWeight={600}>Selected: {selectedSlot.time}</Typography>
                          </Stack>
                        )}
                      </Stack>
                    </>
                  )}
                </Stack>
              )}
            </Grid>
          </Grid>
        )}

        {/* ── STEP 2: Confirm ─────────────────────────────────────────────── */}
        {step === 2 && selectedDoctor && selectedSlot && (
          <Stack spacing={2.5}>
            {bookStatus.message && (
              <Alert severity={bookStatus.type === 'error' ? 'error' : 'success'}>{bookStatus.message}</Alert>
            )}

            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'grey.50' }}>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Appointment Summary</Typography>
              <Grid container spacing={1}>
                {[
                  ...(walkinPatient ? [['Patient', `${walkinPatient.firstName} ${walkinPatient.lastName}${walkinPatient.isWalkin ? ' (walk-in)' : ''}`]] : []),
                  ['Doctor', `${selectedDoctor.name || selectedDoctor.email}${selectedDoctor.specialization ? ` (${selectedDoctor.specialization})` : ''}`],
                  ['Date', format(selectedDate, 'EEEE, MMMM d yyyy')],
                  ['Time', selectedSlot.time],
                  ['Duration', '30 minutes'],
                ].map(([label, val]) => (
                  <React.Fragment key={label}>
                    <Grid item xs={4}><Typography variant="body2" color="text.secondary">{label}</Typography></Grid>
                    <Grid item xs={8}><Typography variant="body2" fontWeight={500}>{val}</Typography></Grid>
                  </React.Fragment>
                ))}
              </Grid>
            </Paper>

            <TextField
              select label="Appointment Type" fullWidth
              value={apptType} onChange={(e) => setApptType(e.target.value)}
            >
              {APPT_TYPES.map((t) => (
                <MenuItem key={t} value={t}>
                  {t === 'video-consultation' ? '🎥 Video Consultation' : t.charAt(0).toUpperCase() + t.slice(1)}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Reason / Symptoms (optional)"
              multiline rows={3} fullWidth
              value={apptReason} onChange={(e) => setApptReason(e.target.value)}
              placeholder="Describe your symptoms or reason for visit…"
            />
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
        <Button onClick={step === 0 ? onClose : () => setStep((s) => s - 1)} color="inherit">
          {step === 0 ? 'Cancel' : '← Back'}
        </Button>

        <Box>
          {step < 2 && (
            <Button
              variant="contained"
              disabled={(step === 0 && !canProceedStep0) || (step === 1 && !canProceedStep1)}
              onClick={() => {
                if (step === 0) { setSelectedDate(null); setSlots([]); setSelectedSlot(null); }
                if (step === 1 && mode === 'video') { setApptType('video-consultation'); }
                setStep((s) => s + 1);
              }}
            >
              Next →
            </Button>
          )}
          {step === 2 && (
            <Button variant="contained" color="success" disabled={submitting} onClick={handleBook}>
              {submitting ? 'Booking…' : '✓ Confirm Booking'}
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
    </>
  );
}
