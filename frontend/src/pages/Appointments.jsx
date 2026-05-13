import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import {
  Badge,
  Container,
  Tab,
  Tabs,
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  TextField,
  MenuItem,
  Grid,
  Alert,
  Divider,
  Stack,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Tooltip,
  CircularProgress,
  InputAdornment,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
  DialogContentText,
  Avatar,
  useMediaQuery,
  Checkbox,
  FormControlLabel,
  FormGroup,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import CancelIcon from '@mui/icons-material/Cancel';
import SearchIcon from '@mui/icons-material/Search';
import PlaceIcon from '@mui/icons-material/Place';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import ScienceIcon from '@mui/icons-material/Science';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, subMonths, isSameDay, isSameMonth, addDays, parseISO } from 'date-fns';
import api from '../utils/api';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import DoctorAIAgent from '../components/DoctorAIAgent';
import BookAppointmentDialog from '../components/BookAppointmentDialog';

// ── infer symptom category from free text ────────────────────────────────────
const inferCategoryFromText = (text) => {
  const l = (text || '').toLowerCase();
  if (/heart|cardio|chest pain|palpitation|hypertension|blood pressure|angina|arrhythmia/.test(l)) return 'Cardiac';
  if (/kidney|nephro|renal|creatinine|dialysis|edema|swollen legs/.test(l)) return 'Nephrology';
  if (/headache|migraine|seizure|stroke|numbness|tremor|memory loss|neuro|dizziness|vertigo/.test(l)) return 'Neurology';
  if (/bone|fracture|joint|arthritis|back pain|spine|knee|shoulder|orthop|injury|ligament|muscle pain/.test(l)) return 'Orthopedics';
  if (/breathing|asthma|lung|pulmon|chest tight|pneumonia|bronch|copd|wheezing/.test(l)) return 'Pulmonology';
  if (/stomach|digestion|liver|gastro|vomit|diarrhea|constipat|abdomen|nausea|acid reflux|ulcer|hepatitis|jaundice|bloating/.test(l)) return 'Gastroenterology';
  if (/anxiety|depression|stress|mental|psychiatr|insomnia|panic|bipolar|mood swing/.test(l)) return 'Psychiatry';
  if (/skin|rash|acne|itch|eczema|psoriasis|dermat/.test(l)) return 'Dermatology';
  if (/eye|vision|blur|ophth|cataract|glaucoma|retina/.test(l)) return 'Ophthalmology';
  if (/ear|nose|throat|hearing|sinusit|tonsil|nasal/.test(l)) return 'ENT';
  if (/bladder|prostate|uti|urolog|frequent urin|kidney stone|blood in urine|incontinence/.test(l)) return 'Urology';
  if (/pregnan|gyn|period|menstrual|ovarian|pcos|uterus|fertility|menopause|obstet/.test(l)) return 'Gynecology';
  if (/diabetes|thyroid|sugar|hormone|insulin|endocrin|metabol/.test(l)) return 'Endocrinology';
  if (/cancer|tumor|oncol|chemotherapy|biopsy|lymphoma|leukemia/.test(l)) return 'Oncology';
  if (/anemia|hemoglobin|hemato|platelet|sickle cell/.test(l)) return 'Hematology';
  if (/child|baby|infant|pediatr|toddler|newborn/.test(l)) return 'Pediatrics';
  if (/fever|infection|virus|bacteria|malaria|typhoid|dengue|covid|flu|sepsis|antibiotic/.test(l)) return 'Infectious Disease';
  if (/emergency|trauma|accident|critical|icu|resuscitat|fracture|bleed/.test(l)) return 'Emergency';
  return null;
};

  const Appointments = () => {
    const [appointments, setAppointments] = useState([]);
    const [providers, setProviders] = useState([]);
    const [doctorProviderId, setDoctorProviderId] = useState(null);
    const [hospitalProviderId, setHospitalProviderId] = useState(null);
    // Doctor video online presence
    const [isOnlineForVideo, setIsOnlineForVideo] = useState(false);
    const [onlineToggleLoading, setOnlineToggleLoading] = useState(false);
    const heartbeatRef = useRef(null);
    const [providerMap, setProviderMap] = useState({});
    const [providerDetails, setProviderDetails] = useState({});
    const [deptNamesMap, setDeptNamesMap] = useState({});
    const [hospitalMap, setHospitalMap] = useState({});
    const [patientsMap, setPatientsMap] = useState({});
    // Cascading booking selects (patient view)
    const [bookHospitals, setBookHospitals] = useState([]);
    const [bookHospitalId, setBookHospitalId] = useState('');
    const [bookDepts, setBookDepts] = useState([]);
    const [bookDeptId, setBookDeptId] = useState('');
    const [bookDeptLoading, setBookDeptLoading] = useState(false);
    const [bookDoctors, setBookDoctors] = useState([]);
    const [bookDoctorLoading, setBookDoctorLoading] = useState(false);
    const [bookOpen, setBookOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [vitals, setVitals] = useState({ bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' });
    const [selectedLabs, setSelectedLabs] = useState([]);
    const [assignedLabName, setAssignedLabName] = useState('');
    const [labChoice, setLabChoice] = useState('');
    const [templateChoice, setTemplateChoice] = useState('');
    const [labProviders, setLabProviders] = useState([]);
    const [carePlanLabProviders, setCarePlanLabProviders] = useState([]);
    const [selectedLabProviderId, setSelectedLabProviderId] = useState('');
    const [autoMatchedLab, setAutoMatchedLab] = useState(null);
    const [labAddressSearch, setLabAddressSearch] = useState('');
    const [nearbyLabsLoading, setNearbyLabsLoading] = useState(false);
    const [nearbyLabsResults, setNearbyLabsResults] = useState([]);
    const [nearbyLabsError, setNearbyLabsError] = useState('');
    const [editDateTime, setEditDateTime] = useState('');
    const [recordStatus, setRecordStatus] = useState({ type: '', message: '' });
    // Real-time lab acceptance notifications (SSE-driven)
    const labSseRef = useRef(null);
    const activeVisitIdRef = useRef(null);
    const [doctorNotes, setDoctorNotes] = useState('');
    const [diagnosisText, setDiagnosisText] = useState('');
    const [prescriptionText, setPrescriptionText] = useState('');
    const [symptomCategory, setSymptomCategory] = useState('');
    const [drOmOpen, setDrOmOpen] = useState(false);
    const [drOmAppointment, setDrOmAppointment] = useState(null);
    const [drOmInitialSymptom, setDrOmInitialSymptom] = useState('');
    const [drOmFields, setDrOmFields] = useState({ symptoms: '', history: '', medications: '' });
    const [drOmSessionPlans, setDrOmSessionPlans] = useState({});
    const [aiSuggestedText, setAiSuggestedText] = useState('');
    const [aiSaveStatus, setAiSaveStatus] = useState({ type: '', message: '' });
    const [consentStatus, setConsentStatus] = useState({ type: '', message: '' });
    const [consentMap, setConsentMap] = useState({});
    const [labConsentSending, setLabConsentSending] = useState({});
    const [labConsentSent, setLabConsentSent] = useState({});
    const [labConsentDialog, setLabConsentDialog] = useState({ open: false, appointment: null, selectedTests: [] });
    const labConsentAllTests = useMemo(() => [
      'CBC', 'RBS', 'LFT', 'RFT', 'Electrolytes', 'CRP', 'Urine R&M',
      'ECG', 'Cardiac Markers', '2D Echo', 'ESR', 'Serum Calcium',
      'Vitamin D', 'X-ray Chest', 'X-ray Limb', 'CT (affected part)',
      'MRI', 'USG', 'Blood Group & Rh', 'Thyroid Profile', 'VDRL',
      'HBsAg', 'HIV', 'Blood Culture', 'ABG', 'HbA1c', 'Lipid Profile',
    ], []);
    const [formData, setFormData] = useState({
      providerId: '',
      appointmentDate: '',
      type: 'consultation',
      reason: '',
    });
    const [status, setStatus] = useState({ type: '', message: '' });
    const [visitStatus, setVisitStatus] = useState({ type: '', message: '' });
    const [visitRecord, setVisitRecord] = useState(null);
    const [loading, setLoading] = useState(false);
    const [voiceNote, setVoiceNote] = useState({
      transcript: '',
      audioBase64: '',
      mimeType: '',
      recording: false,
      transcribing: false,
      saving: false,
      status: '',
      error: '',
    });
    const [voiceLang, setVoiceLang] = useState('');
    const [statusFilter, setStatusFilter] = useState(() => {
      const params = new URLSearchParams(window.location.search);
      const f = params.get('filter');
      return ['upcoming','served','cancelled','all'].includes(f) ? f : 'upcoming';
    });
    const [highlightedApptId, setHighlightedApptId] = useState(() => {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('apptId');
      return v ? (isNaN(v) ? v : parseInt(v, 10)) : null;
    });
    const [cancelConfirm, setCancelConfirm] = useState({ open: false, appointmentId: null, providerId: null, providerName: '' });
    const [reschedule, setReschedule] = useState({ calDate: '', slots: [], slotsLoading: false, selectedSlot: null, saving: false, error: '' });
    const [admissionsMap, setAdmissionsMap] = useState({}); // { [appointmentId]: { bed_number, admission_number, ... } }
    // Doctor calendar state
    const [calView, setCalView] = useState('month'); // 'month' | 'day' | 'appointments' | 'duty'
    const [calMonth, setCalMonth] = useState(new Date());
    const [calSelectedDay, setCalSelectedDay] = useState(null);
    const [calDayDate, setCalDayDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [apptFilter, setApptFilter] = useState({ status: 'all', hospital: '', type: '', dateFrom: '', dateTo: '' });

    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { patientId: carePlanPatientId } = useParams();
    // carePlanOnly mode: either via /patient/:id/careplan/appointments route or ?carePlanOnly=1 param
    const carePlanOnly = !!carePlanPatientId || searchParams.get('carePlanOnly') === '1';
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const voiceServiceUrl = import.meta.env.VITE_VOICE_SERVICE_URL;
    const mediaRecorderRef = useRef(null);
    const voiceChunksRef = useRef([]);
    const voiceStreamRef = useRef(null);

    const resolveDoctorProviderId = useCallback((appointment) => {
      if (!appointment) return null;
      return appointment.served_by_provider_id || appointment.provider_id || null;
    }, []);

    const getProviderDisplayName = useCallback(
      (appointment) => {
        if (!appointment) return 'Provider';
        const doctorId = resolveDoctorProviderId(appointment);
        const doctorDetails = doctorId ? providerDetails[doctorId] : null;
        if (doctorDetails) {
          const needsSpecialty = doctorDetails.type === 'doctor' && doctorDetails.specialization;
          return needsSpecialty ? `${doctorDetails.displayName} — ${doctorDetails.specialization}` : doctorDetails.displayName;
        }
        if (doctorId && providerMap[doctorId]) return providerMap[doctorId];
        if (appointment.doctor_id && providerMap[appointment.doctor_id]) return providerMap[appointment.doctor_id];
        if (appointment.provider_id && providerMap[appointment.provider_id]) return providerMap[appointment.provider_id];
        const hospitalFallback = appointment.hospital_id
          ? hospitalMap[appointment.hospital_id] || providerDetails[appointment.hospital_id]?.displayName || `Hospital ${appointment.hospital_id}`
          : '';
        if (hospitalFallback) return hospitalFallback;
        return doctorId ? `Provider ${doctorId}` : 'Provider';
      },
      [hospitalMap, providerDetails, providerMap, resolveDoctorProviderId]
    );

    const getProviderAffiliation = useCallback(
      (appointment) => {
        if (!appointment) return '';
        const doctorId = resolveDoctorProviderId(appointment);
        const doctorDetails = doctorId ? providerDetails[doctorId] : null;
        const hospitalId = appointment.hospital_id || doctorDetails?.hospitalId || null;
        const hospitalName = hospitalId
          ? hospitalMap[hospitalId] || providerDetails[hospitalId]?.displayName || `Hospital ${hospitalId}`
          : doctorDetails?.hospitalName;
        const deptName = appointment.department_id
          ? deptNamesMap[appointment.department_id] || `Dept ${appointment.department_id}`
          : null;
        if (!doctorDetails && !appointment.department_id && hospitalName) {
          // Main label already falls back to the hospital; avoid repeating it.
          return '';
        }
        if (hospitalName && deptName) return `${hospitalName} — ${deptName}`;
        if (hospitalName) return hospitalName;
        if (deptName) return deptName;
        return '';
      },
      [deptNamesMap, hospitalMap, providerDetails, resolveDoctorProviderId]
    );

    const canCreate = !carePlanOnly && ['patient', 'admin', 'staff'].includes(user?.role);
    const isDoctor = user?.role === 'doctor';
    const isHospital = user?.role === 'hospital';
    const isPatient = user?.role === 'patient';

    const [patientRespondingId, setPatientRespondingId] = useState(null);

    const handlePatientRespond = async (apptId, accept) => {
      setPatientRespondingId(apptId);
      try {
        await api.patch(`/appointments/${apptId}/status`, { status: accept ? 'scheduled' : 'cancelled' });
        setAppointments((prev) =>
          prev.map((a) => a.id === apptId ? { ...a, status: accept ? 'scheduled' : 'cancelled' } : a)
        );
      } catch (err) {
        console.error('Failed to respond to proposal', err);
      } finally {
        setPatientRespondingId(null);
      }
    };

    const handleCancelAppointment = async (id) => {
      try {
        await api.put(`/appointments/${id}`, { status: 'cancelled' });
        setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)));
      } catch (err) {
        console.error('Failed to cancel appointment', err);
      }
      closeRescheduleDialog();
    };

    // ── Doctor video online presence ─────────────────────────────────────────
    const toggleOnlineForVideo = async () => {
      if (!doctorProviderId || onlineToggleLoading) return;
      setOnlineToggleLoading(true);
      try {
        const action = isOnlineForVideo ? 'go-offline' : 'go-online';
        await api.post(`/providers/${doctorProviderId}/${action}`);
        const nowOnline = !isOnlineForVideo;
        setIsOnlineForVideo(nowOnline);
        if (nowOnline) {
          // Start 30s heartbeat
          heartbeatRef.current = setInterval(async () => {
            try { await api.post(`/providers/${doctorProviderId}/heartbeat`); } catch (_) {}
          }, 30000);
        } else {
          clearInterval(heartbeatRef.current);
        }
      } catch (err) {
        console.error('Failed to toggle online status', err);
      } finally {
        setOnlineToggleLoading(false);
      }
    };

    // Go offline on unmount
    useEffect(() => {
      // Capture token now so cleanup still works after logout clears localStorage
      const token = localStorage.getItem('token');
      return () => {
        clearInterval(heartbeatRef.current);
        if (isOnlineForVideo && doctorProviderId && token) {
          api.post(`/providers/${doctorProviderId}/go-offline`, {}, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
      };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOnlineForVideo, doctorProviderId]);

    // ── Join video call handler ───────────────────────────────────────────────
    const handleJoinVideoCall = async (appointment) => {
      try {
        const res = await api.get(`/appointments/${appointment.id}/video`);
        const session = res.data?.session || res.data;
        const roomId = session?.room_id;
        if (!roomId) { alert('Video session not ready yet.'); return; }
        const role = isDoctor ? 'doctor' : 'patient';
        navigate(`/video-call?room=${roomId}&role=${role}&appointmentId=${appointment.id}`);
      } catch (err) {
        alert('Could not start video session. Please try again.');
      }
    };

    const getNextWeekday = (from = new Date()) => {
      const d = new Date(from);
      d.setDate(d.getDate() + 1);
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
      return d.toISOString().slice(0, 10);
    };

    const closeRescheduleDialog = () => {
      setCancelConfirm({ open: false, appointmentId: null, providerId: null, providerName: '' });
      setReschedule({ calDate: '', slots: [], slotsLoading: false, selectedSlot: null, saving: false, error: '' });
    };

    const fetchRescheduleSlots = async (dateStr, providerId) => {
      if (!dateStr || !providerId) return;
      setReschedule((r) => ({ ...r, slotsLoading: true, slots: [], selectedSlot: null, error: '' }));
      try {
        const res = await api.get('/appointments/available-slots', { params: { providerId, date: dateStr } });
        setReschedule((r) => ({ ...r, slots: res.data.slots || [], slotsLoading: false }));
      } catch {
        setReschedule((r) => ({ ...r, slotsLoading: false, error: 'Could not load available slots.' }));
      }
    };

    const handleReschedule = async () => {
      if (!reschedule.selectedSlot || !cancelConfirm.appointmentId) return;
      setReschedule((r) => ({ ...r, saving: true, error: '' }));
      try {
        await api.put(`/appointments/${cancelConfirm.appointmentId}`, {
          appointmentDate: reschedule.selectedSlot,
          status: 'scheduled',
        });
        setAppointments((prev) =>
          prev.map((a) =>
            a.id === cancelConfirm.appointmentId
              ? { ...a, appointment_date: reschedule.selectedSlot, status: 'scheduled' }
              : a
          )
        );
        closeRescheduleDialog();
      } catch {
        setReschedule((r) => ({ ...r, saving: false, error: 'Failed to reschedule. Please try again.' }));
      }
    };

    const reconcilePastAppointments = async (list) => {
      const now = new Date();
      const past = list.filter((appt) => appt.status === 'scheduled' && new Date(appt.appointment_date) < now);
      if (!past.length) return;
      for (const appt of past) {
        const newStatus = 'served';
        try {
          await api.put(`/appointments/${appt.id}`, { status: newStatus, servedAt: new Date().toISOString() });
          setAppointments((prev) => prev.map((a) => (a.id === appt.id ? { ...a, status: newStatus } : a)));
        } catch (err) {
          console.warn('Could not auto-update appointment status', appt.id, err?.response?.status);
        }
      }
    };

    const labTemplates = useMemo(
      () => [
        { name: 'General Medicine',  items: ['CBC', 'RBS', 'LFT', 'RFT', 'Electrolytes', 'CRP', 'Urine R&M'] },
        { name: 'Cardiology',        items: ['ECG', 'Cardiac Markers', '2D Echo'] },
        { name: 'Orthopaedics',      items: ['CBC', 'ESR', 'CRP', 'Serum Calcium', 'Vitamin D', 'X-ray (affected)'] },
        { name: 'OB/GYN',            items: ['CBC', 'Blood Group & Rh', 'RBS', 'Thyroid Profile', 'Urine R&M', 'VDRL', 'HBsAg', 'HIV'] },
        { name: 'Paediatrics',       items: ['CBC', 'CRP', 'Electrolytes', 'Blood Culture'] },
        { name: 'Emergency',         items: ['CBC', 'RBS', 'RFT', 'Electrolytes', 'ABG'] },
        { name: 'Imaging/Radiology', items: ['X-ray Chest', 'X-ray Limb', 'CT (affected part)', 'MRI', 'USG', 'Mammography', 'DEXA', 'Fluoroscopy'] },
        { name: 'Neurology',         items: ['EEG', 'NCS/EMG', 'Brain MRI', 'Spine MRI', 'CT Brain', 'Lumbar puncture'] },
        { name: 'Pulmonology',       items: ['Spirometry', 'Peak Flow', 'ABG', 'DLCO'] },
        { name: 'Gastroenterology',  items: ['Endoscopy', 'Colonoscopy', 'H. pylori test', 'Liver biopsy'] },
        { name: 'Obstetrics',        items: ['Antenatal profile', 'Anomaly scan', 'Doppler study'] },
        { name: 'Oncology',          items: ['PSA', 'CEA', 'CA-125', 'AFP', 'Tumour markers panel'] },
        { name: 'Microbiology',      items: ['Blood Culture', 'Urine Culture', 'Sputum C&S', 'Wound swab C&S'] },
        { name: 'Allergy',           items: ['Allergy panel', 'Total IgE', 'RAST test'] },
        { name: 'Nephrology',        items: ['Serum Creatinine', 'BUN', 'eGFR', 'Urine Protein', '24h urine protein'] },
      ],
      []
    );

    // Map every individual test name → its lab category for auto-routing
    const TEST_CATEGORY_MAP = useMemo(() => {
      const categoryForTemplate = {
        'General Medicine':  'Biochemistry',
        'Cardiology':        'Cardiology',
        'Orthopaedics':      'Radiology',
        'OB/GYN':            'Obstetrics',
        'Paediatrics':       'Paediatrics',
        'Emergency':         'Biochemistry',
        'Imaging/Radiology': 'Radiology',
        'Neurology':         'Neurology',
        'Pulmonology':       'Pulmonology',
        'Gastroenterology':  'Gastroenterology',
        'Obstetrics':        'Obstetrics',
        'Oncology':          'Oncology',
        'Microbiology':      'Microbiology',
        'Allergy':           'Allergy',
        'Nephrology':        'Nephrology',
      };
      const map = {};
      labTemplates.forEach((tpl) => {
        const cat = categoryForTemplate[tpl.name] || tpl.name;
        tpl.items.forEach((item) => { map[item] = cat; });
      });
      // Extra explicit overrides — do NOT override nephrology-specific tests back to Biochemistry
      ['X-ray Chest', 'X-ray Limb', 'CT (affected part)', 'MRI', 'USG', 'X-ray (affected)',
       'Brain MRI', 'Spine MRI', 'CT Brain', 'Mammography', 'DEXA', 'Fluoroscopy'].forEach((t) => { map[t] = 'Radiology'; });
      ['ECG', 'Cardiac Markers', '2D Echo', 'Echocardiogram', 'Holter monitor'].forEach((t) => { map[t] = 'Cardiology'; });
      ['CBC', 'ESR', 'Blood Group & Rh'].forEach((t) => { map[t] = 'Hematology'; });
      ['RBS', 'LFT', 'RFT', 'Electrolytes', 'CRP', 'Thyroid Profile', 'Serum Calcium', 'Vitamin D'].forEach((t) => { map[t] = 'Biochemistry'; });
      ['Serum Creatinine', 'BUN', 'eGFR', 'Urine Protein', '24h urine protein'].forEach((t) => { map[t] = 'Nephrology'; });
      ['Urine R&M', 'Urine Culture'].forEach((t) => { map[t] = 'Urinalysis'; });
      ['ABG', 'Spirometry', 'Peak Flow', 'DLCO'].forEach((t) => { map[t] = 'Pulmonology'; });
      return map;
    }, [labTemplates]);

    // Auto-detect primary category from selected tests
    const detectedCategory = useMemo(() => {
      if (!selectedLabs.length) return null;
      const counts = {};
      selectedLabs.forEach((name) => {
        const cat = TEST_CATEGORY_MAP[name];
        if (cat) counts[cat] = (counts[cat] || 0) + 1;
      });
      if (!Object.keys(counts).length) return null;
      return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    }, [selectedLabs, TEST_CATEGORY_MAP]);

    // Auto-match lab provider by category — always fresh from API
    useEffect(() => {
      if (!detectedCategory) { setAutoMatchedLab(null); return; }
      let cancelled = false;
      api.get('/providers', { params: { type: 'lab', specialization: detectedCategory } })
        .then((r) => {
          if (!cancelled) setAutoMatchedLab(r.data?.providers?.[0] || null);
        })
        .catch(() => { if (!cancelled) setAutoMatchedLab(null); });
      return () => { cancelled = true; };
    }, [detectedCategory]);

    const allLabs = useMemo(() => {
      const set = new Set();
      labTemplates.forEach((t) => t.items.forEach((i) => set.add(i)));
      return Array.from(set);
    }, [labTemplates]);

    const filteredAppointments = useMemo(() => {
      if (statusFilter === 'upcoming') return appointments.filter((a) => ['scheduled', 'pending', 'confirmed', 'admitted', 'proposed'].includes(a.status));
      if (statusFilter === 'served') return appointments.filter((a) => ['served', 'discharged', 'completed', 'no-show'].includes(a.status));
      if (statusFilter === 'cancelled') return appointments.filter((a) => a.status === 'cancelled');
      return appointments; // 'all'
    }, [appointments, statusFilter]);

    const voiceNoteDataUrl = useMemo(() => {
      if (!voiceNote.audioBase64) return '';
      const type = voiceNote.mimeType || 'audio/webm';
      return `data:${type};base64,${voiceNote.audioBase64}`;
    }, [voiceNote.audioBase64, voiceNote.mimeType]);

    // Sync filter + highlighted appt from URL params (handles back-nav / already-mounted component)
    useEffect(() => {
      const f = searchParams.get('filter');
      if (f && ['upcoming','served','cancelled','all'].includes(f)) {
        setStatusFilter(f);
      }
      const v = searchParams.get('apptId');
      if (v) {
        setHighlightedApptId(isNaN(v) ? v : parseInt(v, 10));
      }
    }, [searchParams]);

    // Scroll to & highlight a specific appointment when arriving from the dashboard
    useEffect(() => {
      if (!highlightedApptId || appointments.length === 0) return;
      const el = document.getElementById(`appt-${highlightedApptId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Remove highlight after 3 seconds
          setTimeout(() => setHighlightedApptId(null), 3000);
        }, 300);
      }
    }, [highlightedApptId, appointments]);

    useEffect(() => {
      if (isDoctor) {
        fetchDoctorProvider();
      } else if (isHospital) {
        fetchHospitalProvider();
      } else {
        fetchAppointments();
      }
      if (canCreate || isDoctor || isHospital) {
        fetchProviders();
      }
      if (isDoctor) {
        fetchPatients();
      }
    }, [user?.role, user?.email]);

    useEffect(() => {
      if (isDoctor && doctorProviderId !== null) {
        fetchAppointments(doctorProviderId);
      }
    }, [doctorProviderId]);

    // ── Auto go-online when doctor's provider ID is resolved ─────────────────
    useEffect(() => {
      if (!isDoctor || !doctorProviderId) return;
      // Capture token now so cleanup still works after logout clears localStorage
      const token = localStorage.getItem('token');
      api.post(`/providers/${doctorProviderId}/go-online`)
        .then(() => {
          setIsOnlineForVideo(true);
          heartbeatRef.current = setInterval(async () => {
            try { await api.post(`/providers/${doctorProviderId}/heartbeat`); } catch (_) {}
          }, 30000);
        })
        .catch(() => {});
      return () => {
        clearInterval(heartbeatRef.current);
        if (token) {
          api.post(`/providers/${doctorProviderId}/go-offline`, {}, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
      };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [doctorProviderId]);

    useEffect(() => {
      if (isHospital && hospitalProviderId !== null) {
        fetchAppointments(hospitalProviderId);
      }
    }, [hospitalProviderId]);

    useEffect(() => {
      hydrateVoiceNoteFromAppointment(selectedAppointment);
    }, [selectedAppointment]);

    useEffect(() => () => cleanupVoiceRecorder(), []);

    // Auto-load next available slots when reschedule dialog opens for doctor/hospital
    useEffect(() => {
      if (cancelConfirm.open && (isDoctor || isHospital) && cancelConfirm.providerId) {
        const nextDay = getNextWeekday();
        setReschedule({ calDate: nextDay, slots: [], slotsLoading: true, selectedSlot: null, saving: false, error: '' });
        fetchRescheduleSlots(nextDay, cancelConfirm.providerId);
      }
    }, [cancelConfirm.open, cancelConfirm.providerId]);

    // Cascade: when hospital changes, load its departments
    useEffect(() => {
      if (bookHospitalId) {
        loadBookDepts(bookHospitalId);
      } else {
        setBookDepts([]);
        setBookDeptId('');
        setBookDoctors([]);
        setFormData((f) => ({ ...f, providerId: '' }));
      }
    }, [bookHospitalId]);

    // Cascade: when dept changes, load its doctors
    useEffect(() => {
      if (bookHospitalId && bookDeptId) {
        loadBookDoctors(bookDeptId);
      } else {
        setBookDoctors([]);
        setFormData((f) => ({ ...f, providerId: '' }));
      }
    }, [bookDeptId]);

    const fetchAppointments = async (providerOverride) => {
      try {
        const params = {};
        if (user?.role === 'patient') {
          params.patientId = user.id;
        } else if (user?.role === 'doctor') {
          const providerIdToUse = providerOverride || doctorProviderId;
          if (providerIdToUse) {
            params.providerId = providerIdToUse;
            // include dept-booked appointments so doctors see their full workload
          }
        } else if (isHospital) {
          const providerIdToUse = providerOverride || hospitalProviderId;
          if (providerIdToUse) {
            params.providerId = providerIdToUse;
          }
        }

        const response = await api.get('/appointments', { params });
        let apptList = response.data.appointments || [];
        if (carePlanOnly) {
          apptList = apptList.filter((a) => a.appointment_source === 'careplan' || a.care_plan_id);
        }
        setAppointments(apptList);
        setAiSuggestedText('');
        setAiSaveStatus({ type: '', message: '' });
        setDrOmAppointment(null);
        setDrOmFields({ symptoms: '', history: '', medications: '' });
        setDrOmSessionPlans({});
        if (isDoctor) {
          await loadPatientsForAppointments(apptList);
          await loadConsentsForAppointments(apptList);
          // Pre-populate lab consent sent state so button stays disabled after reload
          try {
            const providerId = providerOverride || doctorProviderId;
            if (providerId) {
              const lcRes = await api.get('/lab-consent', { params: { doctorId: providerId } });
              const sentMap = {};
              (lcRes.data.requests || []).forEach((r) => {
                if (r.appointment_id) sentMap[r.appointment_id] = true;
              });
              setLabConsentSent(sentMap);
            }
          } catch (_) {}
        }
        await reconcilePastAppointments(apptList);

        // Load admission/bed data for any admitted appointments
        const admittedList = apptList.filter((a) => a.status === 'admitted');
        if (admittedList.length) {
          const map = {};
          await Promise.allSettled(
            admittedList.map(async (a) => {
              try {
                const r = await api.get('/beds/admissions', { params: { appointmentId: a.id, status: 'ADMITTED' } });
                const adm = (r.data?.admissions || [])[0];
                if (adm) map[a.id] = adm;
              } catch (_) {}
            })
          );
          setAdmissionsMap(map);
        }
      } catch (error) {
        console.error('Error fetching appointments:', error);
      }
    };

    const requestConsent = async (appointment) => {
      if (!doctorProviderId || !appointment?.patient_id) return;
      setConsentStatus({ type: '', message: '' });
      try {
        await api.post('/consents/request', {
          patientId: appointment.patient_id,
          providerId: doctorProviderId,
          consentType: 'records_view',
          purpose: 'Review past visits for continuity of care',
          durationMinutes: 10,
        });
        setConsentStatus({ type: 'success', message: 'Consent request sent to patient.' });
      } catch (err) {
        setConsentStatus({ type: 'error', message: 'Could not send consent request.' });
      }
    };

    const openLabConsentDialog = async (appointment) => {
      if (!doctorProviderId || !appointment?.patient_id) return;
      // Open immediately with empty list so UI feels responsive
      setLabConsentDialog({ open: true, appointment, selectedTests: [], loading: true });
      try {
        // Pre-populate from labs already saved for this appointment
        const res = await api.get('/labs', { params: { appointmentId: appointment.id } });
        const existing = (res.data.records || []).map((l) => l.name).filter(Boolean);
        setLabConsentDialog((d) => ({ ...d, selectedTests: existing, loading: false }));
      } catch (_) {
        setLabConsentDialog((d) => ({ ...d, loading: false }));
      }
    };

    const sendLabConsent = async () => {
      const { appointment, selectedTests } = labConsentDialog;
      if (!appointment) return;
      setLabConsentDialog((d) => ({ ...d, open: false }));
      setLabConsentSending((p) => ({ ...p, [appointment.id]: true }));
      try {
        // 1. Sync any newly added/changed tests into the labs table
        if (selectedTests.length > 0) {
          await api.post('/labs/sync', {
            patientId:     appointment.patient_id,
            providerId:    doctorProviderId,
            appointmentId: appointment.id,
            visitDate:     new Date().toISOString().split('T')[0],
            labs:          selectedTests.map((name) => ({ name })),
          });
        }
        // 2. Create consent request — backend auto-populates lab_ids from labs table
        await api.post('/lab-consent', {
          appointmentId: appointment.id,
          patientId:     appointment.patient_id,
          doctorId:      doctorProviderId,
        });
        setLabConsentSent((p) => ({ ...p, [appointment.id]: true }));
        setConsentStatus({ type: 'success', message: 'Lab consent request sent — patient will select a diagnostic lab.' });
      } catch (err) {
        setConsentStatus({ type: 'error', message: err.response?.data?.error || 'Could not send lab consent request.' });
      } finally {
        setLabConsentSending((p) => ({ ...p, [appointment.id]: false }));
      }
    };

    const fetchProviders = async () => {
      try {
        const response = await api.get('/providers');
        const all = response.data.providers || [];

        const doctorsAndHospitals = all.filter((p) => p.type === 'doctor' || p.type === 'hospital');
        const bookingList = isHospital && user?.email
          ? doctorsAndHospitals.filter((p) => p.type === 'hospital' && p.email && p.email.toLowerCase() === user.email.toLowerCase())
          : doctorsAndHospitals;

        const hospitalsById = all
          .filter((p) => p.type === 'hospital')
          .reduce((acc, p) => {
            acc[p.id] = p.name || p.full_name || p.email || `Hospital ${p.id}`;
            return acc;
          }, {});

        const detailMap = all.reduce((acc, p) => {
          const displayName = p.name || p.full_name || p.email || `Provider ${p.id}`;
          const hospitalId = p.hospital_id || p.hospitalId || null;
          const hospitalName = p.type === 'hospital' ? displayName : hospitalsById[hospitalId];
          acc[p.id] = {
            displayName,
            type: p.type,
            hospitalId,
            hospitalName,
            specialization: p.specialization || p.speciality || '',
          };
          return acc;
        }, {});

        setHospitalMap(hospitalsById);
        setProviderDetails(detailMap);
        setProviders(bookingList);
        const map = Object.entries(detailMap).reduce((acc, [id, val]) => {
          const needsSpecialty = val.type === 'doctor' && val.specialization;
          acc[id] = needsSpecialty ? `${val.displayName} — ${val.specialization}` : val.displayName;
          return acc;
        }, {});
        setProviderMap(map);

        // Build dept name map by fetching departments for each hospital
        const hospitalIds = Object.keys(hospitalsById);
        if (hospitalIds.length) {
          const deptResults = await Promise.allSettled(
            hospitalIds.map((hid) =>
              api.get(`/providers/${hid}/departments`).then((r) => r.data?.departments || [])
            )
          );
          const deptMap = {};
          deptResults.forEach((result) => {
            if (result.status === 'fulfilled') {
              (result.value || []).forEach((d) => {
                deptMap[d.id] = d.name;
              });
            }
          });
          setDeptNamesMap(deptMap);
        }

        // Populate hospital list for cascading booking form
        const hospitals = all
          .filter((p) => p.type === 'hospital')
          .sort((a, b) => (a.name || a.email || '').localeCompare(b.name || b.email || ''));
        setBookHospitals(hospitals);

        // Populate lab provider list for the scheduled-visit labs section
        const labs = all
          .filter((p) => p.type === 'lab' && p.is_active !== false)
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setLabProviders(labs);
      } catch (error) {
        console.error('Error fetching providers:', error);
      }
    };

    const loadBookDepts = async (hospitalProviderId) => {
      setBookDeptLoading(true);
      setBookDepts([]);
      setBookDeptId('');
      setBookDoctors([]);
      setFormData((f) => ({ ...f, providerId: '' }));
      try {
        const res = await api.get(`/providers/${hospitalProviderId}/departments`);
        let depts = res.data?.departments || [];
        if (!depts.length) {
          // Fallback: full catalog
          const cat = await api.get('/departments');
          depts = cat.data?.departments || [];
        }
        setBookDepts(depts.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
      } catch (err) {
        console.error('Failed to load departments', err);
      } finally {
        setBookDeptLoading(false);
      }
    };

    const loadBookDoctors = async (deptId) => {
      setBookDoctorLoading(true);
      setBookDoctors([]);
      setFormData((f) => ({ ...f, providerId: '' }));
      try {
        const res = await api.get('/providers', { params: { departmentId: deptId, type: 'doctor' } });
        const docs = res.data?.providers || [];
        setBookDoctors(docs.sort((a, b) => (a.name || a.email || '').localeCompare(b.name || b.email || '')));
      } catch (err) {
        console.error('Failed to load doctors', err);
      } finally {
        setBookDoctorLoading(false);
      }
    };

    const fetchPatients = async () => {
      try {
        const res = await api.get('/users', { params: { role: 'patient' } });
        const users = res.data?.users || [];
        const map = users.reduce((acc, u) => {
          const name = `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''}`.trim() || u.email || `Patient ${u.id}`;
          acc[u.id] = { name, avatar: u.avatar || null };
          return acc;
        }, {});
        setPatientsMap(map);
      } catch (error) {
        console.error('Error fetching patients:', error);
      }
    };

    const fetchDoctorProvider = async () => {
      try {
        const response = await api.get('/providers');
        const list = response.data.providers || [];
        const match = list.find(
          (p) => p.type === 'doctor' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
        );
        setDoctorProviderId(match ? match.id : null);
      } catch (error) {
        console.error('Error locating provider for doctor:', error);
        setDoctorProviderId(null);
      }
    };

    const fetchHospitalProvider = async () => {
      try {
        const response = await api.get('/providers');
        const list = response.data.providers || [];
        const match = list.find(
          (p) => p.type === 'hospital' && p.email && user?.email && p.email.toLowerCase() === user.email.toLowerCase()
        );
        setHospitalProviderId(match ? match.id : null);
      } catch (error) {
        console.error('Error locating provider for hospital:', error);
        setHospitalProviderId(null);
      }
    };

    const loadConsentsForAppointments = async (list) => {
      if (!isDoctor || !doctorProviderId) return;
      const patientIds = [...new Set(list.map((a) => a.patient_id).filter(Boolean))];
      if (!patientIds.length) return;
      try {
        const results = await Promise.all(
          patientIds.map(async (pid) => {
            try {
              const res = await api.get('/consents', {
                params: {
                  patientId: pid,
                  providerId: doctorProviderId,
                  consentType: 'records_view',
                  status: 'active',
                },
              });
              const list = res.data?.consents || [];
              const active = list.find((c) => !c.expires_at || new Date(c.expires_at).getTime() > Date.now());
              return { pid, consent: active || null };
            } catch (err) {
              return { pid, consent: null };
            }
          })
        );
        const map = results.reduce((acc, { pid, consent }) => {
          if (consent) acc[pid] = consent;
          return acc;
        }, {});
        setConsentMap(map);
      } catch (err) {
        console.warn('Could not load consent statuses');
      }
    };

    const formatPatientName = (u) => {
      const name = `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''}`.trim();
      return name || u.email || `Patient ${u.id}`;
    };

    const loadPatientsForAppointments = async (list) => {
      const missingIds = [...new Set(list.map((a) => a.patient_id).filter(Boolean))].filter((id) => !patientsMap[id]);
      if (!missingIds.length) return;
      try {
        const results = await Promise.all(
          missingIds.map(async (id) => {
            try {
              const res = await api.get(`/users/${id}`);
              return { id, user: res.data?.user || res.data };
            } catch (err) {
              console.error('Error fetching patient', id, err?.response?.status);
              return null;
            }
          })
        );
        const additions = results.filter(Boolean).reduce((acc, entry) => {
          const u = entry.user || {};
          acc[entry.id] = { name: formatPatientName(u), avatar: u.avatar || null };
          return acc;
        }, {});
        if (Object.keys(additions).length) {
          setPatientsMap((prev) => ({ ...prev, ...additions }));
        }
      } catch (error) {
        console.error('Error loading patients for appointments:', error);
      }
    };

    const formatForInput = (dateString) => {
      if (!dateString) return '';
      try {
        return format(new Date(dateString), "yyyy-MM-dd'T'HH:mm");
      } catch (e) {
        return '';
      }
    };

    const blobToBase64 = (blob) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result || '';
          if (typeof result === 'string') {
            const [, b64 = result] = result.split(',');
            resolve(b64);
          } else {
            resolve('');
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

    const handleCreate = async (e) => {
      e.preventDefault();
      if (!formData.providerId || !formData.appointmentDate) {
        setStatus({ type: 'error', message: 'Provider and date/time are required.' });
        return;
      }

      setLoading(true);
      setStatus({ type: '', message: '' });

      try {
        const payload = {
          patientId: Number(user.id),
          providerId: Number(formData.providerId),
          appointmentDate: new Date(formData.appointmentDate).toISOString(),
          type: formData.type,
          reason: formData.reason,
          status: 'pending',
        };

        await api.post('/appointments', payload);
        setStatus({ type: 'success', message: 'Appointment request sent! Awaiting doctor approval.' });
        setFormData({ providerId: '', appointmentDate: '', type: 'consultation', reason: '' });
        setBookHospitalId('');
        setBookDeptId('');
        setBookDepts([]);
        setBookDoctors([]);
        fetchAppointments();
      } catch (error) {
        const message = error.response?.data?.error || 'Could not create appointment';
        setStatus({ type: 'error', message });
      } finally {
        setLoading(false);
      }
    };

    const handleUpdateAppointment = async () => {
      if (!selectedAppointment || !editDateTime) return;
      setVisitStatus({ type: '', message: '' });
      try {
        const newDateIso = new Date(editDateTime).toISOString();
        const res = await api.put(`/appointments/${selectedAppointment.id}`, {
          appointmentDate: newDateIso,
        });
        setVisitStatus({ type: 'success', message: 'Appointment updated and patient will be notified.' });
        const updated = res.data?.appointment || { ...selectedAppointment, appointment_date: newDateIso };
        setSelectedAppointment(updated);
        fetchAppointments();
      } catch (error) {
        const message = error.response?.data?.error || 'Could not update appointment';
        setVisitStatus({ type: 'error', message });
      }
    };

    const startVoiceRecording = async () => {
      if (!canEditVisit || voiceNote.recording) return;
      if (!navigator?.mediaDevices?.getUserMedia) {
        setVoiceNote((prev) => ({ ...prev, error: 'Browser microphone APIs are not supported.' }));
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        voiceStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        voiceChunksRef.current = [];
        recorder.ondataavailable = (event) => {
          if (event?.data && event.data.size > 0) {
            voiceChunksRef.current.push(event.data);
          }
        };
        recorder.onstop = async () => {
          try {
            const mimeType = recorder.mimeType || 'audio/webm';
            const blob = new Blob(voiceChunksRef.current, { type: mimeType });
            voiceChunksRef.current = [];
            const base64 = await blobToBase64(blob);
            setVoiceNote((prev) => ({
              ...prev,
              recording: false,
              audioBase64: base64,
              mimeType,
              status: 'Recording captured. Ready to transcribe or save.',
              error: '',
            }));
          } catch (err) {
            setVoiceNote((prev) => ({ ...prev, recording: false, error: 'Could not process captured audio.' }));
          } finally {
            cleanupVoiceRecorder();
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setVoiceNote((prev) => ({ ...prev, recording: true, status: 'Recording... speak now.', error: '' }));
      } catch (err) {
        cleanupVoiceRecorder();
        setVoiceNote((prev) => ({ ...prev, recording: false, error: 'Microphone permission denied or unavailable.' }));
      }
    };

    const stopVoiceRecording = () => {
      if (!voiceNote.recording) return;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (voiceStreamRef.current) {
        voiceStreamRef.current.getTracks().forEach((track) => track.stop());
        voiceStreamRef.current = null;
      }
      setVoiceNote((prev) => ({ ...prev, status: 'Processing audio...', recording: false }));
    };

    const transcribeVoiceNote = async () => {
      if (!voiceNote.audioBase64) {
        setVoiceNote((prev) => ({ ...prev, error: 'Record audio before running transcription.' }));
        return;
      }
      setVoiceNote((prev) => ({ ...prev, transcribing: true, error: '', status: 'Transcribing audio...' }));
      try {
        const response = await api.post('/voice-symptoms/transcribe', {
          audioContent: voiceNote.audioBase64,
          mimeType: voiceNote.mimeType || 'audio/webm',
          translateToEnglish: true,
          ...(voiceLang ? { languageCode: voiceLang } : {}),
        });
        const data = response.data;
        const text = data?.translatedText || data?.originalText || '';
        setVoiceNote((prev) => ({
          ...prev,
          transcribing: false,
          transcript: text,
          status: 'Transcription complete. Review before saving.',
        }));
      } catch (err) {
        // FastAPI validation errors return detail as an array; ensure we always
        // store a plain string so React can render it without throwing.
        const raw =
          err?.response?.data?.detail ||
          err?.response?.data?.error ||
          err?.message ||
          'Could not transcribe audio. Ensure the voice service is reachable.';
        const detail =
          typeof raw === 'string'
            ? raw
            : Array.isArray(raw)
            ? raw.map((e) => e?.msg || JSON.stringify(e)).join('; ')
            : JSON.stringify(raw);
        setVoiceNote((prev) => ({
          ...prev,
          transcribing: false,
          error: detail,
        }));
      }
    };

    const saveVoiceNote = async () => {
      if (!selectedAppointment) return;
      if (!voiceNote.audioBase64 && !voiceNote.transcript) {
        setVoiceNote((prev) => ({ ...prev, error: 'Record audio or add a transcript before saving.' }));
        return;
      }
      setVoiceNote((prev) => ({ ...prev, saving: true, error: '', status: 'Saving voice note...' }));
      try {
        const res = await api.put(`/appointments/${selectedAppointment.id}/voice-note`, {
          ...(voiceNote.transcript ? { transcript: voiceNote.transcript } : {}),
          ...(voiceNote.audioBase64 ? { audioBase64: voiceNote.audioBase64 } : {}),
          ...(voiceNote.mimeType ? { mimeType: voiceNote.mimeType } : {}),
        });
        const updated = res.data?.appointment || null;
        if (updated) {
          setAppointments((prev) => prev.map((appt) => (appt.id === updated.id ? updated : appt)));
          setSelectedAppointment(updated);
        }
        setVoiceNote((prev) => ({ ...prev, saving: false, status: 'Voice note saved to this visit.' }));
      } catch (error) {
        const message = error.response?.data?.error || 'Could not save voice note.';
        setVoiceNote((prev) => ({ ...prev, saving: false, error: message }));
      }
    };

    const getStatusColor = (status) => {
      switch (status) {
        case 'scheduled':
          return 'primary';
        case 'served':
          return 'success';
        case 'completed':
          return 'success';
        case 'cancelled':
          return 'error';
        case 'admitted':
          return 'warning';
        case 'discharged':
          return 'default';
        case 'pending':
          return 'warning';
        case 'proposed':
          return 'info';
        default:
          return 'default';
      }
    };

    const canEditVisit = selectedAppointment?.status === 'scheduled' || selectedAppointment?.status === 'rescheduled';

    const cleanupVoiceRecorder = () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (voiceStreamRef.current) {
        voiceStreamRef.current.getTracks().forEach((track) => track.stop());
        voiceStreamRef.current = null;
      }
      mediaRecorderRef.current = null;
      voiceChunksRef.current = [];
    };

    const resetVoiceNoteState = (overrides = {}) => {
      cleanupVoiceRecorder();
      setVoiceNote({
        transcript: '',
        audioBase64: '',
        mimeType: '',
        recording: false,
        transcribing: false,
        saving: false,
        status: '',
        error: '',
        ...overrides,
      });
    };

    const hydrateVoiceNoteFromAppointment = (appointment) => {
      if (!appointment) {
        resetVoiceNoteState();
        return;
      }
      setVoiceNote((prev) => ({
        ...prev,
        transcript: appointment.voice_note_transcript || '',
        audioBase64: appointment.voice_note_audio_base64 || '',
        mimeType: appointment.voice_note_mime_type || prev.mimeType,
        recording: false,
        transcribing: false,
        saving: false,
      }));
    };

    const resetVisitState = () => {
      setVitals({ bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' });
      setSelectedLabs([]);
      setAssignedLabName('');
      setLabChoice('');
      setTemplateChoice('');
      setSelectedLabProviderId('');
      setLabAddressSearch('');
      setNearbyLabsResults([]);
      setNearbyLabsError('');
      setCarePlanLabProviders([]);
      setDoctorNotes('');
      setDiagnosisText('');
      setPrescriptionText('');
      setSymptomCategory('');
      resetVoiceNoteState();
      setAiSuggestedText('');
      setDrOmFields({ symptoms: '', history: '', medications: '' });
    };

    const openVisit = async (appointment) => {
      activeVisitIdRef.current = appointment.id;
      resetVisitState();
      setSelectedAppointment(appointment);
      setEditDateTime(formatForInput(appointment.appointment_date));
      setVisitStatus({ type: '', message: '' });
      setVisitRecord(null);
      if (appointment.care_plan_id) {
        try {
          const r = await api.get(`/care-plans/${appointment.care_plan_id}`);
          const labs = (r.data?.providers || [])
            .filter((p) => p.provider_type === 'lab' && p.is_active !== false);
          setCarePlanLabProviders(labs.map((l) => ({ id: l.provider_ref_id, name: l.provider_name })));
          if (appointment.care_plan_lab_id) {
            setSelectedLabProviderId(String(appointment.care_plan_lab_id));
          }
        } catch (_) {
          setCarePlanLabProviders([]);
        }
      } else {
        setCarePlanLabProviders([]);
      }
      await loadVisitRecord(appointment);
      await loadAiAssistRecord(appointment);
    };

    const closeVisit = () => {
      setSelectedAppointment(null);
      setVisitStatus({ type: '', message: '' });
      setRecordStatus({ type: '', message: '' });
      setVisitRecord(null);
    };

    const handleFindNearbyLabs = async () => {
      if (!labAddressSearch.trim()) return;
      setNearbyLabsLoading(true);
      setNearbyLabsError('');
      setNearbyLabsResults([]);

      // Always filter registered labs by name/city/specialization matching the search term.
      // These are merged with geo results so labs without coordinates but matching the
      // city/name are never silently dropped.
      const filterByName = (term) => {
        const q = term.trim().toLowerCase();
        return labProviders.filter(
          (lp) =>
            lp.name?.toLowerCase().includes(q) ||
            lp.city?.toLowerCase().includes(q) ||
            lp.specialization?.toLowerCase().includes(q)
        );
      };

      // Merge geo results (have distance) with name-matched ones (no distance).
      // Geo results come first; name-matched that weren't already found geo are appended.
      const mergeResults = (geoLabs, namedLabs) => {
        const geoIds = new Set(geoLabs.map((l) => l.id));
        return [...geoLabs, ...namedLabs.filter((l) => !geoIds.has(l.id))];
      };

      try {
        let lat = null, lng = null;
        const googleKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
        if (googleKey) {
          // Google Maps Geocoding API
          const geoRes = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(labAddressSearch)}&key=${googleKey}`
          );
          const geoData = await geoRes.json();
          if (geoData.status === 'OK' && geoData.results?.length) {
            ({ lat, lng } = geoData.results[0].geometry.location);
          }
        } else {
          // Nominatim fallback — no API key required
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(labAddressSearch)}&format=json&limit=1`,
            { headers: { 'Accept-Language': 'en', 'User-Agent': 'GeoMedico/1.0' } }
          );
          const geoData = await geoRes.json();
          if (geoData?.length) {
            lat = parseFloat(geoData[0].lat);
            lng = parseFloat(geoData[0].lon);
          }
        }

        // Always collect name/city matches
        const named = filterByName(labAddressSearch);

        if (lat !== null && lng !== null) {
          // Geocoding succeeded — run geo search AND merge with name matches
          const res = await api.get('/providers/nearby', {
            params: { latitude: lat, longitude: lng, type: 'lab', radius: 50 },
          });
          const geoLabs = res.data.providers || [];
          const merged = mergeResults(geoLabs, named);

          if (merged.length) {
            setNearbyLabsResults(merged);
            if (geoLabs.length === 0 && named.length > 0) {
              setNearbyLabsError(`No labs with GPS data found nearby. Showing ${named.length} registered lab(s) matching "${labAddressSearch}".`);
            }
          } else if (labProviders.length) {
            setNearbyLabsResults(labProviders);
            setNearbyLabsError('No matching labs found. Showing all registered labs — select one below.');
          } else {
            setNearbyLabsError('No registered labs found. Please ask your administrator to add lab providers.');
          }
        } else {
          // Geocoding failed — rely entirely on name/city match
          if (named.length) {
            setNearbyLabsResults(named);
            setNearbyLabsError(`Address not recognised as a location. Showing ${named.length} lab(s) matching "${labAddressSearch}".`);
          } else {
            setNearbyLabsError('No address or lab name matched. Try a city, postcode, or part of a lab name.');
          }
        }
      } catch {
        setNearbyLabsError('Search failed. Please try again.');
      } finally {
        setNearbyLabsLoading(false);
      }
    };

    const handleUseMyLocation = () => {
      if (!navigator.geolocation) {
        setNearbyLabsError('Geolocation is not supported by this browser.');
        return;
      }
      setNearbyLabsLoading(true);
      setNearbyLabsError('');
      setNearbyLabsResults([]);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await api.get('/providers/nearby', {
              params: { latitude, longitude, type: 'lab', radius: 50 },
            });
            const labs = res.data.providers || [];
            if (!labs.length) {
              // No labs have coordinates stored yet — fall back to full registered list
              if (labProviders.length) {
                setNearbyLabsResults(labProviders);
                setNearbyLabsError('No labs with location data found nearby. Showing all registered labs — select one below.');
              } else {
                setNearbyLabsError('No registered labs found. Please ask your administrator to add lab providers.');
              }
            } else {
              setNearbyLabsResults(labs);
            }
          } catch {
            setNearbyLabsError('Search failed. Please try again.');
          } finally {
            setNearbyLabsLoading(false);
          }
        },
        () => {
          setNearbyLabsError('Location access denied. Enter an address above instead.');
          setNearbyLabsLoading(false);
        },
        { timeout: 10000 }
      );
    };

    const loadVisitRecord = async (appointment) => {
      try {
        const res = await api.get('/medical-records', {
          params: {
            patientId: appointment.patient_id,
            providerId: appointment.doctor_id,
            recordType: 'visit',
            appointmentId: appointment.id,
          },
        });
        const rec = (res.data?.records || [])[0] || null;
        // Guard: discard if user already switched to a different appointment
        if (activeVisitIdRef.current !== appointment.id) return;
        setVisitRecord(rec);
        if (rec?.diagnosis) setDiagnosisText(rec.diagnosis);
        else setDiagnosisText('');
        if (rec?.prescription_text) setPrescriptionText(rec.prescription_text);
        else setPrescriptionText('');
        if (rec?.symptom_category) {
          setSymptomCategory(rec.symptom_category);
        }
        if (rec?.aiSuggested || rec?.ai_suggested) {
          setAiSuggestedText(rec.aiSuggested || rec.ai_suggested);
        } else if (drOmSessionPlans[appointment.id]?.plan) {
          setAiSuggestedText(drOmSessionPlans[appointment.id].plan);
          setDrOmFields((prev) => ({ ...prev, ...drOmSessionPlans[appointment.id].fields }));
        } else {
          setAiSuggestedText('');
        }

        await loadLabsForVisit(appointment, rec?.id);
        await loadVitalsForVisit(appointment, rec?.id);

        // Preload labs for display when read-only
        if (!canEditVisit && rec?.lab_results) {
          try {
            const labsParsed = Array.isArray(rec.lab_results)
              ? rec.lab_results
              : JSON.parse(rec.lab_results);
            if (Array.isArray(labsParsed)) {
              setSelectedLabs(labsParsed);
            }
          } catch (err) {
            // ignore parse errors
          }
        }
      } catch (err) {
        setVisitRecord(null);
      }
    };

    const loadAiAssistRecord = async (appointment) => {
      try {
        const res = await api.get('/medical-records', {
          params: {
            patientId: appointment.patient_id,
            providerId: appointment.doctor_id,
            recordType: 'ai_assist',
            appointmentId: appointment.id,
          },
        });
        const rec = (res.data?.records || [])[0] || null;
        if (rec?.aiSuggested || rec?.ai_suggested) {
          setAiSuggestedText(rec.aiSuggested || rec.ai_suggested);
        } else if (drOmSessionPlans[appointment.id]?.plan) {
          setAiSuggestedText(drOmSessionPlans[appointment.id].plan);
          setDrOmFields((prev) => ({ ...prev, ...drOmSessionPlans[appointment.id].fields }));
        } else {
          setAiSuggestedText('');
        }
      } catch (err) {
        setAiSuggestedText('');
      }
    };

    const loadLabsForVisit = async (appointment, medicalRecordId) => {
      const visitDateStr = format(new Date(appointment.appointment_date), 'yyyy-MM-dd');
      try {
        const res = await api.get('/labs', {
          params: {
            medicalRecordId,
            patientId: appointment.patient_id,
            providerId: appointment.provider_id,
            appointmentId: appointment.id,
            visitDate: visitDateStr,
          },
        });
        const labs = res.data?.records || [];
        if (labs.length) {
          setSelectedLabs(labs.map((l) => l.name || l.test || l.lab || 'Lab/Imaging'));
          const firstLab = labs[0];
          if (firstLab?.assigned_lab_provider_id) {
            setSelectedLabProviderId(String(firstLab.assigned_lab_provider_id));
          }
        }
        // Fetch assigned lab name from consent request for this appointment
        try {
          const cRes = await api.get('/lab-consent', { params: { appointmentId: appointment.id } });
          const requests = cRes.data?.requests || [];
          const consented = requests.find((r) => r.selected_lab_provider_id && r.selected_lab_name);
          if (consented?.selected_lab_name) {
            setAssignedLabName(consented.selected_lab_name);
          } else {
            setAssignedLabName('');
          }
        } catch (_) { setAssignedLabName(''); }
      } catch (err) {
        // ignore
      }
    };

    const loadVitalsForVisit = async (appointment, medicalRecordId) => {
      const visitDateStr = format(new Date(appointment.appointment_date), 'yyyy-MM-dd');
      try {
        const res = await api.get('/vitals', {
          params: {
            medicalRecordId,
            patientId: appointment.patient_id,
            providerId: appointment.provider_id,
            appointmentId: appointment.id,
            visitDate: visitDateStr,
          },
        });
        const vit = (res.data?.records || [])[0];
        if (vit) {
          setVitals({
            bp: vit.bp || '',
            hr: vit.hr || '',
            spo2: vit.spo2 || '',
            temp: vit.temp || '',
            weight: vit.weight || '',
            height: vit.height || '',
          });
        }
      } catch (err) {
        // ignore
      }
    };

    const addLab = (lab) => {
      if (!lab) return;
      setSelectedLabs((prev) => (prev.includes(lab) ? prev : [...prev, lab]));
      setLabChoice('');
    };

    const applyTemplate = (templateName) => {
      setTemplateChoice(templateName);
      const template = labTemplates.find((t) => t.name === templateName);
      if (!template) return;
      setSelectedLabs((prev) => {
        const merged = new Set([...prev, ...template.items]);
        return Array.from(merged);
      });
    };

    const findExistingRecord = async ({ patientId, providerId, recordType, visitDate, appointmentId }) => {
      try {
        // First try strict appointment match
        const primary = await api.get('/medical-records', {
          params: {
            patientId,
            providerId,
            recordType,
            appointmentId,
          },
        });
        const primaryList = primary.data?.records || [];
        if (primaryList.length) return primaryList[0];

        // Only fall back to date match when there is no appointmentId (or none found and no appointmentId was provided)
        if (!appointmentId) {
          const res = await api.get('/medical-records', {
            params: {
              patientId,
              providerId,
              recordType,
              dateFrom: visitDate,
              dateTo: visitDate,
            },
          });
          const list = res.data?.records || [];
          if (list.length) return list[0];
        }

        return null;
      } catch (err) {
        return null;
      }
    };

    const findExistingPrescription = async ({ appointmentId, patientId, providerId, visitDate }) => {
      try {
        const res = await api.get('/prescriptions', {
          params: { appointmentId, patientId, providerId, visitDate },
        });
        const list = res.data?.records || [];
        return list.length ? list[0] : null;
      } catch (err) {
        return null;
      }
    };

    const handleSaveRecord = async () => {
      if (!selectedAppointment) return;
      setRecordStatus({ type: '', message: '' });
      const visitDateStr = format(new Date(selectedAppointment.appointment_date), 'yyyy-MM-dd');
      const vitalsSummary = Object.entries(vitals)
        .filter(([, val]) => val)
        .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
        .join(' | ');

      const notesPart = doctorNotes ? `Notes: ${doctorNotes}` : '';
      const rxPart = prescriptionText ? `Rx: ${prescriptionText}` : '';
      const voicePart = voiceNote.transcript ? `Voice note: ${voiceNote.transcript}` : '';
      const detailParts = [selectedAppointment.reason || 'Visit', vitalsSummary, notesPart, rxPart, voicePart].filter(Boolean);
      const combinedDescription = detailParts.join(' | ');

      const payload = {
        patientId: selectedAppointment.patient_id,
        doctorId: selectedAppointment.doctor_id || selectedAppointment.provider_id,
        ...(selectedAppointment.provider_id ? { providerId: selectedAppointment.provider_id } : {}),
        appointmentId: selectedAppointment.id,
        recordType: 'visit',
        title: `Visit on ${format(new Date(selectedAppointment.appointment_date), 'PPpp')}`,
        description: combinedDescription || 'Visit',
        diagnosis: diagnosisText || selectedAppointment.reason || undefined,
        labResults: selectedLabs.length ? JSON.stringify(selectedLabs) : null,
        medications: null,
        aiSuggested: aiSuggestedText || undefined,
        aiSymptoms: drOmFields.symptoms || undefined,
        aiHistory: drOmFields.history || undefined,
        aiMeds: drOmFields.medications || undefined,
        visitDate: visitDateStr,
        isSensitive: false,
        voiceTranscript: voiceNote.transcript || undefined,
        symptomCategory: symptomCategory || undefined,
      };

      try {
        let savedRecord = null;
        const existing = await findExistingRecord({
          patientId: selectedAppointment.patient_id,
          providerId: selectedAppointment.doctor_id,
          recordType: 'visit',
          visitDate: visitDateStr,
          appointmentId: selectedAppointment.id,
        });
        if (existing?.id) {
          const res = await api.put(`/medical-records/${existing.id}`, payload);
          savedRecord = res.data?.record || existing;
          setRecordStatus({ type: 'success', message: 'Updated visit record for this appointment date.' });
        } else {
          const res = await api.post('/medical-records', payload);
          savedRecord = res.data?.record || null;
          setRecordStatus({ type: 'success', message: 'Saved to medical records and patient will see the update.' });
        }

        // Also persist a prescription record separately when prescription text is present
        if (prescriptionText) {
          const rxPayload = {
            medicalRecordId: savedRecord?.id || existing?.id || null,
            patientId: selectedAppointment.patient_id,
            providerId: selectedAppointment.doctor_id,
            appointmentId: selectedAppointment.id,
            visitDate: visitDateStr,
            prescriptionText,
            aiSuggested: aiSuggestedText || undefined,
            aiSymptoms: drOmFields.symptoms || undefined,
            aiHistory: drOmFields.history || undefined,
            aiMeds: drOmFields.medications || undefined,
          };
          try {
            const existingRx = await findExistingPrescription({
              appointmentId: selectedAppointment.id,
              patientId: selectedAppointment.patient_id,
              providerId: selectedAppointment.doctor_id,
              visitDate: visitDateStr,
            });
            if (existingRx?.id) {
              await api.put(`/prescriptions/${existingRx.id}`, rxPayload);
            } else {
              await api.post('/prescriptions', rxPayload);
            }
          } catch (err) {
            console.warn('Could not save prescription record', err?.response?.status);
          }
        }

        try {
          if (selectedLabs.length > 0) {
            // Resolve which lab provider to use:
            // 1. Explicitly selected by doctor  2. Auto-matched by category  3. null (stored unassigned)
            const effectiveLabProviderId = selectedLabProviderId
              ? parseInt(selectedLabProviderId, 10)
              : autoMatchedLab?.id || null;

            await api.post('/labs/sync', {
              medicalRecordId: savedRecord?.id || existing?.id || null,
              patientId: selectedAppointment.patient_id,
              providerId: selectedAppointment.doctor_id || selectedAppointment.provider_id,
              appointmentId: selectedAppointment.id,
              visitDate: visitDateStr,
              labs: selectedLabs.map((name) => ({ name })),
              ...(effectiveLabProviderId ? { labProviderId: effectiveLabProviderId } : {}),
            });

            // Create / find the lab order — backend auto-links tests and auto-routes by category
            api.post('/lab-orders', {
              appointmentId: selectedAppointment.id,
              patientId:     selectedAppointment.patient_id,
              doctorId:      selectedAppointment.doctor_id || selectedAppointment.provider_id,
              ...(effectiveLabProviderId ? { labProviderId: effectiveLabProviderId } : {}),
              ...(!effectiveLabProviderId && detectedCategory ? { orderCategory: detectedCategory } : {}),
              notes: selectedLabs.join(', '),
            }).catch((err) => console.warn('Could not create lab order', err?.response?.status));
          } else {
            // No labs — sync empty array to keep record consistent
            await api.post('/labs/sync', {
              medicalRecordId: savedRecord?.id || existing?.id || null,
              patientId: selectedAppointment.patient_id,
              providerId: selectedAppointment.doctor_id || selectedAppointment.provider_id,
              appointmentId: selectedAppointment.id,
              visitDate: visitDateStr,
              labs: [],
            });
          }
        } catch (err) {
          console.warn('Could not sync labs', err?.response?.status);
        }

        try {
          await api.post('/vitals/sync', {
            medicalRecordId: savedRecord?.id || existing?.id || null,
            patientId: selectedAppointment.patient_id,
            providerId: selectedAppointment.doctor_id,
            appointmentId: selectedAppointment.id,
            visitDate: visitDateStr,
            vitals,
          });
        } catch (err) {
          console.warn('Could not sync vitals', err?.response?.status);
        }

        // Mark appointment as served with timestamp
        try {
          await api.put(`/appointments/${selectedAppointment.id}`, {
            status: 'served',
            servedAt: new Date().toISOString(),
          });
          setSelectedAppointment((prev) => (prev ? { ...prev, status: 'served' } : prev));
          setAppointments((prev) => prev.map((a) => (a.id === selectedAppointment.id ? { ...a, status: 'served' } : a)));
        } catch (err) {
          const msg = err?.response?.data?.error || 'Could not mark appointment as served';
          setRecordStatus({ type: 'warning', message: `Record saved but: ${msg}` });
        }
      } catch (error) {
        const message = error.response?.data?.error || 'Could not save to medical records';
        setRecordStatus({ type: 'error', message });
      }
    };

    const vitalFields = [
      { key: 'bp', label: 'BP (mmHg)' },
      { key: 'hr', label: 'Heart Rate (bpm)' },
      { key: 'spo2', label: 'SpO2 (%)' },
      { key: 'temp', label: 'Temp (°C)' },
      { key: 'weight', label: 'Weight (kg)' },
      { key: 'height', label: 'Height (cm)' },
    ];

    const aiSuggestions = useMemo(() => {
      if (!isDoctor) return [];
      const upcoming = appointments.filter((appt) => new Date(appt.appointment_date) >= new Date());
      const today = upcoming.filter((appt) => {
        const d = new Date(appt.appointment_date);
        const now = new Date();
        return d.toDateString() === now.toDateString();
      });

      return [
        {
          title: 'Prioritize today',
          detail: `${today.length} visit(s) scheduled for today. Confirm notes and prep materials.`,
        },
        {
          title: 'Follow-up queue',
          detail: `${upcoming.length} upcoming visit(s). Consider pre-visit questionnaires to reduce time in-session.`,
        },
        {
          title: 'Gaps to fill',
          detail: 'Offer earlier slots to patients with cancellations to reduce idle time.',
        },
      ];
    }, [appointments, isDoctor]);

    const { t } = useTranslation();
    const pageTitle = isDoctor ? t('appt.mySchedule') : t('appt.title');
    const selectMenuProps = useMemo(() => ({ MenuProps: { keepMounted: false } }), []);

    // Build calendar: map date-string -> appointments on that day
    const calApptsByDay = useMemo(() => {
      const map = {};
      appointments.forEach((a) => {
        const d = format(parseISO(a.appointment_date), 'yyyy-MM-dd');
        if (!map[d]) map[d] = [];
        map[d].push(a);
      });
      return map;
    }, [appointments]);

    const calDayAppts = useMemo(() => {
      if (!calSelectedDay) return [];
      return calApptsByDay[format(calSelectedDay, 'yyyy-MM-dd')] || [];
    }, [calSelectedDay, calApptsByDay]);

    const STATUS_COLOR_HEX = { scheduled: '#1976d2', served: '#2e7d32', admitted: '#ed6c02', discharged: '#757575', cancelled: '#d32f2f', pending: '#ed6c02' };

    // Dr Om modal handles AI suggestions; no inline fetch here

    return (
      <>
        <Container maxWidth="lg">
          <Box sx={{ mb: 4 }}>
            {carePlanOnly && (
              <Button
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate(`/patient/${carePlanPatientId}/careplan`)}
                sx={{ mb: 2, textTransform: 'none' }}
              >
                Back to Care Plan
              </Button>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
              <Box>
                <Typography variant="h4" gutterBottom>
                  {pageTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Role: {user?.role}
                </Typography>
              </Box>
              {canCreate && (
                <Button variant="contained" size="large" onClick={() => { document.activeElement?.blur(); setBookOpen(true); }} sx={{ alignSelf: 'flex-start' }}>
                  {t('appt.bookBtn')}
                </Button>
              )}
              {isDoctor && doctorProviderId && (
                <Tooltip title={isOnlineForVideo ? 'You are online — patients can book video consultations with you. Click to go offline.' : 'Go online to accept video consultation bookings from patients.'}>
                  <Button
                    variant={isOnlineForVideo ? 'contained' : 'outlined'}
                    color={isOnlineForVideo ? 'success' : 'inherit'}
                    size="large"
                    startIcon={isOnlineForVideo ? <VideocamIcon /> : <VideocamOffIcon />}
                    onClick={toggleOnlineForVideo}
                    disabled={onlineToggleLoading}
                    sx={{ alignSelf: 'flex-start' }}
                  >
                    {onlineToggleLoading ? 'Updating…' : isOnlineForVideo ? 'Online for Video' : 'Go Online for Video'}
                  </Button>
                </Tooltip>
              )}
            </Stack>
            {isDoctor && doctorProviderId === null && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                We could not find a provider listing matching your email ({user?.email}). Ask an admin to create a provider record so your appointments show up.
              </Alert>
            )}

          </Box>

          {isDoctor && aiSuggestions.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                {t('appt.aiSuggestions')}
              </Typography>
              <Grid container spacing={2}>
                {aiSuggestions.map((item, idx) => (
                  <Grid item xs={12} md={4} key={idx}>
                    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                      <Typography variant="subtitle1" gutterBottom>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.detail}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          )}

          {/* ── Doctor Schedule ─────────────────────────────────────────── */}
          {isDoctor && (
            <Paper sx={{ p: 2, mb: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1} sx={{ mb: 1.5 }}>
                <Typography variant="h6">{t('appt.mySchedule')}</Typography>
                <Tabs value={calView} onChange={(_, v) => setCalView(v)} variant="scrollable" scrollButtons="auto" sx={{ minHeight: 36 }}>
                  <Tab label={t('appt.cal.month')} value="month" sx={{ minHeight: 36, py: 0.5 }} />
                  <Tab label={t('appt.cal.day')} value="day" sx={{ minHeight: 36, py: 0.5 }} />
                  <Tab label={t('appt.cal.appointments')} value="appointments" sx={{ minHeight: 36, py: 0.5 }} />
                  <Tab label={t('appt.cal.duty')} value="duty" sx={{ minHeight: 36, py: 0.5 }} />
                </Tabs>
              </Stack>

              {calView === 'month' && (() => {
                const monthStart = startOfMonth(calMonth);
                const monthEnd = endOfMonth(calMonth);
                const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
                const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
                const rows = [];
                let day = gridStart;
                while (day <= gridEnd) {
                  rows.push([...Array(7)].map((_, i) => addDays(day, i)));
                  day = addDays(day, 7);
                }
                return (
                  <Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <IconButton size="small" onClick={() => setCalMonth((m) => subMonths(m, 1))}>‹</IconButton>
                      <Typography variant="subtitle1" fontWeight={600}>{format(calMonth, 'MMMM yyyy')}</Typography>
                      <IconButton size="small" onClick={() => setCalMonth((m) => addMonths(m, 1))}>›</IconButton>
                    </Stack>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
                      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => (
                        <Box key={d} sx={{ textAlign: 'center', py: 0.5 }}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>{d}</Typography>
                        </Box>
                      ))}
                      {rows.flat().map((d, i) => {
                        const key = format(d, 'yyyy-MM-dd');
                        const dayAppts = calApptsByDay[key] || [];
                        const isToday = isSameDay(d, new Date());
                        const isSelected = calSelectedDay && isSameDay(d, calSelectedDay);
                        const inMonth = isSameMonth(d, calMonth);
                        return (
                          <Box key={i} onClick={() => setCalSelectedDay(isSelected ? null : d)}
                            sx={{ minHeight: 64, p: 0.5, border: '1px solid', borderColor: isSelected ? 'primary.main' : 'divider',
                              borderRadius: 1, bgcolor: isSelected ? 'primary.50' : isToday ? 'action.hover' : 'background.paper',
                              cursor: 'pointer', opacity: inMonth ? 1 : 0.35, '&:hover': { bgcolor: 'action.selected' } }}>
                            <Typography variant="caption" fontWeight={isToday ? 700 : 400}
                              color={isToday ? 'primary.main' : 'text.primary'}>{format(d, 'd')}</Typography>
                            <Stack spacing={0.25} sx={{ mt: 0.25 }}>
                              {dayAppts.slice(0, 3).map((a) => (
                                <Box key={a.id} sx={{ borderRadius: 0.5, px: 0.5, py: 0.1,
                                  bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2', overflow: 'hidden' }}>
                                  <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.6rem', display: 'block',
                                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {format(parseISO(a.appointment_date), 'HH:mm')} {patientsMap[a.patient_id]?.name || 'Patient'}
                                  </Typography>
                                </Box>
                              ))}
                              {dayAppts.length > 3 && (
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem' }}>+{dayAppts.length - 3} more</Typography>
                              )}
                            </Stack>
                          </Box>
                        );
                      })}
                    </Box>

                    {/* Selected day detail */}
                    {calSelectedDay && (
                      <Box sx={{ mt: 2, p: 1.5, bgcolor: 'grey.50', borderRadius: 1 }}>
                        <Typography variant="subtitle2" gutterBottom>
                          {format(calSelectedDay, 'EEEE, dd MMMM yyyy')} — {calDayAppts.length} appointment{calDayAppts.length !== 1 ? 's' : ''}
                        </Typography>
                        {calDayAppts.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">{t('appt.noApptDay')}</Typography>
                        ) : (
                          <Stack spacing={1}>
                            {calDayAppts.map((a) => (
                              <Stack key={a.id} direction="row" spacing={1} alignItems="center"
                                sx={{ p: 1, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                                <Box sx={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                                  bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2' }} />
                                <Typography variant="body2" sx={{ minWidth: 45 }}>{format(parseISO(a.appointment_date), 'HH:mm')}</Typography>
                                <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{patientsMap[a.patient_id]?.name || `#${a.patient_id}`}</Typography>
                                <Typography variant="caption" color="text.secondary">{a.type}</Typography>
                                <Chip label={a.status} size="small" sx={{ height: 18, fontSize: '0.65rem',
                                  bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2', color: '#fff' }} />
                              </Stack>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    )}
                  </Box>
                );
              })()}

              {/* ── Day View ─── */}
              {calView === 'day' && (() => {
                const dayAppts = (() => {
                  const list = calApptsByDay[calDayDate] || [];
                  return [...list].sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));
                })();
                // Build hour-slot labels 07:00 – 21:00
                const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7..21
                const SLOT_H = 56; // px per hour
                const dayStart = new Date(`${calDayDate}T07:00:00`);
                // Compute top + height for each appointment
                const positioned = dayAppts.map((a) => {
                  const start = new Date(a.appointment_date);
  const mins = (start - dayStart) / 60000;
  const dur = a.duration_minutes || a.duration || 30;
  const top = Math.max(0, (mins / 60) * SLOT_H);
  const height = Math.max(20, (dur / 60) * SLOT_H);
  return { ...a, top, height };
                });
                return (
                  <Box>
                    <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
                      <TextField
                        label="Date"
                        type="date"
                        size="small"
                        value={calDayDate}
                        onChange={(e) => setCalDayDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        sx={{ width: { xs: 140, sm: 170 } }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        {dayAppts.length} appointment{dayAppts.length !== 1 ? 's' : ''}
                      </Typography>
                      <Button size="small" variant="outlined" onClick={() => setCalDayDate(format(new Date(), 'yyyy-MM-dd'))}>
                        Today
                      </Button>
                    </Stack>
                    <Box sx={{ position: 'relative', display: 'flex' }}>
                      {/* Hour labels */}
                      <Box sx={{ width: { xs: 36, sm: 48 }, flexShrink: 0 }}>
                        {HOURS.map((h) => (
                          <Box key={h} sx={{ height: SLOT_H, display: 'flex', alignItems: 'flex-start', pt: 0.25 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>
                              {String(h).padStart(2, '0')}:00
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                      {/* Timeline grid */}
                      <Box sx={{ flex: 1, position: 'relative', borderLeft: '2px solid', borderColor: 'divider' }}>
                        {/* Hour lines */}
                        {HOURS.map((h) => (
                          <Box key={h} sx={{ position: 'absolute', top: (h - 7) * SLOT_H, left: 0, right: 0,
                            borderTop: '1px solid', borderColor: 'divider', height: SLOT_H }} />
                        ))}
                        {/* Current time line */}
                        {calDayDate === format(new Date(), 'yyyy-MM-dd') && (() => {
                          const now = new Date();
                          const minsFromDay = (now.getHours() * 60 + now.getMinutes()) - 7 * 60;
                          const topPx = (minsFromDay / 60) * SLOT_H;
                          if (topPx < 0 || topPx > HOURS.length * SLOT_H) return null;
                          return (
                            <Box sx={{ position: 'absolute', top: topPx, left: 0, right: 0, height: 2,
                              bgcolor: 'error.main', zIndex: 2 }} />
                          );
                        })()}
                        {/* Appointment blocks */}
                        {positioned.length === 0 && (
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: SLOT_H * 4 }}>
                            <Typography variant="body2" color="text.secondary">{t('appt.noApptDay')}</Typography>
                          </Box>
                        )}
                        {positioned.map((a) => (
                          <Box key={a.id}
                            sx={{ position: 'absolute', top: a.top, left: 4, right: 4, height: a.height,
                              bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2', borderRadius: 1, px: 1, py: 0.25,
                              overflow: 'hidden', cursor: 'pointer', zIndex: 1,
                              '&:hover': { opacity: 0.85, boxShadow: 2 } }}
                            onClick={() => setSelectedAppointment(a)}
                          >
                            <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600, display: 'block',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2 }}>
                              {format(parseISO(a.appointment_date), 'HH:mm')} — {patientsMap[a.patient_id]?.name || `Patient #${a.patient_id}`}
                            </Typography>
                            {a.height > 28 && (
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block',
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.6rem' }}>
                                {a.type} · {a.duration_minutes || a.duration || 30} min · {a.status}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  </Box>
                );
              })()}

              {/* ── Appointments View ─── */}
              {calView === 'appointments' && (() => {
                const allHospitals = [...new Set(appointments.map((a) => a.hospital_id).filter(Boolean))];
                const allTypes = [...new Set(appointments.map((a) => a.type).filter(Boolean))];
                const filtered = appointments.filter((a) => {
                  if (apptFilter.status !== 'all' && a.status !== apptFilter.status) return false;
                  if (apptFilter.hospital && String(a.hospital_id) !== String(apptFilter.hospital)) return false;
                  if (apptFilter.type && a.type !== apptFilter.type) return false;
                  if (apptFilter.dateFrom && a.appointment_date < apptFilter.dateFrom) return false;
                  if (apptFilter.dateTo && a.appointment_date.slice(0, 10) > apptFilter.dateTo) return false;
                  return true;
                });
                const sorted = [...filtered].sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
                return (
                  <Box>
                    {/* Filters */}
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap' }}>
                      <TextField select label="Status" size="small" value={apptFilter.status} sx={{ minWidth: { xs: 'unset', sm: 130 }, width: { xs: '100%', sm: 'auto' } }}
                        onChange={(e) => setApptFilter((f) => ({ ...f, status: e.target.value }))}>
                        <MenuItem value="all">All statuses</MenuItem>
                        {['scheduled', 'served', 'admitted', 'discharged', 'cancelled', 'pending'].map((s) => (
                          <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>
                        ))}
                      </TextField>
                      <TextField select label="Hospital" size="small" value={apptFilter.hospital} sx={{ minWidth: { xs: 'unset', sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
                        onChange={(e) => setApptFilter((f) => ({ ...f, hospital: e.target.value }))}>
                        <MenuItem value="">All hospitals</MenuItem>
                        {allHospitals.map((hid) => (
                          <MenuItem key={hid} value={String(hid)}>{hospitalMap[hid] || `Hospital #${hid}`}</MenuItem>
                        ))}
                      </TextField>
                      <TextField select label="Type" size="small" value={apptFilter.type} sx={{ minWidth: { xs: 'unset', sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
                        onChange={(e) => setApptFilter((f) => ({ ...f, type: e.target.value }))}>
                        <MenuItem value="">All types</MenuItem>
                        {allTypes.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                      </TextField>
                      <TextField label="From" type="date" size="small" value={apptFilter.dateFrom} sx={{ width: { xs: '100%', sm: 150 } }}
                        InputLabelProps={{ shrink: true }}
                        onChange={(e) => setApptFilter((f) => ({ ...f, dateFrom: e.target.value }))} />
                      <TextField label="To" type="date" size="small" value={apptFilter.dateTo} sx={{ width: { xs: '100%', sm: 150 } }}
                        InputLabelProps={{ shrink: true }}
                        onChange={(e) => setApptFilter((f) => ({ ...f, dateTo: e.target.value }))} />
                      <Button size="small" variant="text" onClick={() => setApptFilter({ status: 'all', hospital: '', type: '', dateFrom: '', dateTo: '' })}>
                        Clear
                      </Button>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                      Showing {sorted.length} of {appointments.length} appointments
                    </Typography>
                    <Stack spacing={0.75}>
                      {sorted.length === 0 && (
                        <Typography variant="body2" color="text.secondary">{t('appt.noApptFilter')}</Typography>
                      )}
                      {sorted.map((a) => (
                        <Stack key={a.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}
                          sx={{ p: 1.25, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider',
                            cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                          onClick={() => setSelectedAppointment(a)}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, mt: { xs: 0.75, sm: 0 },
                            bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2' }} />
                          <Typography variant="body2" sx={{ minWidth: 120, fontWeight: 500 }}>
                            {format(parseISO(a.appointment_date), 'dd MMM yyyy, HH:mm')}
                          </Typography>
                          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flex: 1 }}>
                            <Avatar src={patientsMap[a.patient_id]?.avatar || undefined} sx={{ width: 26, height: 26, fontSize: '0.7rem' }}>
                              {(patientsMap[a.patient_id]?.name || 'P')[0]?.toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" fontWeight={500}>
                              {patientsMap[a.patient_id]?.name || `Patient #${a.patient_id}`}
                            </Typography>
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ minWidth: 80 }}>
                            {a.type}
                          </Typography>
                          {a.hospital_id && (
                            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 100 }}>
                              {hospitalMap[a.hospital_id] || `Hosp #${a.hospital_id}`}
                            </Typography>
                          )}
                          {a.department_id && deptNamesMap[a.department_id] && (
                            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 80 }}>
                              {deptNamesMap[a.department_id]}
                            </Typography>
                          )}
                          <Chip label={a.status} size="small" sx={{ height: 20, fontSize: '0.65rem',
                            bgcolor: STATUS_COLOR_HEX[a.status] || '#1976d2', color: '#fff', flexShrink: 0 }} />
                        </Stack>
                      ))}
                    </Stack>
                  </Box>
                );
              })()}

              {/* ── Duty View ─── */}
              {calView === 'duty' && (() => {
                // Group appointments by hospital_id
                const byHospital = {};
                appointments.forEach((a) => {
                  const hid = a.hospital_id || '__none__';
                  if (!byHospital[hid]) byHospital[hid] = [];
                  byHospital[hid].push(a);
                });
                const now = new Date();
                const hospitalEntries = Object.entries(byHospital).sort(([a], [b]) => {
                  if (a === '__none__') return 1;
                  if (b === '__none__') return -1;
                  return (hospitalMap[a] || '').localeCompare(hospitalMap[b] || '');
                });
                return (
                  <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Your engagement across hospitals and clinics, derived from appointment records.
                    </Typography>
                    {hospitalEntries.length === 0 && (
                      <Typography variant="body2" color="text.secondary">No appointment data available.</Typography>
                    )}
                    <Stack spacing={2}>
                      {hospitalEntries.map(([hid, appts]) => {
                        const hospitalName = hid === '__none__' ? 'No hospital assigned' : (hospitalMap[hid] || `Hospital #${hid}`);
                        const upcoming = appts.filter((a) => new Date(a.appointment_date) >= now && !['cancelled', 'served', 'discharged'].includes(a.status));
                        const completed = appts.filter((a) => ['served', 'discharged'].includes(a.status));
                        const scheduled = appts.filter((a) => a.status === 'scheduled' || a.status === 'pending');
                        const admitted = appts.filter((a) => a.status === 'admitted');
                        const nextAppt = upcoming.sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date))[0];
                        // Unique departments for this hospital
                        const deptIds = [...new Set(appts.map((a) => a.department_id).filter(Boolean))];
                        // Unique appointment types
                        const typeCount = appts.reduce((acc, a) => { acc[a.type] = (acc[a.type] || 0) + 1; return acc; }, {});
                        return (
                          <Paper key={hid} variant="outlined" sx={{ p: 2 }}>
                            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-start' }} spacing={1}>
                              <Box>
                                <Typography variant="subtitle1" fontWeight={700}>{hospitalName}</Typography>
                                {deptIds.length > 0 && (
                                  <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
                                    {deptIds.map((did) => (
                                      <Chip key={did} label={deptNamesMap[did] || `Dept #${did}`} size="small" variant="outlined"
                                        sx={{ height: 20, fontSize: '0.65rem' }} />
                                    ))}
                                  </Stack>
                                )}
                              </Box>
                              <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 0.75 }}>
                                <Chip label={`${appts.length} total`} size="small" variant="filled" color="default" />
                                {scheduled.length > 0 && <Chip label={`${scheduled.length} scheduled`} size="small" sx={{ bgcolor: '#1976d2', color: '#fff' }} />}
                                {admitted.length > 0 && <Chip label={`${admitted.length} admitted`} size="small" sx={{ bgcolor: '#ed6c02', color: '#fff' }} />}
                                {completed.length > 0 && <Chip label={`${completed.length} served`} size="small" sx={{ bgcolor: '#2e7d32', color: '#fff' }} />}
                              </Stack>
                            </Stack>
                            {Object.entries(typeCount).length > 0 && (
                              <Stack direction="row" spacing={0.5} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                                {Object.entries(typeCount).map(([type, count]) => (
                                  <Chip key={type} label={`${type}: ${count}`} size="small" variant="outlined"
                                    sx={{ height: 20, fontSize: '0.65rem' }} />
                                ))}
                              </Stack>
                            )}
                            {nextAppt && (
                              <Box sx={{ mt: 1.5, p: 1, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
                                <Typography variant="caption" color="primary.dark" fontWeight={600}>
                                  Next appointment: {format(parseISO(nextAppt.appointment_date), 'EEE dd MMM yyyy, HH:mm')}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                  {patientsMap[nextAppt.patient_id]?.name || `Patient #${nextAppt.patient_id}`} · {nextAppt.type}
                                </Typography>
                              </Box>
                            )}
                            {!nextAppt && upcoming.length === 0 && (
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                                No upcoming appointments at this facility.
                              </Typography>
                            )}
                          </Paper>
                        );
                      })}
                    </Stack>
                  </Box>
                );
              })()}
            </Paper>
          )}

          <Grid container spacing={3}>

            <Grid item xs={12}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  {statusFilter === 'all'
                    ? t('appt.head.all')
                    : statusFilter === 'served'
                    ? t('appt.head.served')
                    : statusFilter === 'cancelled'
                    ? t('appt.head.cancelled')
                    : t('appt.head.scheduled')}
                </Typography>
                {consentStatus.message && (
                  <Alert severity={consentStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 1 }}>
                    {consentStatus.message}
                  </Alert>
                )}
                <Divider sx={{ mb: 2 }} />
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
                  {[
                    { key: 'upcoming', label: `Upcoming (${appointments.filter((a) => ['scheduled', 'pending', 'confirmed', 'admitted', 'proposed'].includes(a.status)).length})` },
                    { key: 'served', label: `Served (${appointments.filter((a) => ['served', 'discharged'].includes(a.status)).length})` },
                    { key: 'cancelled', label: `Cancelled (${appointments.filter((a) => a.status === 'cancelled').length})` },
                    { key: 'all', label: `All (${appointments.length})` },
                  ].map(({ key, label }) => (
                    <Chip
                      key={key}
                      label={label}
                      clickable
                      color={statusFilter === key ? 'primary' : 'default'}
                      variant={statusFilter === key ? 'filled' : 'outlined'}
                      onClick={() => setStatusFilter(key)}
                    />
                  ))}
                </Stack>
                {isMobile ? (
                  <Stack spacing={1.5}>
                    {filteredAppointments.map((appointment) => (
                      <Paper
                        key={appointment.id}
                        id={`appt-${appointment.id}`}
                        variant="outlined"
                        sx={{
                          p: 2,
                          transition: 'box-shadow 0.4s, background-color 0.4s',
                          ...(highlightedApptId === appointment.id ? { bgcolor: '#fff8e1', boxShadow: '0 0 0 2px #f59e0b' } : {}),
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#1565c0', fontWeight: 700, fontFamily: 'monospace', mb: 0.5, display: 'block' }}>
                          {appointment.appointment_id || `#${appointment.id}`}
                        </Typography>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 0.5 }}>
                          <Typography variant="body2" fontWeight={600} sx={{ flex: 1, mr: 1 }}>
                            {format(new Date(appointment.appointment_date), 'PPpp')}
                          </Typography>
                          <Stack alignItems="flex-end" spacing={0.5}>
                            <Chip label={appointment.status} color={getStatusColor(appointment.status)} size="small" />
                            {appointment.status === 'admitted' && admissionsMap[appointment.id] && (
                              <>
                                <Chip label={`Bed ${admissionsMap[appointment.id].bed_number}`} size="small" variant="outlined" color="warning" />
                                {(admissionsMap[appointment.id].hospital_name || admissionsMap[appointment.id].department_name) && (
                                  <Typography variant="caption" color="text.secondary" textAlign="right">
                                    {[admissionsMap[appointment.id].hospital_name, admissionsMap[appointment.id].department_name].filter(Boolean).join(' › ')}
                                  </Typography>
                                )}
                              </>
                            )}
                            {appointment.status === 'proposed' && appointment.proposed_time && (
                              <Typography variant="caption" color="info.main" textAlign="right">
                                New time: {format(new Date(appointment.proposed_time), 'dd MMM, h:mm a')}
                              </Typography>
                            )}
                            {appointment.status === 'proposed' && appointment.proposed_note && (
                              <Typography variant="caption" color="text.secondary" textAlign="right" noWrap sx={{ maxWidth: 160 }}>
                                {appointment.proposed_note}
                              </Typography>
                            )}
                          </Stack>
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                          {appointment.type}
                        </Typography>
                        <Box sx={{ mt: 0.75 }}>
                          {isDoctor ? (
                            <Typography variant="body2">
                              <strong>Patient:</strong> {patientsMap[appointment.patient_id]?.name || appointment.patient_id}
                            </Typography>
                          ) : (
                            <Stack spacing={0}>
                              <Typography variant="body2">
                                <strong>Provider:</strong> {getProviderDisplayName(appointment)}
                              </Typography>
                              {(() => {
                                const affiliation = getProviderAffiliation(appointment);
                                if (!affiliation) return null;
                                return (
                                  <Typography variant="caption" color="text.secondary">
                                    {affiliation}
                                  </Typography>
                                );
                              })()}
                            </Stack>
                          )}
                        </Box>
                        {appointment.reason && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            <strong>Reason:</strong> {appointment.reason}
                          </Typography>
                        )}
                        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 0.75 }} alignItems="center">
                          {isDoctor && (
                            <Tooltip title="Dr Om suggestions">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setDrOmAppointment(appointment);
                                  setDrOmInitialSymptom(appointment.reason || '');
                                  setAiSuggestedText(drOmSessionPlans[appointment.id]?.plan || '');
                                  setAiSaveStatus({ type: '', message: '' });
                                  setDrOmFields(drOmSessionPlans[appointment.id]?.fields || { symptoms: appointment.reason || '', history: '', medications: '' });
                                  setDrOmOpen(true);
                                }}
                                disabled={appointment.status === 'served' || appointment.status === 'cancelled' || appointment.status === 'discharged'}
                              >
                                <SmartToyIcon fontSize="inherit" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {isDoctor && (() => {
                            const consent = consentMap[appointment.patient_id];
                            const expired = consent?.expires_at && new Date(consent.expires_at).getTime() <= Date.now();
                            return (
                              <Button
                                variant={consent && !expired ? 'contained' : 'outlined'}
                                size="small"
                                color={consent && !expired ? 'success' : 'primary'}
                                onClick={() => requestConsent(appointment)}
                                disabled={!doctorProviderId || appointment.status === 'served'}
                                sx={{ fontSize: '0.7rem', py: 0.25 }}
                              >
                                {expired ? 'Re-consent' : consent && !expired ? 'Consent ✓' : 'Consent'}
                              </Button>
                            );
                          })()}
                          {isDoctor && (
                            <Button variant="outlined" size="small" onClick={() => openVisit(appointment)}
                              sx={{ py: 0.25 }}>
                              Open Visit
                            </Button>
                          )}
                          {['scheduled', 'pending', 'confirmed'].includes(appointment.status) && (
                            <Button
                              variant="outlined" color="error" size="small"
                              startIcon={<CancelIcon fontSize="inherit" />}
                              sx={{ py: 0.25 }}
                              onClick={() => setCancelConfirm({
                                open: true,
                                appointmentId: appointment.id,
                                providerId: appointment.provider_id,
                                providerName: getProviderDisplayName(appointment),
                              })}
                            >
                              {isDoctor || isHospital ? 'Reschedule' : 'Cancel'}
                            </Button>
                          )}
                          {/* Patient: Accept or Decline a doctor-proposed reschedule */}
                          {isPatient && appointment.status === 'proposed' && (
                            <>
                              <Button
                                variant="outlined" color="error" size="small"
                                disabled={patientRespondingId === appointment.id}
                                sx={{ py: 0.25, fontSize: '0.7rem' }}
                                onClick={() => handlePatientRespond(appointment.id, false)}
                              >
                                Decline
                              </Button>
                              <Button
                                variant="contained" color="primary" size="small"
                                disabled={patientRespondingId === appointment.id}
                                sx={{ py: 0.25, fontSize: '0.7rem' }}
                                onClick={() => handlePatientRespond(appointment.id, true)}
                              >
                                {patientRespondingId === appointment.id
                                  ? <CircularProgress size={12} sx={{ color: 'white' }} />
                                  : 'Accept'}
                              </Button>
                            </>
                          )}
                          {/* Join Video Call button */}
                          {appointment.type && appointment.type.toLowerCase().includes('video') &&
                            ['scheduled', 'confirmed', 'pending'].includes(appointment.status) && (
                            <Button
                              variant="contained"
                              color="success"
                              size="small"
                              startIcon={<VideocamIcon fontSize="inherit" />}
                              sx={{ py: 0.25 }}
                              onClick={() => handleJoinVideoCall(appointment)}
                            >
                              Join Video Call
                            </Button>
                          )}
                        </Stack>
                      </Paper>
                    ))}
                    {filteredAppointments.length === 0 && (
                      <Typography variant="body1" color="text.secondary" textAlign="center" sx={{ py: 3 }}>
                        {t('appt.noAppts')}
                      </Typography>
                    )}
                  </Stack>
                ) : (
                <TableContainer sx={{ overflowX: 'auto' }}>
                  <Table sx={{ '& th, & td': { whiteSpace: 'normal', wordBreak: 'break-word' } }}>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: '#1565c0', whiteSpace: 'nowrap' }}>Appt Ref</TableCell>
                        <TableCell>{t('appt.col.date')}</TableCell>
                        <TableCell>{t('appt.col.type')}</TableCell>
                        {isDoctor ? <TableCell>{t('appt.col.patient')}</TableCell> : <TableCell>{t('appt.col.provider')}</TableCell>}
                        <TableCell>{t('appt.col.reason')}</TableCell>
                        <TableCell>{t('appt.col.status')}</TableCell>
                        <TableCell>Booking</TableCell>
                        {isDoctor && <TableCell>Dr Om</TableCell>}
                        {isDoctor && <TableCell>{t('appt.col.consent')}</TableCell>}
                        {isDoctor && <TableCell>{t('appt.col.visit')}</TableCell>}
                        <TableCell>{t('appt.col.actions')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredAppointments.map((appointment) => (
                        <TableRow
                          key={appointment.id}
                          id={`appt-${appointment.id}`}
                          sx={highlightedApptId === appointment.id ? { bgcolor: '#fff8e1', outline: '2px solid #f59e0b' } : {}}
                        >
                          <TableCell>
                            <Typography variant="body2" fontWeight={700} sx={{ color: '#1565c0', fontFamily: 'monospace', fontSize: '0.78rem', letterSpacing: 0 }}>
                              {appointment.appointment_id || `#${appointment.id}`}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {format(new Date(appointment.appointment_date), 'PPpp')}
                          </TableCell>
                          <TableCell>{appointment.type}</TableCell>
                          {isDoctor ? (
                            <TableCell>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Avatar
                                  src={patientsMap[appointment.patient_id]?.avatar || undefined}
                                  sx={{ width: 32, height: 32, fontSize: '0.8rem' }}
                                >
                                  {(patientsMap[appointment.patient_id]?.name || 'P')[0]?.toUpperCase()}
                                </Avatar>
                                <Typography variant="body2">
                                  {patientsMap[appointment.patient_id]?.name || appointment.patient_id}
                                </Typography>
                              </Stack>
                            </TableCell>
                          ) : (
                            <TableCell>
                              <Stack spacing={0.25}>
                                <Typography variant="body2">{getProviderDisplayName(appointment)}</Typography>
                                {(() => {
                                  const affiliation = getProviderAffiliation(appointment);
                                  if (!affiliation) return null;
                                  return (
                                    <Typography variant="caption" color="text.secondary">
                                      {affiliation}
                                    </Typography>
                                  );
                                })()}
                              </Stack>
                            </TableCell>
                          )}
                          <TableCell>{appointment.reason || 'N/A'}</TableCell>
                          <TableCell>
                            <Stack spacing={0.5} alignItems="flex-start">
                              <Chip label={appointment.status} color={getStatusColor(appointment.status)} size="small" />
                              {appointment.status === 'admitted' && admissionsMap[appointment.id] && (
                                <>
                                  <Chip
                                    label={`Bed ${admissionsMap[appointment.id].bed_number}`}
                                    size="small" variant="outlined" color="warning"
                                  />
                                  {(admissionsMap[appointment.id].hospital_name || admissionsMap[appointment.id].department_name) && (
                                    <Typography variant="caption" color="text.secondary">
                                      {[admissionsMap[appointment.id].hospital_name, admissionsMap[appointment.id].department_name].filter(Boolean).join(' › ')}
                                    </Typography>
                                  )}
                                </>
                              )}
                              {appointment.status === 'discharged' && appointment.updated_at && (
                                <Typography variant="caption" color="text.secondary">
                                  Discharged {format(new Date(appointment.updated_at), 'dd MMM yyyy')}
                                </Typography>
                              )}
                              {appointment.status === 'proposed' && appointment.proposed_time && (
                                <Typography variant="caption" color="info.main">
                                  New time: {format(new Date(appointment.proposed_time), 'dd MMM, h:mm a')}
                                </Typography>
                              )}
                              {appointment.status === 'proposed' && appointment.proposed_note && (
                                <Typography variant="caption" color="text.secondary">
                                  {appointment.proposed_note}
                                </Typography>
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            {(appointment.appointment_source === 'careplan' || appointment.care_plan_id) ? (
                              <Chip
                                label={`Care Plan: ${appointment.care_plan_name || '#' + appointment.care_plan_id}`}
                                size="small"
                                sx={{ height: 22, fontSize: '0.65rem', fontWeight: 600, bgcolor: '#f0eeff', color: '#6c63ff' }}
                              />
                            ) : (appointment.appointment_source === 'department' || appointment.department_id) ? (
                              <Typography variant="caption" sx={{ fontSize: '0.75rem', color: '#0984e3', fontWeight: 600, lineHeight: 1.4 }}>
                                {[appointment.hospital_name, appointment.department_name].filter(Boolean).join(' › ') || '—'}
                              </Typography>
                            ) : (
                              <Chip
                                label="Individual/Clinical"
                                size="small"
                                sx={{ height: 22, fontSize: '0.65rem', fontWeight: 600, bgcolor: '#e8faf5', color: '#00b894' }}
                              />
                            )}
                          </TableCell>
                          {isDoctor && (
                            <TableCell>
                              <Tooltip title="Dr Om suggestions">
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setDrOmAppointment(appointment);
                                    setDrOmInitialSymptom(appointment.reason || '');
                                    setAiSuggestedText(drOmSessionPlans[appointment.id]?.plan || '');
                                    setAiSaveStatus({ type: '', message: '' });
                                    setDrOmFields(
                                      drOmSessionPlans[appointment.id]?.fields || {
                                        symptoms: appointment.reason || '',
                                        history: '',
                                        medications: '',
                                      }
                                    );
                                    setDrOmOpen(true);
                                  }}
                                  disabled={appointment.status === 'served' || appointment.status === 'cancelled' || appointment.status === 'discharged'}
                                >
                                  <SmartToyIcon fontSize="inherit" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          )}
                          {isDoctor && (
                            <TableCell>
                              {(() => {
                                const consent = consentMap[appointment.patient_id];
                                const expired = consent?.expires_at && new Date(consent.expires_at).getTime() <= Date.now();
                                return (
                                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                    <Button
                                      variant={consent && !expired ? 'contained' : 'text'}
                                      size="small"
                                      color={consent && !expired ? 'success' : 'primary'}
                                      onClick={() => requestConsent(appointment)}
                                      disabled={!doctorProviderId || appointment.status === 'served'}
                                    >
                                      {expired ? 'Consent expired — request again' : 'Request consent'}
                                    </Button>
                                    {consent && !expired && (
                                      <Button
                                        variant="outlined"
                                        size="small"
                                        onClick={() =>
                                          navigate(
                                            `/records?patientId=${appointment.patient_id}&includeConsented=true`
                                          )
                                        }
                                      >
                                        View records
                                      </Button>
                                    )}
                                  </Stack>
                                );
                              })()}
                            </TableCell>
                          )}
                          {isDoctor && (
                            <TableCell>
                              <Button variant="outlined" size="small" onClick={() => openVisit(appointment)}>
                                Open
                              </Button>
                            </TableCell>
                          )}
                          <TableCell>
                            {['scheduled', 'pending', 'confirmed'].includes(appointment.status) && (
                              <Tooltip title={isDoctor || isHospital ? 'Reschedule or cancel' : 'Cancel appointment'}>
                                <Button
                                  variant="outlined"
                                  color="error"
                                  size="small"
                                  startIcon={<CancelIcon fontSize="inherit" />}
                                  onClick={() => setCancelConfirm({
                                    open: true,
                                    appointmentId: appointment.id,
                                    providerId: appointment.provider_id,
                                    providerName: getProviderDisplayName(appointment),
                                  })}
                                >
                                  {isDoctor || isHospital ? 'Reschedule / Cancel' : 'Cancel'}
                                </Button>
                              </Tooltip>
                            )}
                            {appointment.type && appointment.type.toLowerCase().includes('video') &&
                              ['scheduled', 'confirmed', 'pending'].includes(appointment.status) && (
                              <Tooltip title="Join video consultation">
                                <Button
                                  variant="contained"
                                  color="success"
                                  size="small"
                                  startIcon={<VideocamIcon fontSize="inherit" />}
                                  sx={{ ml: 1 }}
                                  onClick={() => handleJoinVideoCall(appointment)}
                                >
                                  Join Video
                                </Button>
                              </Tooltip>
                            )}
                            {/* Patient: Accept or Decline a doctor-proposed reschedule */}
                            {isPatient && appointment.status === 'proposed' && (
                              <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }}>
                                <Tooltip title="Decline proposed time">
                                  <Button
                                    variant="outlined" color="error" size="small"
                                    disabled={patientRespondingId === appointment.id}
                                    startIcon={<CancelIcon fontSize="inherit" />}
                                    onClick={() => handlePatientRespond(appointment.id, false)}
                                  >
                                    Decline
                                  </Button>
                                </Tooltip>
                                <Tooltip title="Accept proposed time — confirms your appointment">
                                  <Button
                                    variant="contained" color="primary" size="small"
                                    disabled={patientRespondingId === appointment.id}
                                    onClick={() => handlePatientRespond(appointment.id, true)}
                                  >
                                    {patientRespondingId === appointment.id
                                      ? <CircularProgress size={14} sx={{ color: 'white' }} />
                                      : 'Accept Time'}
                                  </Button>
                                </Tooltip>
                              </Stack>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                )}
                {!isMobile && appointments.length === 0 && (
                  <Paper sx={{ p: 3, textAlign: 'center', mt: 2 }}>
                    <Typography variant="body1" color="text.secondary">
                      {t('appt.noAppts')}
                    </Typography>
                  </Paper>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Container>

        {isDoctor && (
          <Dialog open={drOmOpen} onClose={() => setDrOmOpen(false)} fullWidth maxWidth="md">
            <DialogContent>
              <DoctorAIAgent
                doctorName={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Doctor'}
                initialSymptoms={drOmInitialSymptom}
                onSuggestion={(text) => setAiSuggestedText(text)}
                onFieldsChange={(fields) => setDrOmFields(fields)}
              />
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <Button
                  variant="contained"
                  size="small"
                  onClick={async () => {
                    if (!drOmAppointment || !aiSuggestedText) return;
                    setDrOmSessionPlans((prev) => ({
                      ...prev,
                      [drOmAppointment.id]: { plan: aiSuggestedText, fields: drOmFields },
                    }));
                    // Keep AI plan in form state; actual persistence happens with visit save
                    setAiSaveStatus({ type: 'success', message: 'AI plan stored for this visit in this session. Save the visit to persist.' });
                  }}
                  disabled={!drOmAppointment || !aiSuggestedText}
                >
                  Save AI assistance to record
                </Button>
                {aiSaveStatus.message && (
                  <Alert severity={aiSaveStatus.type === 'error' ? 'error' : 'success'} sx={{ m: 0 }}>
                    {aiSaveStatus.message}
                  </Alert>
                )}
              </Box>
            </DialogContent>
          </Dialog>
        )}

        <Drawer anchor="right" open={Boolean(selectedAppointment)} onClose={closeVisit} disableEnforceFocus>
          <Box sx={{ width: { xs: '100vw', sm: 420 }, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="h6">Scheduled visit</Typography>
                {selectedAppointment && (
                  <Typography variant="body2" color="text.secondary">
                    {format(new Date(selectedAppointment.appointment_date), 'PPpp')}
                  </Typography>
                )}
              </Box>
              <IconButton onClick={closeVisit} aria-label="Close visit drawer">
                <CloseIcon />
              </IconButton>
            </Stack>

            <Alert severity="info">Display-only panel for vitals, labs, and imaging.</Alert>

            {selectedAppointment && (
              <Stack spacing={1.5}>
                <Typography variant="subtitle2" color="text.secondary">
                  Patient: {patientsMap[selectedAppointment.patient_id]?.name || selectedAppointment.patient_id}
                </Typography>
                <Typography variant="subtitle2" color="text.secondary">
                  Type: {selectedAppointment.type || 'consultation'}
                </Typography>
                <Typography variant="subtitle2" color="text.secondary">
                  Reason: {selectedAppointment.reason || 'N/A'}
                </Typography>
                <Divider />

                <Typography variant="subtitle1">Reschedule</Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TextField
                    type="datetime-local"
                    InputLabelProps={{ shrink: true }}
                    label="Appointment date/time"
                    value={editDateTime}
                    onChange={(e) => setEditDateTime(e.target.value)}
                    fullWidth
                    disabled={!canEditVisit}
                  />
                  <Button variant="contained" onClick={handleUpdateAppointment} disabled={!editDateTime || !canEditVisit}>
                    Update
                  </Button>
                </Stack>
                {visitStatus.message && (
                  <Alert severity={visitStatus.type === 'error' ? 'error' : 'success'}>{visitStatus.message}</Alert>
                )}
                <Divider />

                <Typography variant="subtitle1">Vitals</Typography>
                <Grid container spacing={1.5}>
                  {vitalFields.map((v) => (
                    <Grid item xs={6} key={v.key}>
                      <TextField
                        fullWidth
                        label={v.label}
                        value={vitals[v.key]}
                        onChange={(e) => setVitals((prev) => ({ ...prev, [v.key]: e.target.value }))}
                        disabled={!canEditVisit}
                      />
                    </Grid>
                  ))}
                </Grid>

                  <Divider />
                  <Typography variant="subtitle1">Diagnosis</Typography>
                  <TextField
                    fullWidth
                    placeholder="Enter clinical diagnosis"
                    value={diagnosisText}
                    onChange={(e) => setDiagnosisText(e.target.value)}
                    disabled={!canEditVisit}
                  />

                  <Typography variant="subtitle1">Doctor notes</Typography>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    placeholder="Assessment, plan, or observations"
                    value={doctorNotes}
                    onChange={(e) => {
                      setDoctorNotes(e.target.value);
                      if (!symptomCategory) {
                        const detected = inferCategoryFromText(e.target.value);
                        if (detected) setSymptomCategory(detected);
                      }
                    }}
                    disabled={!canEditVisit}
                  />

                  <TextField
                    select
                    size="small"
                    label="Symptom Category"
                    value={symptomCategory}
                    onChange={(e) => setSymptomCategory(e.target.value)}
                    disabled={!canEditVisit}
                    sx={{ maxWidth: 260 }}
                    helperText="Select the clinical body-system category"
                  >
                    <MenuItem value="">— General / Unspecified —</MenuItem>
                    <MenuItem value="Cardiac">Cardiac</MenuItem>
                    <MenuItem value="Nephrology">Nephrology</MenuItem>
                    <MenuItem value="Neurology">Neurology</MenuItem>
                    <MenuItem value="Orthopedics">Orthopedics</MenuItem>
                    <MenuItem value="Pulmonology">Pulmonology</MenuItem>
                    <MenuItem value="Gastroenterology">Gastroenterology</MenuItem>
                    <MenuItem value="Psychiatry">Psychiatry</MenuItem>
                    <MenuItem value="Dermatology">Dermatology</MenuItem>
                    <MenuItem value="Ophthalmology">Ophthalmology</MenuItem>
                    <MenuItem value="ENT">ENT (Ear, Nose & Throat)</MenuItem>
                    <MenuItem value="Urology">Urology</MenuItem>
                    <MenuItem value="Gynecology">Gynecology & Obstetrics</MenuItem>
                    <MenuItem value="Endocrinology">Endocrinology</MenuItem>
                    <MenuItem value="Oncology">Oncology</MenuItem>
                    <MenuItem value="Hematology">Hematology</MenuItem>
                    <MenuItem value="Pediatrics">Pediatrics</MenuItem>
                    <MenuItem value="Infectious Disease">Infectious Disease</MenuItem>
                    <MenuItem value="Emergency">Emergency</MenuItem>
                    <MenuItem value="General">General Medicine</MenuItem>
                  </TextField>

                  <Typography variant="subtitle1">Voice note</Typography>
                  <Stack spacing={1.5}>
                    {/* Language selector */}
                    <TextField
                      select
                      size="small"
                      label="Spoken language"
                      value={voiceLang}
                      onChange={(e) => setVoiceLang(e.target.value)}
                      disabled={!canEditVisit}
                      sx={{ maxWidth: 220 }}
                    >
                      <MenuItem value="">Auto-detect</MenuItem>
                      <MenuItem value="or-IN">Odia (ଓଡ଼ିଆ)</MenuItem>
                      <MenuItem value="hi-IN">Hindi (हिंदी)</MenuItem>
                      <MenuItem value="bn-IN">Bengali (বাংলা)</MenuItem>
                      <MenuItem value="te-IN">Telugu (తెలుగు)</MenuItem>
                      <MenuItem value="ta-IN">Tamil (தமிழ்)</MenuItem>
                      <MenuItem value="mr-IN">Marathi (मराठी)</MenuItem>
                      <MenuItem value="gu-IN">Gujarati (ગુજરાતી)</MenuItem>
                      <MenuItem value="kn-IN">Kannada (ಕನ್ನಡ)</MenuItem>
                      <MenuItem value="ml-IN">Malayalam (മലയാളം)</MenuItem>
                      <MenuItem value="pa-IN">Punjabi (ਪੰਜਾਬੀ)</MenuItem>
                      <MenuItem value="ur-PK">Urdu (اردو)</MenuItem>
                      <MenuItem value="en-IN">English</MenuItem>
                    </TextField>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Button
                        variant="contained"
                        onClick={startVoiceRecording}
                        disabled={!canEditVisit || voiceNote.recording}
                      >
                        {voiceNote.recording ? 'Recording…' : 'Start recording'}
                      </Button>
                      <Button variant="outlined" onClick={stopVoiceRecording} disabled={!voiceNote.recording}>
                        Stop
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={transcribeVoiceNote}
                        disabled={!canEditVisit || voiceNote.transcribing || !voiceNote.audioBase64}
                      >
                        {voiceNote.transcribing ? 'Transcribing…' : 'Transcribe' }
                      </Button>
                    </Stack>
                    {voiceNoteDataUrl && (
                      <audio controls src={voiceNoteDataUrl} style={{ width: '100%' }} />
                    )}
                    <TextField
                      fullWidth
                      multiline
                      minRows={2}
                      placeholder="Transcript from the recorded audio"
                      value={voiceNote.transcript}
                      onChange={(e) => setVoiceNote((prev) => ({ ...prev, transcript: e.target.value }))}
                      disabled={!canEditVisit}
                    />
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button
                        variant="contained"
                        color="secondary"
                        onClick={saveVoiceNote}
                        disabled={
                          !canEditVisit ||
                          voiceNote.saving ||
                          (!voiceNote.audioBase64 && !voiceNote.transcript)
                        }
                      >
                        {voiceNote.saving ? 'Saving…' : 'Save voice note'}
                      </Button>
                      {voiceNote.status && (
                        <Typography variant="caption" color="text.secondary">
                          {voiceNote.status}
                        </Typography>
                      )}
                    </Stack>
                    {voiceNote.error && <Alert severity="error">{voiceNote.error}</Alert>}
                  </Stack>

                  <Typography variant="subtitle1">Prescription</Typography>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    placeholder="Medications / dosage / duration"
                    value={prescriptionText}
                    onChange={(e) => setPrescriptionText(e.target.value)}
                    disabled={!canEditVisit}
                  />

                  {aiSuggestedText && (
                    <>
                      <Typography variant="subtitle1">AI suggestion (read-only)</Typography>
                      <Alert severity="info" sx={{ whiteSpace: 'pre-wrap' }}>
                        {aiSuggestedText}
                      </Alert>
                    </>
                  )}

                  {!canEditVisit && visitRecord && (
                    <>
                      {visitRecord.description && (
                        <>
                          <Typography variant="subtitle1">Saved visit notes</Typography>
                          <Alert severity="info" sx={{ whiteSpace: 'pre-wrap' }}>
                            {visitRecord.description}
                          </Alert>
                        </>
                      )}
                      {selectedLabs.length > 0 && (
                        <>
                          <Typography variant="subtitle1">Labs (saved)</Typography>
                          <Alert severity="info" sx={{ whiteSpace: 'pre-wrap' }}>
                            {selectedLabs.join(', ')}
                            {assignedLabName && (
                              <Box component="span" sx={{ display: 'block', mt: 0.5, fontWeight: 600, color: 'success.dark' }}>
                                🏥 Assigned lab: {assignedLabName}
                              </Box>
                            )}
                          </Alert>
                        </>
                      )}
                    </>
                  )}

                <Divider />
                <Typography variant="subtitle1">Labs & imaging</Typography>
                <Stack spacing={1}>
                  <TextField
                    select
                    fullWidth
                    label="Select disease/template"
                    value={templateChoice}
                    onChange={(e) => applyTemplate(e.target.value)}
                    disabled={!canEditVisit}
                  >
                    {labTemplates.map((tpl) => (
                      <MenuItem key={tpl.name} value={tpl.name}>
                        {tpl.name}
                      </MenuItem>
                    ))}
                  </TextField>

                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 600 }}>
                      Lab Routing
                    </Typography>
                    {(() => {
                        // Merge: care-plan labs at the top (labelled), then the rest of onboarded labs
                        const carePlanIds = new Set(carePlanLabProviders.map((lp) => String(lp.id)));
                        const otherLabs = labProviders.filter((lp) => !carePlanIds.has(String(lp.id)));
                        const hasCpLabs = selectedAppointment?.care_plan_id && carePlanLabProviders.length > 0;
                        const allLabOptions = hasCpLabs
                          ? [
                              ...carePlanLabProviders.map((lp) => ({ id: String(lp.id), name: lp.name, isCpLab: true })),
                              ...otherLabs.map((lp) => ({ id: String(lp.id), name: lp.name + (lp.specialization ? ` — ${lp.specialization}` : ''), isCpLab: false })),
                            ]
                          : labProviders.map((lp) => ({ id: String(lp.id), name: lp.name + (lp.specialization ? ` — ${lp.specialization}` : ''), isCpLab: false }));

                        const selectedName = allLabOptions.find((lp) => lp.id === selectedLabProviderId)?.name || null;

                        return (
                          <>
                            {hasCpLabs && (
                              <Chip
                                label="Care Plan Labs shown first"
                                size="small"
                                sx={{ mb: 1, bgcolor: '#f0eeff', color: '#6c63ff', fontWeight: 600 }}
                              />
                            )}
                            {/* Auto-routing banner for non-care-plan path */}
                            {!hasCpLabs && selectedLabs.length > 0 && detectedCategory && (
                              <Alert
                                severity={autoMatchedLab ? 'success' : 'info'}
                                sx={{ mb: 1, py: 0.5 }}
                                icon={false}
                              >
                                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                                  {autoMatchedLab
                                    ? `🔬 Auto-routing to ${autoMatchedLab.name} (${detectedCategory})`
                                    : `📡 No ${detectedCategory} lab registered yet — order will be queued`}
                                </Typography>
                              </Alert>
                            )}
                            {canEditVisit && allLabOptions.length > 0 && (
                              <TextField
                                select
                                fullWidth
                                size="small"
                                label={hasCpLabs ? 'Select lab' : 'Override lab (optional)'}
                                value={selectedLabProviderId}
                                onChange={(e) => setSelectedLabProviderId(e.target.value)}
                                disabled={!canEditVisit}
                                helperText={
                                  selectedLabProviderId
                                    ? `Tests will be sent to: ${selectedName || 'Selected lab'}`
                                    : hasCpLabs
                                      ? 'Select a lab (care plan labs shown first)'
                                      : autoMatchedLab
                                        ? `Leave blank to auto-route to ${autoMatchedLab.name}`
                                        : 'Select a specific lab or leave blank for auto-routing'
                                }
                              >
                                {!hasCpLabs && <MenuItem value="">Auto-route by category</MenuItem>}
                                {allLabOptions.map((lp) => (
                                  <MenuItem key={lp.id} value={lp.id}>
                                    {lp.isCpLab ? `★ ${lp.name}` : lp.name}
                                  </MenuItem>
                                ))}
                              </TextField>
                            )}
                          </>
                        );
                      })()}
                  </Box>

                  <TextField
                    select
                    fullWidth
                    label="Add lab or imaging"
                    value={labChoice}
                    onChange={(e) => addLab(e.target.value)}
                    disabled={!canEditVisit}
                  >
                    {allLabs.map((lab) => (
                      <MenuItem key={lab} value={lab}>
                        {lab}
                      </MenuItem>
                    ))}
                  </TextField>

                  <List dense>
                    {selectedLabs.length === 0 && (
                      <ListItem>
                        <ListItemText primary="No labs/imaging added." primaryTypographyProps={{ color: 'text.secondary' }} />
                      </ListItem>
                    )}
                    {selectedLabs.map((lab) => (
                      <ListItem
                        key={lab}
                        secondaryAction={
                          <Button size="small" onClick={() => setSelectedLabs((prev) => prev.filter((x) => x !== lab))} disabled={!canEditVisit}>
                            Remove
                          </Button>
                        }
                      >
                        <ListItemText
                          primary={lab}
                          secondary={
                            selectedLabProviderId
                              ? labProviders.find((lp) => String(lp.id) === selectedLabProviderId)?.name || null
                              : 'Will be broadcast to all available labs'
                          }
                          secondaryTypographyProps={{ variant: 'caption', color: 'text.secondary' }}
                        />
                      </ListItem>
                    ))}
                  </List>

                  <Stack direction="row" spacing={1} alignItems="center">
                    <Button
                      variant="contained"
                      onClick={handleSaveRecord}
                      disabled={
                        !canEditVisit ||
                        !selectedLabs.length &&
                        Object.values(vitals).every((v) => !v) &&
                        !doctorNotes &&
                        !prescriptionText
                      }
                    >
                      Save to medical record
                    </Button>
                    {recordStatus.message && (
                      <Alert severity={recordStatus.type === 'error' ? 'error' : 'success'} sx={{ flex: 1 }}>
                        {recordStatus.message}
                      </Alert>
                    )}
                  </Stack>
                </Stack>
              </Stack>
            )}
          </Box>
        </Drawer>

        {/* Book Appointment Dialog */}
        <BookAppointmentDialog
          open={bookOpen}
          onClose={() => setBookOpen(false)}
          patientId={user?.id}
          onBooked={() => { fetchAppointments(); setBookOpen(false); }}
        />

        {/* Reschedule-or-Cancel Dialog — Doctors & Hospitals */}
        {(isDoctor || isHospital) && (
          <Dialog open={cancelConfirm.open} onClose={closeRescheduleDialog} maxWidth="sm" fullWidth>
            <DialogTitle>Reschedule or Cancel</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Doctor: <strong>{cancelConfirm.providerName}</strong>
                </Typography>
                <Typography variant="body2">
                  Pick a new date to reschedule, or cancel the appointment entirely.
                </Typography>
                <TextField
                  type="date"
                  label="New date"
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: getNextWeekday() }}
                  value={reschedule.calDate}
                  onChange={(e) => {
                    const d = e.target.value;
                    setReschedule((r) => ({ ...r, calDate: d, slots: [], selectedSlot: null }));
                    fetchRescheduleSlots(d, cancelConfirm.providerId);
                  }}
                  fullWidth
                />
                {reschedule.slotsLoading && (
                  <Stack alignItems="center"><CircularProgress size={28} /></Stack>
                )}
                {!reschedule.slotsLoading && reschedule.slots.length > 0 && (
                  <>
                    <Typography variant="body2" fontWeight={600}>Available slots:</Typography>
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {reschedule.slots.map((slot) => (
                        <Chip
                          key={slot.time}
                          label={slot.time}
                          clickable={slot.available}
                          disabled={!slot.available}
                          color={reschedule.selectedSlot === slot.isoTime ? 'primary' : 'default'}
                          variant={reschedule.selectedSlot === slot.isoTime ? 'filled' : 'outlined'}
                          onClick={() => slot.available && setReschedule((r) => ({ ...r, selectedSlot: slot.isoTime }))}
                        />
                      ))}
                    </Stack>
                  </>
                )}
                {!reschedule.slotsLoading && reschedule.calDate && reschedule.slots.filter((s) => s.available).length === 0 && !reschedule.error && (
                  <Alert severity="info">No available slots on this date — try another day.</Alert>
                )}
                {reschedule.error && <Alert severity="error">{reschedule.error}</Alert>}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
              <Button color="error" onClick={() => handleCancelAppointment(cancelConfirm.appointmentId)}>
                Cancel appointment
              </Button>
              <Stack direction="row" spacing={1}>
                <Button onClick={closeRescheduleDialog}>Keep appointment</Button>
                <Button
                  variant="contained"
                  disabled={!reschedule.selectedSlot || reschedule.saving}
                  onClick={handleReschedule}
                >
                  {reschedule.saving ? 'Saving…' : 'Reschedule'}
                </Button>
              </Stack>
            </DialogActions>
          </Dialog>
        )}

        {/* Simple Cancel Dialog — Patients only */}
        {!isDoctor && !isHospital && (
          <Dialog
            open={cancelConfirm.open}
            onClose={closeRescheduleDialog}
            maxWidth="xs"
            fullWidth
          >
            <DialogTitle>Cancel appointment?</DialogTitle>
            <DialogContent>
              <DialogContentText>
                Are you sure you want to cancel this appointment? This action cannot be undone.
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button onClick={closeRescheduleDialog}>Keep appointment</Button>
              <Button
                variant="contained"
                color="error"
                onClick={() => handleCancelAppointment(cancelConfirm.appointmentId)}
              >
                Yes, cancel it
              </Button>
            </DialogActions>
          </Dialog>
        )}
{/* ══════ Lab Consent Test Selection Dialog ══════ */}
        <Dialog
          open={labConsentDialog.open}
          onClose={() => setLabConsentDialog((d) => ({ ...d, open: false }))}
          maxWidth="sm" fullWidth
        >
          <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScienceIcon sx={{ color: '#00796B' }} />
            Select Tests for Lab Request
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ pt: 2 }}>
            {labConsentDialog.loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={28} sx={{ color: '#00796B' }} />
              </Box>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Select the tests the patient needs. These will be shown to the patient when they choose a lab.
                  {labConsentDialog.selectedTests.length > 0 && (
                    <Typography component="span" sx={{ color: '#00796B', fontWeight: 600 }}> ({labConsentDialog.selectedTests.length} already saved for this appointment — pre-selected)</Typography>
                  )}
                </Typography>
                <FormGroup sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
                  {labConsentAllTests.map((test) => (
                    <FormControlLabel
                      key={test}
                      control={
                        <Checkbox
                          size="small"
                          checked={labConsentDialog.selectedTests.includes(test)}
                          onChange={(e) => {
                            setLabConsentDialog((d) => ({
                              ...d,
                              selectedTests: e.target.checked
                                ? [...d.selectedTests, test]
                                : d.selectedTests.filter((t) => t !== test),
                            }));
                          }}
                        />
                      }
                      label={<Typography variant="body2">{test}</Typography>}
                    />
                  ))}
                </FormGroup>
                {/* Show any saved tests not in the template list */}
                {labConsentDialog.selectedTests.filter((t) => !labConsentAllTests.includes(t)).map((test) => (
                  <FormControlLabel
                    key={test}
                    control={
                      <Checkbox
                        size="small"
                        checked
                        onChange={() => setLabConsentDialog((d) => ({ ...d, selectedTests: d.selectedTests.filter((t2) => t2 !== test) }))}
                      />
                    }
                    label={<Typography variant="body2" sx={{ color: '#00796B', fontWeight: 600 }}>{test} (saved)</Typography>}
                  />
                ))}
                {labConsentDialog.selectedTests.length > 0 && (
                  <Box sx={{ mt: 2, p: 1.5, bgcolor: '#E0F2F1', borderRadius: 2 }}>
                    <Typography variant="caption" sx={{ color: '#00574B', fontWeight: 600 }}>
                      Selected: {labConsentDialog.selectedTests.join(', ')}
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setLabConsentDialog((d) => ({ ...d, open: false }))}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={sendLabConsent}
              sx={{ bgcolor: '#00796B', '&:hover': { bgcolor: '#00574B' } }}
            >
              Send Lab Request{labConsentDialog.selectedTests.length > 0 ? ` (${labConsentDialog.selectedTests.length} tests)` : ''}
            </Button>
          </DialogActions>
        </Dialog>
        </>
    );
  };

  export default Appointments;
