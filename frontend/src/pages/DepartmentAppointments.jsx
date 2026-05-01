import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControlLabel,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { format } from 'date-fns';
import deptApi from '../utils/deptApi';
import DoctorAIAgent from '../components/DoctorAIAgent';

const STATUS_COLORS = {
  scheduled: 'primary',
  served: 'success',
  cancelled: 'error',
  pending: 'warning',
  admitted: 'warning',
  discharged: 'default',
};

const CRITICALITY_COLORS = { LOW: 'default', MEDIUM: 'info', HIGH: 'warning', CRITICAL: 'error' };

const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const getDeptIdFromToken = (token) => {
  try { return JSON.parse(atob(token.split('.')[1])).departmentId; } catch { return null; }
};

const DepartmentAppointments = () => {
  const { departmentSlug } = useParams();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [providers, setProviders] = useState([]);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterProvider, setFilterProvider] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [bookKey, setBookKey] = useState(0);
  const [lookupResult, setLookupResult] = useState(null); // { found: bool, name: string, id: number }
  const [bookForm, setBookForm] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    providerId: '',
    appointmentDate: '',
    type: 'consultation',
    reason: '',
  });
  const [bookStatus, setBookStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState(0);
  // Doctor View tab
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  // Visit drawer
  const [visitAppt, setVisitAppt] = useState(null);
  const [visitVitals, setVisitVitals] = useState({ bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' });
  const [visitNotes, setVisitNotes] = useState('');
  const [visitRx, setVisitRx] = useState('');
  const [visitLabs, setVisitLabs] = useState([]);
  const [visitLabChoice, setVisitLabChoice] = useState('');
  const [visitTemplate, setVisitTemplate] = useState('');
  const [visitRecord, setVisitRecord] = useState(null);
  const [visitSaveStatus, setVisitSaveStatus] = useState({ type: '', message: '' });
  const activeVisitIdRef = useRef(null);
  const [savingVisit, setSavingVisit] = useState(false);

  // Patient Panel (right-side drawer, click patient name)
  const [patientPanelOpen, setPatientPanelOpen] = useState(false);
  const [panelAppt, setPanelAppt] = useState(null);
  const [panelAdmission, setPanelAdmission] = useState(null);
  const [panelRecords, setPanelRecords] = useState([]);
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelTab, setPanelTab] = useState(0);
  const [diagForm, setDiagForm] = useState({ chiefComplaint: '', diagnosis: '', treatmentPlan: '', consultNote: '', vitals: { bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' } });
  const [diagSaving, setDiagSaving] = useState(false);
  const [diagStatus, setDiagStatus] = useState({ type: '', message: '' });

  // Discharge dialog
  const [dischargeDialog, setDischargeDialog] = useState({
    open: false,
    appt: null,
    admissionId: null,
    admissionNumber: '',
    bedNumber: '',
    dischargeDiagnosis: '',
    dischargeNotes: '',
    dischargeInstructions: '',
    followUpDate: '',
    followUpTime: '09:00',
    bookFollowUp: false,
    dischargedByProviderId: '',
  });
  const [dischargeLoading, setDischargeLoading] = useState(false);
  const [dischargeStatus, setDischargeStatus] = useState({ type: '', message: '' });

  // Dr Om AI assistant
  const [drOmOpen, setDrOmOpen] = useState(false);
  const [drOmAppt, setDrOmAppt] = useState(null);
  const [drOmSuggestion, setDrOmSuggestion] = useState('');
  const [drOmFields, setDrOmFields] = useState({ symptoms: '', history: '', medications: '' });
  const [drOmSessionPlans, setDrOmSessionPlans] = useState({});

  const token = localStorage.getItem('deptToken');
  // Use deptId from JWT — authoritative even when localStorage is stale from a prior session
  const storedDeptId = getDeptIdFromToken(token) || localStorage.getItem('deptDepartmentId');

  useEffect(() => {
    const storedName = localStorage.getItem('deptDepartmentName');
    const storedSlug = localStorage.getItem('deptDepartmentSlug') || toSlug(storedName);
    if (!token || storedSlug !== departmentSlug) {
      navigate(`/department/${departmentSlug}/login`);
      return;
    }
    // Sync localStorage with authoritative JWT value
    const jwtDeptId = getDeptIdFromToken(token);
    if (jwtDeptId) localStorage.setItem('deptDepartmentId', String(jwtDeptId));
    fetchProviders();
    fetchAppointments();
  }, [departmentSlug]);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchProviders = async () => {
    try {
      // Fetch doctors/providers belonging to this department
      const res = await deptApi.get('/providers', {
        params: { departmentId: storedDeptId, type: 'doctor' },
        headers: authHeaders,
      });
      setProviders(res.data?.providers || []);
    } catch (err) {
      console.error('Failed to load providers', err);
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await deptApi.get('/appointments', {
        params: { departmentId: storedDeptId },
        headers: authHeaders,
      });
      let list = res.data?.appointments || [];
      list.sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));

      // Build patientName from the JOIN fields returned by the API
      // patient_display_name = COALESCE(stored patient_name, joined user name, email)
      list = list.map((a) => ({
        ...a,
        patientName: a.patient_display_name ||
          a.patientName ||
          `${a.patient_first_name || ''} ${a.patient_last_name || ''}`.trim() ||
          a.patient_email ||
          `#${a.patient_id}`,
        // doctor_name already includes dept context from backend COALESCE
        doctorName: a.doctor_name || null,
        departmentName: a.department_name || null,
      }));

      setAppointments(list);

      // Enrich any doctor_ids not in the department's provider list
      // Use a single bulk fetch to avoid individual 404s for deleted providers
      const knownIds = new Set(providers.map((p) => String(p.id)));
      const missingDoctorIds = [...new Set(
        list.map((a) => a.doctor_id).filter((id) => id && !knownIds.has(String(id)))
      )];
      if (missingDoctorIds.length > 0) {
        try {
          const allRes = await deptApi.get('/providers', { headers: authHeaders });
          const allProviders = allRes.data?.providers || [];
          const extras = {};
          missingDoctorIds.forEach((did) => {
            const p = allProviders.find((p) => String(p.id) === String(did));
            if (p) extras[did] = p.name || p.email || `Provider ${did}`;
          });
          setProviderMapExtra((prev) => ({ ...prev, ...extras }));
        } catch (_) {}
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to load appointments' });
    } finally {
      setLoading(false);
    }
  };

  const [providerMapExtra, setProviderMapExtra] = useState({});

  const providerMap = useMemo(() => {
    const m = {};
    providers.forEach((p) => { m[p.id] = p.name || p.email || `Provider ${p.id}`; });
    return { ...m, ...providerMapExtra };
  }, [providers, providerMapExtra]);

  const filtered = useMemo(() => {
    let list = appointments;
    if (filterStatus) list = list.filter((a) => a.status === filterStatus);
    if (filterProvider) list = list.filter((a) => String(a.doctor_id || a.provider_id) === String(filterProvider));
    return list;
  }, [appointments, filterStatus, filterProvider]);

  const handleStatusChange = async (apptId, newStatus) => {
    try {
      await deptApi.put(`/appointments/${apptId}`, { status: newStatus }, { headers: authHeaders });
      setAppointments((prev) => prev.map((a) => (a.id === apptId ? { ...a, status: newStatus } : a)));
    } catch (err) {
      const msg = err?.response?.data?.error || `Failed to update appointment ${apptId}`;
      setStatus({ type: 'error', message: msg });
    }
  };

  const openDischarge = async (appt) => {
    setDischargeDialog({
      open: true,
      appt,
      admissionId: null,
      admissionNumber: '',
      bedNumber: '',
      dischargeDiagnosis: '',
      dischargeNotes: '',
      dischargeInstructions: '',
      followUpDate: '',
      followUpTime: '09:00',
      bookFollowUp: false,
      dischargedByProviderId: String(appt.doctor_id || appt.provider_id || ''),
    });
    setDischargeStatus({ type: '', message: '' });
    // 1st try: look up by appointmentId (works when admission was linked at admit-time).
    // 2nd try: look up by patientUserId (integer users.id resolved to UUID server-side) —
    //          handles admissions that were created without an appointmentId.
    try {
      const res = await deptApi.get('/beds/admissions', {
        params: { appointmentId: appt.id, status: 'ADMITTED' },
        headers: authHeaders,
      });
      let adm = (res.data?.admissions || []).find((a) => a.status === 'ADMITTED') || null;
      if (!adm && appt.patient_id) {
        const res2 = await deptApi.get('/beds/admissions', {
          params: { patientUserId: appt.patient_id, status: 'ADMITTED' },
          headers: authHeaders,
        });
        adm = (res2.data?.admissions || []).find((a) => a.status === 'ADMITTED') || null;
      }
      if (adm) {
        setDischargeDialog((prev) => ({
          ...prev,
          admissionId: adm.id,
          admissionNumber: adm.admission_number,
          bedNumber: adm.bed_number,
        }));
      }
    } catch (_) {}
  };

  const handleDischarge = async () => {
    setDischargeLoading(true);
    setDischargeStatus({ type: '', message: '' });
    try {
      if (dischargeDialog.admissionId) {
        // Full discharge via bed management — frees bed + writes discharge summary
        await deptApi.post(`/beds/admissions/${dischargeDialog.admissionId}/discharge`, {
          dischargedByProviderId: Number(dischargeDialog.dischargedByProviderId),
          dischargeDiagnosis: dischargeDialog.dischargeDiagnosis || undefined,
          dischargeNotes: dischargeDialog.dischargeNotes || undefined,
          dischargeInstructions: dischargeDialog.dischargeInstructions || undefined,
          followUpDate: dischargeDialog.followUpDate || undefined,
        }, { headers: authHeaders });
      } else {
        // No formal bed admission — just update appointment status and save discharge notes
        await deptApi.put(`/appointments/${dischargeDialog.appt.id}`, { status: 'discharged' }, { headers: authHeaders });
        const appt = dischargeDialog.appt;
        const providerId = appt.doctor_id || appt.provider_id;
        const today = new Date().toISOString().split('T')[0];
        const noteParts = [
          dischargeDialog.dischargeDiagnosis ? `Diagnosis: ${dischargeDialog.dischargeDiagnosis}` : '',
          dischargeDialog.dischargeNotes     ? `Notes: ${dischargeDialog.dischargeNotes}` : '',
          dischargeDialog.dischargeInstructions ? `Instructions: ${dischargeDialog.dischargeInstructions}` : '',
          dischargeDialog.followUpDate ? `Follow-up: ${dischargeDialog.followUpDate}` : '',
        ].filter(Boolean);
        if (noteParts.length) {
          await deptApi.post('/medical-records', {
            patientId: appt.patient_id,
            doctorId: providerId,
            providerId,
            appointmentId: appt.id,
            recordType: 'DISCHARGE_SUMMARY',
            title: `Discharge Summary – ${today}`,
            description: noteParts.join('\n'),
            visitDate: today,
            isSensitive: false,
          }, { headers: authHeaders }).catch(() => {});
        }
      }

      // Auto-book follow-up appointment if requested
      if (dischargeDialog.bookFollowUp && dischargeDialog.followUpDate && dischargeDialog.appt) {
        const followUpDateTime = `${dischargeDialog.followUpDate}T${dischargeDialog.followUpTime || '09:00'}:00`;
        await deptApi.post('/appointments', {
          patientId: dischargeDialog.appt.patient_id,
          providerId: Number(dischargeDialog.dischargedByProviderId || dischargeDialog.appt.doctor_id || dischargeDialog.appt.provider_id),
          appointmentDate: new Date(followUpDateTime).toISOString(),
          type: 'follow-up',
          reason: `Follow-up after discharge${dischargeDialog.dischargeDiagnosis ? ': ' + dischargeDialog.dischargeDiagnosis : ''}`,
          departmentId: Number(storedDeptId),
        }, { headers: authHeaders }).catch(() => {});
        fetchAppointments();
      }

      setAppointments((prev) =>
        prev.map((a) => a.id === dischargeDialog.appt?.id ? { ...a, status: 'discharged' } : a)
      );
      setDischargeDialog((prev) => ({ ...prev, open: false }));
      setStatus({ type: 'success', message: dischargeDialog.bookFollowUp
        ? 'Patient discharged and follow-up appointment booked.'
        : 'Patient discharged successfully.' });
    } catch (err) {
      setDischargeStatus({ type: 'error', message: err.response?.data?.error || 'Discharge failed. Please try again.' });
    } finally {
      setDischargeLoading(false);
    }
  };

  useEffect(() => {
    setBookForm({ patientName: '', patientPhone: '', patientEmail: '', providerId: '', appointmentDate: '', type: 'consultation', reason: '' });
    setBookStatus({ type: '', message: '' });
    setLookupResult(null);
  }, [bookOpen]);

  // Live lookup when phone or email loses focus
  const handleLookupBlur = async () => {
    const lookupPayload = {};
    if (bookForm.patientPhone) lookupPayload.phone = bookForm.patientPhone;
    if (bookForm.patientEmail) lookupPayload.email = bookForm.patientEmail;
    if (!Object.keys(lookupPayload).length) { setLookupResult(null); return; }
    try {
      const res = await deptApi.post('/patients/lookup', lookupPayload, { headers: authHeaders });
      if (res.data?.exists) {
        const p = res.data.patient;
        const name = `${p.firstName || p.first_name || ''} ${p.lastName || p.last_name || ''}`.trim() || p.email || p.phone || `Patient #${p.userId}`;
        setLookupResult({ found: true, name, id: p.userId });
        setBookForm((f) => ({ ...f, patientName: name }));
      } else {
        setLookupResult({ found: false });
      }
    } catch (_) {
      setLookupResult(null);
    }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!bookForm.patientName.trim()) {
      setBookStatus({ type: 'error', message: 'Patient name is required.' });
      return;
    }
    if (!bookForm.providerId || !bookForm.appointmentDate) {
      setBookStatus({ type: 'error', message: 'Doctor and appointment date are required.' });
      return;
    }
    setSubmitting(true);
    setBookStatus({ type: '', message: '' });
    try {
      // Step 1: resolve patient — lookup first, then auto-register if not found
      let patientId = null;
      const lookupPayload = {};
      if (bookForm.patientPhone) lookupPayload.phone = bookForm.patientPhone;
      if (bookForm.patientEmail) lookupPayload.email = bookForm.patientEmail;

      if (Object.keys(lookupPayload).length > 0) {
        try {
          const lookupRes = await deptApi.post('/patients/lookup', lookupPayload, { headers: authHeaders });
          if (lookupRes.data?.exists) {
            patientId = lookupRes.data.patient.userId;
          }
        } catch (_) { /* not found or error — fall through to register */ }
      }

      if (!patientId) {
        // Register as walk-in
        const nameParts = bookForm.patientName.trim().split(' ');
        const walkinPayload = {
          firstName: nameParts[0],
          lastName: nameParts.slice(1).join(' ') || '',
          phone: bookForm.patientPhone || undefined,
          email: bookForm.patientEmail || undefined,
        };
        try {
          const regRes = await deptApi.post('/patients/walkin', walkinPayload, { headers: authHeaders });
          patientId = regRes.data?.patient?.userId;
        } catch (regErr) {
          // 409 = already exists — backend returns the patient
          if (regErr.response?.status === 409 && regErr.response.data?.patient) {
            const p = regErr.response.data.patient;
            patientId = p.userId;
            const name = `${p.firstName || p.first_name || ''} ${p.lastName || p.last_name || ''}`.trim() || p.email || `Patient #${p.userId}`;
            setLookupResult({ found: true, name, id: p.userId });
          } else {
            throw regErr;
          }
        }
      }

      if (!patientId) throw new Error('Could not resolve patient');

      // Step 2: create appointment
      // Pass resolved names so they are stored permanently (survive user/provider deletion)
      const selectedProvider = providers.find((p) => String(p.id) === String(bookForm.providerId));
      await deptApi.post(
        '/appointments',
        {
          patientId,
          providerId: parseInt(bookForm.providerId),
          appointmentDate: new Date(bookForm.appointmentDate).toISOString(),
          type: bookForm.type || 'consultation',
          reason: bookForm.reason,
          departmentId: Number(storedDeptId),
          appointmentSource: 'department',
          patientName: bookForm.patientName.trim() || undefined,
          doctorName: selectedProvider
            ? `${selectedProvider.name || selectedProvider.email}${localStorage.getItem('deptDepartmentName') ? ` (${localStorage.getItem('deptDepartmentName')})` : ''}`
            : undefined,
        },
        { headers: authHeaders }
      );
      setBookStatus({ type: 'success', message: 'Appointment booked successfully.' });
      setBookForm({ patientName: '', patientPhone: '', patientEmail: '', providerId: '', appointmentDate: '', type: 'consultation', reason: '' });
      fetchAppointments();
      setTimeout(() => setBookOpen(false), 1200);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || err.message || 'Failed to book appointment';
      setBookStatus({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Lab templates (Doctor View) ──────────────────────────────────────────
  const labTemplates = [
    { name: 'General Medicine', items: ['CBC', 'RBS', 'LFT', 'RFT', 'Electrolytes', 'CRP', 'Urine R&M'] },
    { name: 'Cardiology', items: ['ECG', 'Cardiac Markers', '2D Echo'] },
    { name: 'Orthopaedics', items: ['CBC', 'ESR', 'CRP', 'Serum Calcium', 'Vitamin D', 'X-ray (affected)'] },
    { name: 'OB/GYN', items: ['CBC', 'Blood Group & Rh', 'RBS', 'Thyroid Profile', 'Urine R&M', 'VDRL', 'HBsAg', 'HIV'] },
    { name: 'Paediatrics', items: ['CBC', 'CRP', 'Electrolytes', 'Blood Culture'] },
    { name: 'Emergency', items: ['CBC', 'RBS', 'RFT', 'Electrolytes', 'ABG'] },
    { name: 'Imaging', items: ['X-ray Chest', 'CT (affected part)', 'MRI', 'USG'] },
  ];

  const allLabs = useMemo(() => {
    const set = new Set();
    labTemplates.forEach((t) => t.items.forEach((i) => set.add(i)));
    return Array.from(set);
  }, []);

  const applyTemplate = (name) => {
    setVisitTemplate(name);
    const tpl = labTemplates.find((t) => t.name === name);
    if (tpl) setVisitLabs((prev) => Array.from(new Set([...prev, ...tpl.items])));
  };

  const openVisit = async (appt) => {
    activeVisitIdRef.current = appt.id;
    setVisitAppt(appt);
    setVisitVitals({ bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' });
    setVisitNotes('');
    setVisitRx('');
    setVisitLabs([]);
    setVisitLabChoice('');
    setVisitTemplate('');
    setVisitRecord(null);
    setVisitSaveStatus({ type: '', message: '' });
    setDrOmSuggestion('');
    try {
      const r = await deptApi.get('/medical-records', {
        params: {
          patientId: appt.patient_id,
          providerId: appt.doctor_id || appt.provider_id,
          recordType: 'visit',
          appointmentId: appt.id,
        },
        headers: authHeaders,
      });
      const rec = (r.data?.records || [])[0] || null;
      // Guard: discard if user switched to a different appointment while loading
      if (activeVisitIdRef.current !== appt.id) return;
      setVisitRecord(rec);
      if (rec) {
        setVisitNotes(rec.description || '');
        setVisitRx(rec.prescription_text || '');
        if (rec.lab_results) {
          try { setVisitLabs(JSON.parse(rec.lab_results)); } catch (_) {}
        }
      } else {
        setVisitNotes('');
        setVisitRx('');
      }
    } catch (_) {}
  };

  const closeVisit = () => {
    setVisitAppt(null);
    setVisitSaveStatus({ type: '', message: '' });
  };

  // ── Patient Panel ─────────────────────────────────────────────────────────
  const openPatientPanel = async (appt) => {
    setPanelAppt(appt);
    setPatientPanelOpen(true);
    setPanelAdmission(null);
    setPanelRecords([]);
    setPanelLoading(true);
    setPanelTab(0);
    setDiagForm({ chiefComplaint: '', diagnosis: '', treatmentPlan: '', consultNote: '', vitals: { bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' } });
    setDiagStatus({ type: '', message: '' });
    try {
      const [admRes, recRes] = await Promise.allSettled([
        deptApi.get('/beds/admissions', {
          params: { appointmentId: appt.id, status: 'ADMITTED' },
          headers: authHeaders,
        }),
        deptApi.get('/medical-records', {
          params: { patientId: appt.patient_id },
          headers: authHeaders,
        }),
      ]);
      if (admRes.status === 'fulfilled') {
        const adm = (admRes.value.data?.admissions || [])[0] || null;
        setPanelAdmission(adm);
      }
      if (recRes.status === 'fulfilled') {
        const recs = recRes.value.data?.records || [];
        recs.sort((a, b) => new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at));
        setPanelRecords(recs);
      }
    } catch (_) {}
    finally { setPanelLoading(false); }
  };

  const handleSaveDiagnosis = async (saveType = 'diagnosis') => {
    if (!panelAppt) return;
    const { chiefComplaint, diagnosis, treatmentPlan, consultNote, vitals } = diagForm;
    if (saveType === 'diagnosis' && !diagnosis.trim() && !chiefComplaint.trim()) return;
    if (saveType === 'consultation' && !consultNote.trim()) return;
    setDiagSaving(true);
    setDiagStatus({ type: '', message: '' });
    const today = format(new Date(), 'yyyy-MM-dd');
    const vitalsSummary = Object.entries(vitals).filter(([, v]) => v).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' | ');
    const providerId = panelAdmission?.admitting_provider_id || panelAppt.doctor_id || panelAppt.provider_id;
    try {
      if (saveType === 'diagnosis') {
        const descParts = [
          chiefComplaint ? `Chief Complaint: ${chiefComplaint}` : '',
          diagnosis ? `Assessment: ${diagnosis}` : '',
          treatmentPlan ? `Treatment Plan: ${treatmentPlan}` : '',
          vitalsSummary,
        ].filter(Boolean);
        await deptApi.post('/medical-records', {
          patientId: panelAppt.patient_id,
          doctorId: providerId,
          providerId,
          appointmentId: panelAppt.id,
          recordType: 'diagnosis',
          title: `Diagnosis – ${today}${panelAdmission?.bed_number ? ` (Bed ${panelAdmission.bed_number})` : ''}`,
          description: descParts.join('\n'),
          visitDate: today,
          isSensitive: false,
        }, { headers: authHeaders });
        if (Object.values(vitals).some(Boolean)) {
          await deptApi.post('/vitals/sync', {
            patientId: panelAppt.patient_id, providerId,
            appointmentId: panelAppt.id, visitDate: today, vitals,
          }, { headers: authHeaders }).catch(() => {});
        }
        setDiagForm((f) => ({ ...f, chiefComplaint: '', diagnosis: '', treatmentPlan: '', vitals: { bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' } }));
      } else {
        await deptApi.post('/medical-records', {
          patientId: panelAppt.patient_id,
          doctorId: providerId,
          providerId,
          appointmentId: panelAppt.id,
          recordType: 'consultation',
          title: `Consultation – ${today}`,
          description: consultNote,
          visitDate: today,
          isSensitive: false,
        }, { headers: authHeaders });
        setDiagForm((f) => ({ ...f, consultNote: '' }));
      }
      setDiagStatus({ type: 'success', message: `${saveType === 'consultation' ? 'Consultation' : 'Diagnosis'} saved.` });
      const r = await deptApi.get('/medical-records', { params: { patientId: panelAppt.patient_id }, headers: authHeaders });
      const recs = r.data?.records || [];
      recs.sort((a, b) => new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at));
      setPanelRecords(recs);
      setPanelTab(1);
    } catch (err) {
      setDiagStatus({ type: 'error', message: err.response?.data?.error || 'Failed to save.' });
    } finally {
      setDiagSaving(false);
    }
  };

  const handleSaveVisit = async () => {
    if (!visitAppt) return;
    setSavingVisit(true);
    setVisitSaveStatus({ type: '', message: '' });
    const visitDateStr = format(new Date(visitAppt.appointment_date), 'yyyy-MM-dd');
    const vitalsSummary = Object.entries(visitVitals)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
      .join(' | ');
    try {
      const payload = {
        patientId: visitAppt.patient_id,
        doctorId: visitAppt.doctor_id || visitAppt.provider_id,
        providerId: visitAppt.doctor_id || visitAppt.provider_id,
        appointmentId: visitAppt.id,
        recordType: 'visit',
        title: `Visit on ${format(new Date(visitAppt.appointment_date), 'PPpp')}`,
        description: [
          visitAppt.reason || 'Visit',
          vitalsSummary,
          visitNotes ? `Notes: ${visitNotes}` : '',
          visitRx ? `Rx: ${visitRx}` : '',
        ].filter(Boolean).join(' | '),
        labResults: visitLabs.length ? JSON.stringify(visitLabs) : null,
        visitDate: visitDateStr,
        isSensitive: false,
      };

      let savedId = visitRecord?.id;
      if (visitRecord?.id) {
        await deptApi.put(`/medical-records/${visitRecord.id}`, payload, { headers: authHeaders });
      } else {
        const r = await deptApi.post('/medical-records', payload, { headers: authHeaders });
        savedId = r.data?.record?.id;
      }

      if (visitRx) {
        await deptApi.post('/prescriptions', {
          patientId: visitAppt.patient_id,
          providerId: visitAppt.doctor_id || visitAppt.provider_id,
          appointmentId: visitAppt.id,
          visitDate: visitDateStr,
          medicalRecordId: savedId,
          prescriptionText: visitRx,
        }, { headers: authHeaders }).catch(() => {});
      }

      if (visitLabs.length) {
        await deptApi.post('/labs/sync', {
          patientId: visitAppt.patient_id,
          providerId: visitAppt.doctor_id || visitAppt.provider_id,
          appointmentId: visitAppt.id,
          visitDate: visitDateStr,
          medicalRecordId: savedId,
          labs: visitLabs.map((n) => ({ name: n })),
        }, { headers: authHeaders }).catch(() => {});
      }

      if (Object.values(visitVitals).some(Boolean)) {
        await deptApi.post('/vitals/sync', {
          patientId: visitAppt.patient_id,
          providerId: visitAppt.doctor_id || visitAppt.provider_id,
          appointmentId: visitAppt.id,
          visitDate: visitDateStr,
          medicalRecordId: savedId,
          vitals: visitVitals,
        }, { headers: authHeaders }).catch(() => {});
      }

      // Only mark as served if not currently admitted (admitted → discharged sets status via discharge route)
      if (visitAppt.status !== 'admitted') {
        await deptApi.put(`/appointments/${visitAppt.id}`, { status: 'served' }, { headers: authHeaders });
        setVisitAppt((prev) => prev ? { ...prev, status: 'served' } : prev);
        setAppointments((prev) => prev.map((a) => (a.id === visitAppt.id ? { ...a, status: 'served' } : a)));
        setVisitSaveStatus({ type: 'success', message: 'Visit saved and appointment marked as served.' });
      } else {
        setVisitSaveStatus({ type: 'success', message: 'Visit notes saved. Appointment will be marked as discharged when patient is discharged.' });
      }
    } catch (err) {
      setVisitSaveStatus({ type: 'error', message: err.response?.data?.error || 'Failed to save visit record.' });
    } finally {
      setSavingVisit(false);
    }
  };

  return (
    <>
    <Container maxWidth="lg">
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Box>
            <Typography variant="h5">Appointments</Typography>
            <Typography variant="body2" color="text.secondary">
              {localStorage.getItem('deptDepartmentName') || departmentSlug}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={() => { setBookKey((k) => k + 1); setBookOpen(true); }}>
              + Book Appointment
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/department/${departmentSlug}/dashboard`)}>
              Dashboard
            </Button>
          </Stack>
        </Stack>

        {status.message && (
          <Alert severity={status.type === 'error' ? 'error' : 'success'} onClose={() => setStatus({ type: '', message: '' })}>
            {status.message}
          </Alert>
        )}

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)}>
            <Tab label={`All Appointments (${appointments.length})`} />
            <Tab label="Doctor View" />
          </Tabs>
        </Box>

        {/* ─── Tab 0: All Appointments ─────────────────────────────────── */}
        {activeTab === 0 && (<>
        {/* Filters */}
        <Paper sx={{ p: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Status"
                fullWidth
                size="small"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="scheduled">Scheduled</MenuItem>
                <MenuItem value="admitted">Admitted</MenuItem>
                <MenuItem value="served">Served</MenuItem>
                <MenuItem value="discharged">Discharged</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Doctor"
                fullWidth
                size="small"
                value={filterProvider}
                onChange={(e) => setFilterProvider(e.target.value)}
              >
                <MenuItem value="">All Doctors</MenuItem>
                {providers.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button variant="outlined" fullWidth onClick={fetchAppointments}>
                Refresh
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Table */}
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Patient</TableCell>
                <TableCell>Doctor</TableCell>
                <TableCell>Date &amp; Time</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">Loading...</TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">No appointments found.</TableCell>
                </TableRow>
              ) : (
                filtered.map((appt) => (
                  <TableRow key={appt.id}>
                    <TableCell>{appt.id}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                        <Button
                          size="small"
                          variant="text"
                          sx={{ p: 0, textTransform: 'none', fontWeight: 500, justifyContent: 'flex-start', minWidth: 0 }}
                          onClick={() => openPatientPanel(appt)}
                        >
                          {appt.patientName || appt.patient_name || `#${appt.patient_id ?? appt.patientId ?? '—'}`}
                        </Button>
                        {appt.patient_role && appt.patient_role !== 'patient' && (
                          <Chip label={appt.patient_role} size="small" color="warning" variant="outlined" />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {appt.doctorName || providerMap[appt.doctor_id] || providerMap[appt.provider_id] || (appt.doctor_id ? `Provider #${appt.doctor_id}` : appt.provider_id ? `Provider #${appt.provider_id}` : '—')}
                    </TableCell>
                    <TableCell>
                      {appt.appointment_date
                        ? format(new Date(appt.appointment_date), 'dd MMM yyyy, HH:mm')
                        : '—'}
                    </TableCell>
                    <TableCell>{appt.type || '—'}</TableCell>
                    <TableCell sx={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {appt.reason || '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={appt.status || 'unknown'}
                        color={STATUS_COLORS[appt.status] || 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        <Tooltip title="Dr Om AI suggestions">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setDrOmAppt(appt);
                              const cached = drOmSessionPlans[appt.id];
                              setDrOmFields(cached?.fields || { symptoms: appt.reason || '', history: '', medications: '' });
                              setDrOmSuggestion(cached?.plan || '');
                              setDrOmOpen(true);
                            }}
                            disabled={appt.status === 'served' || appt.status === 'cancelled' || appt.status === 'discharged'}
                            color="primary"
                          >
                            <SmartToyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Button
                          size="small"
                          variant={visitAppt?.id === appt.id ? 'contained' : 'outlined'}
                          color="primary"
                          onClick={() => { setActiveTab(1); setSelectedDoctorId(String(appt.doctor_id || appt.provider_id || '')); openVisit(appt); }}
                        >
                          {appt.status === 'served' ? 'View Visit' : 'Open Visit'}
                        </Button>
                        {appt.status === 'scheduled' && (
                          <>
                            <Button size="small" color="success" variant="outlined"
                              onClick={() => handleStatusChange(appt.id, 'served')}>
                              Served
                            </Button>
                            <Button size="small" color="error" variant="outlined"
                              onClick={() => handleStatusChange(appt.id, 'cancelled')}>
                              Cancel
                            </Button>
                          </>
                        )}
                        {appt.status === 'admitted' && (
                          <Button size="small" color="warning" variant="contained"
                            onClick={() => openDischarge(appt)}>
                            Discharge
                          </Button>
                        )}
                        {appt.status === 'pending' && (
                          <Button size="small" color="primary" variant="outlined"
                            onClick={() => handleStatusChange(appt.id, 'scheduled')}>
                            Confirm
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Typography variant="caption" color="text.secondary">
          Showing {filtered.length} of {appointments.length} appointment(s)
        </Typography>
        </>)}

        {/* ─── Tab 1: Doctor View ──────────────────────────────────────── */}
        {activeTab === 1 && (
          <Stack spacing={2}>
            <Paper sx={{ p: 2 }}>
              <TextField
                select
                label="Select Doctor"
                fullWidth
                size="small"
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
              >
                <MenuItem value="">— Select a doctor —</MenuItem>
                {providers.map((p) => (
                  <MenuItem key={p.id} value={String(p.id)}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
            </Paper>

            {selectedDoctorId && (() => {
              const doctorAppts = appointments.filter(
                (a) => String(a.doctor_id || a.provider_id) === selectedDoctorId
              );
              return (
                <TableContainer component={Paper}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>#</TableCell>
                        <TableCell>Patient</TableCell>
                        <TableCell>Date &amp; Time</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell>Reason</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Visit</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {doctorAppts.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} align="center">No appointments for this doctor.</TableCell>
                        </TableRow>
                      ) : (
                        doctorAppts.map((appt) => (
                          <TableRow key={appt.id}>
                            <TableCell>{appt.id}</TableCell>
                            <TableCell>
                              <Button
                                size="small"
                                variant="text"
                                sx={{ p: 0, textTransform: 'none', fontWeight: 500, justifyContent: 'flex-start', minWidth: 0 }}
                                onClick={() => openPatientPanel(appt)}
                              >
                                {appt.patientName || appt.patient_name || `#${appt.patient_id ?? '—'}`}
                              </Button>
                            </TableCell>
                            <TableCell>
                              {appt.appointment_date
                                ? format(new Date(appt.appointment_date), 'dd MMM yyyy, HH:mm')
                                : '—'}
                            </TableCell>
                            <TableCell>{appt.type || '—'}</TableCell>
                            <TableCell sx={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {appt.reason || '—'}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={appt.status || 'unknown'}
                                color={STATUS_COLORS[appt.status] || 'default'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={0.5}>
                                <Tooltip title="Dr Om AI suggestions">
                                  <IconButton
                                    size="small"
                                    onClick={() => {
                                      setDrOmAppt(appt);
                                      const cached = drOmSessionPlans[appt.id];
                                      setDrOmFields(cached?.fields || { symptoms: appt.reason || '', history: '', medications: '' });
                                      setDrOmSuggestion(cached?.plan || '');
                                      setDrOmOpen(true);
                                    }}
                                    disabled={appt.status === 'served' || appt.status === 'cancelled' || appt.status === 'discharged'}
                                    color="primary"
                                  >
                                    <SmartToyIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Button
                                  size="small"
                                  variant={visitAppt?.id === appt.id ? 'contained' : 'outlined'}
                                  onClick={() => openVisit(appt)}
                                >
                                  {appt.status === 'served' ? 'View' : 'Open Visit'}
                                </Button>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              );
            })()}
          </Stack>
        )}

        {/* Discharge Dialog */}
        <Dialog open={dischargeDialog.open} onClose={() => setDischargeDialog((p) => ({ ...p, open: false }))} maxWidth="sm" fullWidth>
          <DialogTitle>
            Discharge Patient
            {dischargeDialog.admissionNumber && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Admission: {dischargeDialog.admissionNumber}{dischargeDialog.bedNumber ? ` · Bed ${dischargeDialog.bedNumber}` : ''}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {dischargeStatus.message && (
                <Alert severity={dischargeStatus.type === 'error' ? 'error' : 'success'}>{dischargeStatus.message}</Alert>
              )}
              {!dischargeDialog.admissionId && !dischargeStatus.message && (
                <Alert severity="info" sx={{ py: 0.5 }}>
                  No linked bed admission found — discharge will update the appointment status directly.
                </Alert>
              )}
              <TextField
                select
                label="Discharging Doctor"
                fullWidth
                size="small"
                value={dischargeDialog.dischargedByProviderId}
                onChange={(e) => setDischargeDialog((p) => ({ ...p, dischargedByProviderId: e.target.value }))}
              >
                {providers.map((p) => (
                  <MenuItem key={p.id} value={String(p.id)}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Discharge Diagnosis"
                fullWidth
                multiline
                rows={2}
                placeholder="Final diagnosis at discharge…"
                value={dischargeDialog.dischargeDiagnosis}
                onChange={(e) => setDischargeDialog((p) => ({ ...p, dischargeDiagnosis: e.target.value }))}
              />
              <TextField
                label="Discharge Notes"
                fullWidth
                multiline
                rows={2}
                placeholder="Clinical summary, observations…"
                value={dischargeDialog.dischargeNotes}
                onChange={(e) => setDischargeDialog((p) => ({ ...p, dischargeNotes: e.target.value }))}
              />
              <TextField
                label="Discharge Instructions"
                fullWidth
                multiline
                rows={2}
                placeholder="Medications, activity restrictions, diet, wound care…"
                value={dischargeDialog.dischargeInstructions}
                onChange={(e) => setDischargeDialog((p) => ({ ...p, dischargeInstructions: e.target.value }))}
              />
              <TextField
                label="Follow-up Date"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={dischargeDialog.followUpDate}
                onChange={(e) => setDischargeDialog((p) => ({ ...p, followUpDate: e.target.value }))}
              />
              {dischargeDialog.followUpDate && (
                <>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={dischargeDialog.bookFollowUp}
                        onChange={(e) => setDischargeDialog((p) => ({ ...p, bookFollowUp: e.target.checked }))}
                        size="small"
                      />
                    }
                    label="Auto-book follow-up appointment for this date"
                  />
                  {dischargeDialog.bookFollowUp && (
                    <TextField
                      label="Follow-up Time"
                      type="time"
                      fullWidth
                      size="small"
                      InputLabelProps={{ shrink: true }}
                      value={dischargeDialog.followUpTime}
                      onChange={(e) => setDischargeDialog((p) => ({ ...p, followUpTime: e.target.value }))}
                    />
                  )}
                </>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDischargeDialog((p) => ({ ...p, open: false }))} disabled={dischargeLoading}>Cancel</Button>
            <Button
              variant="contained"
              color="warning"
              disabled={dischargeLoading || !dischargeDialog.dischargedByProviderId}
              onClick={handleDischarge}
            >
              {dischargeLoading ? 'Discharging…' : 'Confirm Discharge'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Book Appointment Dialog */}
        <Dialog key={bookKey} open={bookOpen} onClose={() => setBookOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Book New Appointment</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }} component="form" id="book-form" onSubmit={handleBook} autoComplete="off">
              {bookStatus.message && (
                <Alert severity={bookStatus.type === 'error' ? 'error' : 'success'}>{bookStatus.message}</Alert>
              )}
              <Divider textAlign="left"><Typography variant="caption" color="text.secondary">Patient Details</Typography></Divider>

              {/* Patient lookup notice */}
              {lookupResult?.found && (
                <Alert severity="info" sx={{ py: 0.5 }}>
                  Existing patient found: <strong>{lookupResult.name}</strong>. Appointment will be booked under this patient.
                </Alert>
              )}
              {lookupResult?.found === false && (
                <Alert severity="success" sx={{ py: 0.5 }}>
                  New patient — will be registered as walk-in with the name below.
                </Alert>
              )}

              <TextField
                label="Full Name"
                required
                fullWidth
                autoComplete="new-password"
                inputProps={{ autoComplete: 'new-password' }}
                value={bookForm.patientName}
                onChange={(e) => { setBookForm((f) => ({ ...f, patientName: e.target.value })); setLookupResult(null); }}
                helperText={lookupResult?.found ? 'Name resolved from existing record' : 'New patients are automatically registered as walk-in'}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  label="Phone"
                  fullWidth
                  autoComplete="new-password"
                  inputProps={{ autoComplete: 'new-password' }}
                  value={bookForm.patientPhone}
                  onChange={(e) => { setBookForm((f) => ({ ...f, patientPhone: e.target.value })); setLookupResult(null); }}
                  onBlur={handleLookupBlur}
                />
                <TextField
                  label="Email"
                  fullWidth
                  type="email"
                  autoComplete="new-password"
                  inputProps={{ autoComplete: 'new-password' }}
                  value={bookForm.patientEmail}
                  onChange={(e) => { setBookForm((f) => ({ ...f, patientEmail: e.target.value })); setLookupResult(null); }}
                  onBlur={handleLookupBlur}
                />
              </Stack>
              <Divider />
              <TextField
                select
                label="Doctor / Provider"
                required
                fullWidth
                value={bookForm.providerId}
                onChange={(e) => setBookForm((f) => ({ ...f, providerId: e.target.value }))}
              >
                {providers.length === 0 && (
                  <MenuItem disabled value="">No doctors linked to this department yet</MenuItem>
                )}
                {providers.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name || p.email || `Provider ${p.id}`}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Appointment Date &amp; Time"
                type="datetime-local"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={bookForm.appointmentDate}
                onChange={(e) => setBookForm((f) => ({ ...f, appointmentDate: e.target.value }))}
              />
              <TextField
                select
                label="Type"
                fullWidth
                value={bookForm.type}
                onChange={(e) => setBookForm((f) => ({ ...f, type: e.target.value }))}
              >
                {['consultation', 'follow-up', 'emergency', 'procedure', 'lab'].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Reason"
                fullWidth
                multiline
                rows={2}
                value={bookForm.reason}
                onChange={(e) => setBookForm((f) => ({ ...f, reason: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" form="book-form" variant="contained" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book'}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>

    {/* ─── Patient Panel Drawer ────────────────────────────────────── */}
    <Drawer anchor="right" open={patientPanelOpen} onClose={() => setPatientPanelOpen(false)} disableEnforceFocus>
      <Box sx={{ width: { xs: '100vw', sm: 540 }, display: 'flex', flexDirection: 'column', height: '100%' }}>

        {/* Sticky Header */}
        <Box sx={{ p: 2.5, pb: 1.5, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
            <Box>
              <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
                {panelAppt?.patientName || `Patient #${panelAppt?.patient_id}`}
              </Typography>
              {panelAdmission ? (
                <Stack direction="row" spacing={0.75} flexWrap="wrap" sx={{ mt: 0.75 }}>
                  <Chip label={`Bed ${panelAdmission.bed_number}`} size="small" color="warning" />
                  <Chip label={panelAdmission.admission_number} size="small" variant="outlined" />
                  <Chip label={panelAdmission.criticality} size="small"
                    color={CRITICALITY_COLORS[panelAdmission.criticality] || 'default'} />
                </Stack>
              ) : (
                <Chip label={panelAppt?.status || 'scheduled'} size="small"
                  color={STATUS_COLORS[panelAppt?.status] || 'default'} sx={{ mt: 0.75 }} />
              )}
              {panelAdmission && (
                <Stack direction="row" spacing={2} sx={{ mt: 0.75 }}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Doctor:</strong> {panelAdmission.admitting_doctor_name || '—'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Since:</strong> {panelAdmission.admitted_at ? format(new Date(panelAdmission.admitted_at), 'dd MMM yyyy, HH:mm') : '—'}
                  </Typography>
                </Stack>
              )}
            </Box>
            <IconButton onClick={() => setPatientPanelOpen(false)} size="small"><CloseIcon /></IconButton>
          </Stack>
        </Box>

        {/* Tabs */}
        <Tabs value={panelTab} onChange={(_, v) => setPanelTab(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
          <Tab label="Diagnose & Consult" />
          <Tab label={`History${panelRecords.length > 0 ? ` (${panelRecords.length})` : ''}`} />
        </Tabs>

        {/* Scrollable body */}
        <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5 }}>

          {/* ── Tab 0: Diagnose & Consult ── */}
          {panelTab === 0 && (
            <Stack spacing={2}>

              {/* Vitals */}
              <Box>
                <Typography variant="overline" color="text.secondary" sx={{ mb: 1, display: 'block' }}>Vitals</Typography>
                <Grid container spacing={1}>
                  {[['bp','BP (mmHg)'],['hr','HR (bpm)'],['spo2','SpO2 (%)'],['temp','Temp (°C)'],['weight','Wt (kg)'],['height','Ht (cm)']].map(([k, lbl]) => (
                    <Grid item xs={6} key={k}>
                      <TextField fullWidth size="small" label={lbl}
                        value={diagForm.vitals[k]}
                        onChange={(e) => setDiagForm((f) => ({ ...f, vitals: { ...f.vitals, [k]: e.target.value } }))}
                      />
                    </Grid>
                  ))}
                </Grid>
              </Box>

              <TextField fullWidth size="small"
                label="Chief Complaint"
                placeholder="e.g. Fever and cough for 3 days"
                value={diagForm.chiefComplaint}
                onChange={(e) => setDiagForm((f) => ({ ...f, chiefComplaint: e.target.value }))}
              />

              <TextField fullWidth multiline minRows={3}
                label="Diagnosis / Assessment"
                placeholder="Clinical findings, differential diagnosis, final diagnosis…"
                value={diagForm.diagnosis}
                onChange={(e) => setDiagForm((f) => ({ ...f, diagnosis: e.target.value }))}
              />

              <TextField fullWidth multiline minRows={2}
                label="Treatment Plan"
                placeholder="Medications, procedures, diet, rest, follow-up…"
                value={diagForm.treatmentPlan}
                onChange={(e) => setDiagForm((f) => ({ ...f, treatmentPlan: e.target.value }))}
              />

              <Divider><Typography variant="caption" color="text.secondary">Consultation (optional)</Typography></Divider>

              <TextField fullWidth multiline minRows={2}
                label="Consultation Notes"
                placeholder="Referral reason, specialist consulted, recommendations…"
                value={diagForm.consultNote}
                onChange={(e) => setDiagForm((f) => ({ ...f, consultNote: e.target.value }))}
              />

              <Stack direction="row" spacing={1}>
                <Button variant="contained" size="small"
                  onClick={() => handleSaveDiagnosis('diagnosis')}
                  disabled={diagSaving || (!diagForm.diagnosis.trim() && !diagForm.chiefComplaint.trim())}
                >
                  {diagSaving ? 'Saving…' : 'Save Diagnosis'}
                </Button>
                {diagForm.consultNote.trim() && (
                  <Button variant="outlined" size="small" color="secondary"
                    onClick={() => handleSaveDiagnosis('consultation')}
                    disabled={diagSaving}
                  >
                    Save Consult
                  </Button>
                )}
              </Stack>

              {diagStatus.message && (
                <Alert severity={diagStatus.type === 'error' ? 'error' : 'success'} sx={{ py: 0.5 }}>
                  {diagStatus.message}
                </Alert>
              )}
            </Stack>
          )}

          {/* ── Tab 1: History ── */}
          {panelTab === 1 && (
            <Stack spacing={1.5}>
              {panelLoading ? (
                <Typography variant="body2" color="text.secondary">Loading records…</Typography>
              ) : panelRecords.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No clinical records yet.</Typography>
              ) : (
                panelRecords.map((rec) => {
                  const recDate = rec.visit_date || rec.created_at;
                  const vitals = Array.isArray(rec.vitals) ? rec.vitals[0] : null;
                  const borderColor =
                    rec.record_type === 'admission_note' ? 'warning.main' :
                    rec.record_type === 'DISCHARGE_SUMMARY' ? 'success.main' :
                    rec.record_type === 'diagnosis' ? 'error.main' :
                    rec.record_type === 'consultation' ? 'secondary.main' : 'primary.light';
                  const chipColor =
                    rec.record_type === 'admission_note' ? 'warning' :
                    rec.record_type === 'DISCHARGE_SUMMARY' ? 'success' :
                    rec.record_type === 'diagnosis' ? 'error' :
                    rec.record_type === 'consultation' ? 'secondary' : 'primary';
                  return (
                    <Paper key={rec.id} variant="outlined"
                      sx={{ p: 1.5, borderLeft: '4px solid', borderLeftColor: borderColor }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={0.5}>
                        <Chip label={rec.record_type?.replace(/_/g, ' ') || 'record'} size="small" color={chipColor} />
                        {recDate && (
                          <Typography variant="caption" color="text.secondary">
                            {format(new Date(recDate), 'dd MMM yyyy, HH:mm')}
                          </Typography>
                        )}
                      </Stack>
                      {rec.title && (
                        <Typography variant="body2" fontWeight={500} sx={{ mt: 0.5 }}>{rec.title}</Typography>
                      )}
                      {rec.description && (
                        <Typography variant="body2" color="text.secondary"
                          sx={{ mt: 0.25, whiteSpace: 'pre-line', fontSize: '0.8rem' }}>
                          {rec.description}
                        </Typography>
                      )}
                      {vitals && (
                        <Box sx={{ mt: 0.75, p: 0.75, bgcolor: 'grey.50', borderRadius: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            {[
                              vitals.bp && `BP: ${vitals.bp}`,
                              vitals.heart_rate && `HR: ${vitals.heart_rate}`,
                              vitals.spo2 && `SpO2: ${vitals.spo2}%`,
                              vitals.temperature && `Temp: ${vitals.temperature}°C`,
                              vitals.weight_kg && `Wt: ${vitals.weight_kg} kg`,
                            ].filter(Boolean).join('  ·  ')}
                          </Typography>
                        </Box>
                      )}
                    </Paper>
                  );
                })
              )}
            </Stack>
          )}
        </Box>
      </Box>
    </Drawer>

    {/* ─── Visit Drawer (Doctor View) ──────────────────────────────────── */}
    <Drawer anchor="right" open={Boolean(visitAppt)} onClose={closeVisit} disableEnforceFocus>
      <Box sx={{ width: { xs: '100vw', sm: 480 }, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6">Visit</Typography>
            {visitAppt && (
              <Typography variant="body2" color="text.secondary">
                {format(new Date(visitAppt.appointment_date), 'PPpp')}
              </Typography>
            )}
          </Box>
          <IconButton onClick={closeVisit} aria-label="Close">
            <CloseIcon />
          </IconButton>
        </Stack>

        {visitAppt && (
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="body2"><strong>Patient:</strong> {visitAppt.patientName || `#${visitAppt.patient_id}`}</Typography>
              <Typography variant="body2"><strong>Type:</strong> {visitAppt.type || '—'} &nbsp;·&nbsp; <strong>Reason:</strong> {visitAppt.reason || '—'}</Typography>
              {visitAppt.status === 'served' && (
                <Chip label="Already served" color="success" size="small" sx={{ mt: 0.5 }} />
              )}
              {visitAppt.status === 'admitted' && (
                <Chip label="Admitted — discharge to complete" color="warning" size="small" sx={{ mt: 0.5 }} />
              )}
            </Paper>

            <Divider />
            <Typography variant="subtitle1" fontWeight={600}>Vitals</Typography>
            <Grid container spacing={1.5}>
              {[
                ['bp', 'BP (mmHg)'], ['hr', 'Heart Rate (bpm)'],
                ['spo2', 'SpO2 (%)'], ['temp', 'Temp (°C)'],
                ['weight', 'Weight (kg)'], ['height', 'Height (cm)'],
              ].map(([key, label]) => (
                <Grid item xs={6} key={key}>
                  <TextField
                    fullWidth
                    size="small"
                    label={label}
                    value={visitVitals[key]}
                    onChange={(e) => setVisitVitals((prev) => ({ ...prev, [key]: e.target.value }))}
                    disabled={visitAppt.status === 'served'}
                  />
                </Grid>
              ))}
            </Grid>

            <Divider />
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="subtitle1" fontWeight={600}>Doctor Notes</Typography>
              <Tooltip title="Ask Dr Om for AI clinical suggestions">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => {
                    setDrOmAppt(visitAppt);
                    const cached = drOmSessionPlans[visitAppt.id];
                    setDrOmFields(cached?.fields || { symptoms: visitAppt.reason || '', history: '', medications: '' });
                    setDrOmSuggestion(cached?.plan || '');
                    setDrOmOpen(true);
                  }}
                  disabled={visitAppt.status === 'served' || visitAppt.status === 'cancelled' || visitAppt.status === 'discharged'}
                >
                  <SmartToyIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            <TextField
              fullWidth
              multiline
              minRows={3}
              placeholder="Assessment, plan, observations"
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              disabled={visitAppt.status === 'served'}
            />

            <Typography variant="subtitle1" fontWeight={600}>Prescription</Typography>
            <TextField
              fullWidth
              multiline
              minRows={2}
              placeholder="Medications / dosage / duration"
              value={visitRx}
              onChange={(e) => setVisitRx(e.target.value)}
              disabled={visitAppt.status === 'served'}
            />

            <Divider />
            <Typography variant="subtitle1" fontWeight={600}>Labs &amp; Imaging</Typography>
            <TextField
              select
              fullWidth
              size="small"
              label="Apply template"
              value={visitTemplate}
              onChange={(e) => applyTemplate(e.target.value)}
              disabled={visitAppt.status === 'served'}
            >
              {labTemplates.map((t) => (
                <MenuItem key={t.name} value={t.name}>{t.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              size="small"
              label="Add lab / imaging"
              value={visitLabChoice}
              onChange={(e) => {
                const v = e.target.value;
                if (v) {
                  setVisitLabs((prev) => prev.includes(v) ? prev : [...prev, v]);
                  setVisitLabChoice('');
                }
              }}
              disabled={visitAppt.status === 'served'}
            >
              {allLabs.map((l) => (
                <MenuItem key={l} value={l}>{l}</MenuItem>
              ))}
            </TextField>
            <List dense disablePadding>
              {visitLabs.length === 0 && (
                <ListItem sx={{ px: 0 }}>
                  <ListItemText primary="No labs / imaging added." primaryTypographyProps={{ color: 'text.secondary', variant: 'body2' }} />
                </ListItem>
              )}
              {visitLabs.map((lab) => (
                <ListItem
                  key={lab}
                  sx={{ px: 0 }}
                  secondaryAction={
                    <Button
                      size="small"
                      color="error"
                      onClick={() => setVisitLabs((prev) => prev.filter((x) => x !== lab))}
                      disabled={visitAppt.status === 'served'}
                    >
                      ✕
                    </Button>
                  }
                >
                  <ListItemText primary={lab} />
                </ListItem>
              ))}
            </List>

            <Divider />
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Button
                variant="contained"
                color={visitAppt.status === 'served' ? 'success' : visitAppt.status === 'admitted' ? 'warning' : 'primary'}
                onClick={handleSaveVisit}
                disabled={savingVisit || visitAppt.status === 'served'}
              >
                {savingVisit ? 'Saving…' : visitAppt.status === 'served' ? 'Served ✓' : visitAppt.status === 'admitted' ? 'Save Notes (discharge to complete)' : 'Save & Mark Served'}
              </Button>
            </Stack>
            {visitSaveStatus.message && (
              <Alert severity={visitSaveStatus.type === 'error' ? 'error' : 'success'}>
                {visitSaveStatus.message}
              </Alert>
            )}
          </Stack>
        )}
      </Box>
    </Drawer>

    {/* Dr Om AI Dialog */}
    <Dialog open={drOmOpen} onClose={() => setDrOmOpen(false)} fullWidth maxWidth="md">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <SmartToyIcon color="primary" />
          <span>Dr Om · AI Clinical Assistant</span>
        </Stack>
        <IconButton size="small" onClick={() => setDrOmOpen(false)}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <DoctorAIAgent
          doctorName={`Dr ${drOmAppt?.doctor_name || drOmAppt?.provider_name || ''}`}
          initialSymptoms={drOmAppt?.reason || ''}
          onSuggestion={(text) => {
            setDrOmSuggestion(text);
            if (drOmAppt) {
              setDrOmSessionPlans((prev) => ({ ...prev, [drOmAppt.id]: { plan: text, fields: drOmFields } }));
            }
          }}
          onFieldsChange={(fields) => {
            setDrOmFields(fields);
            if (drOmAppt) {
              setDrOmSessionPlans((prev) => ({ ...prev, [drOmAppt.id]: { plan: drOmSuggestion, fields } }));
            }
          }}
        />
        {drOmSuggestion && visitAppt?.id === drOmAppt?.id && (
          <Box sx={{ mt: 2 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => {
                setVisitNotes((prev) => {
                  const prefix = prev ? `${prev}\n\n--- Dr Om suggestion ---\n` : '--- Dr Om suggestion ---\n';
                  return `${prefix}${drOmSuggestion}`;
                });
                setDrOmOpen(false);
              }}
            >
              Copy suggestion to Doctor Notes
            </Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
};

export default DepartmentAppointments;
