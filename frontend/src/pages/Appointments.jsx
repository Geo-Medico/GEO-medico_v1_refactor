import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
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
  Dialog,
  DialogContent,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import DoctorAIAgent from '../components/DoctorAIAgent';

  const Appointments = () => {
    const [appointments, setAppointments] = useState([]);
    const [providers, setProviders] = useState([]);
    const [doctorProviderId, setDoctorProviderId] = useState(null);
    const [hospitalProviderId, setHospitalProviderId] = useState(null);
    const [providerMap, setProviderMap] = useState({});
    const [providerDetails, setProviderDetails] = useState({});
    const [hospitalMap, setHospitalMap] = useState({});
    const [patientsMap, setPatientsMap] = useState({});
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [vitals, setVitals] = useState({ bp: '', hr: '', spo2: '', temp: '', weight: '', height: '' });
    const [selectedLabs, setSelectedLabs] = useState([]);
    const [labChoice, setLabChoice] = useState('');
    const [templateChoice, setTemplateChoice] = useState('');
    const [editDateTime, setEditDateTime] = useState('');
    const [recordStatus, setRecordStatus] = useState({ type: '', message: '' });
    const [doctorNotes, setDoctorNotes] = useState('');
    const [prescriptionText, setPrescriptionText] = useState('');
    const [drOmOpen, setDrOmOpen] = useState(false);
    const [drOmAppointment, setDrOmAppointment] = useState(null);
    const [drOmInitialSymptom, setDrOmInitialSymptom] = useState('');
    const [drOmFields, setDrOmFields] = useState({ symptoms: '', history: '', medications: '' });
    const [drOmSessionPlans, setDrOmSessionPlans] = useState({});
    const [aiSuggestedText, setAiSuggestedText] = useState('');
    const [aiSaveStatus, setAiSaveStatus] = useState({ type: '', message: '' });
    const [consentStatus, setConsentStatus] = useState({ type: '', message: '' });
    const [consentMap, setConsentMap] = useState({});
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
    const { user } = useAuth();
    const navigate = useNavigate();
    const voiceServiceUrl = import.meta.env.VITE_VOICE_SERVICE_URL || 'http://localhost:9100';
    const mediaRecorderRef = useRef(null);
    const voiceChunksRef = useRef([]);
    const voiceStreamRef = useRef(null);

    const canCreate = ['patient', 'admin', 'staff'].includes(user?.role);
    const isDoctor = user?.role === 'doctor';
    const isHospital = user?.role === 'hospital';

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
        { name: 'General Medicine', items: ['CBC', 'RBS', 'LFT', 'RFT', 'Electrolytes', 'CRP', 'Urine R&M'] },
        { name: 'Cardiology', items: ['ECG', 'Cardiac Markers', '2D Echo'] },
        { name: 'Orthopaedics', items: ['CBC', 'ESR', 'CRP', 'Serum Calcium', 'Vitamin D', 'X-ray (affected)'] },
        { name: 'OB/GYN', items: ['CBC', 'Blood Group & Rh', 'RBS', 'Thyroid Profile', 'Urine R&M', 'VDRL', 'HBsAg', 'HIV'] },
        { name: 'Paediatrics', items: ['CBC', 'CRP', 'Electrolytes', 'Blood Culture'] },
        { name: 'Emergency', items: ['CBC', 'RBS', 'RFT', 'Electrolytes', 'ABG'] },
        { name: 'Imaging', items: ['X-ray Chest', 'X-ray Limb', 'CT (affected part)', 'MRI', 'USG'] },
      ],
      []
    );

    const allLabs = useMemo(() => {
      const set = new Set();
      labTemplates.forEach((t) => t.items.forEach((i) => set.add(i)));
      return Array.from(set);
    }, [labTemplates]);

    const voiceNoteDataUrl = useMemo(() => {
      if (!voiceNote.audioBase64) return '';
      const type = voiceNote.mimeType || 'audio/webm';
      return `data:${type};base64,${voiceNote.audioBase64}`;
    }, [voiceNote.audioBase64, voiceNote.mimeType]);

    useEffect(() => {
      if (isDoctor) {
        fetchDoctorProvider();
      } else if (isHospital) {
        fetchHospitalProvider();
      } else {
        fetchAppointments();
      }
      if (canCreate) {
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

    useEffect(() => {
      if (isHospital && hospitalProviderId !== null) {
        fetchAppointments(hospitalProviderId);
      }
    }, [hospitalProviderId]);

    useEffect(() => {
      hydrateVoiceNoteFromAppointment(selectedAppointment);
    }, [selectedAppointment]);

    useEffect(() => () => cleanupVoiceRecorder(), []);

    const fetchAppointments = async (providerOverride) => {
      try {
        const params = {};
        if (user?.role === 'patient') {
          params.patientId = user.id;
        } else if (user?.role === 'doctor') {
          const providerIdToUse = providerOverride || doctorProviderId;
          if (providerIdToUse) {
            params.providerId = providerIdToUse;
          }
        } else if (isHospital) {
          const providerIdToUse = providerOverride || hospitalProviderId;
          if (providerIdToUse) {
            params.providerId = providerIdToUse;
          }
        }

        const response = await api.get('/appointments', { params });
        setAppointments(response.data.appointments || []);
        setAiSuggestedText('');
        setAiSaveStatus({ type: '', message: '' });
        setDrOmAppointment(null);
        setDrOmFields({ symptoms: '', history: '', medications: '' });
        setDrOmSessionPlans({});
        if (isDoctor) {
          await loadPatientsForAppointments(response.data.appointments || []);
          await loadConsentsForAppointments(response.data.appointments || []);
        }
        await reconcilePastAppointments(response.data.appointments || []);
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

    const fetchProviders = async () => {
      try {
        const response = await api.get('/providers');
        const all = response.data.providers || [];
        let list = all.filter((p) => p.type === 'doctor' || p.type === 'hospital');
        if (isHospital && user?.email) {
          list = list.filter((p) => p.type === 'hospital' && p.email && p.email.toLowerCase() === user.email.toLowerCase());
        }

        const hospitalsById = all
          .filter((p) => p.type === 'hospital')
          .reduce((acc, p) => {
            acc[p.id] = p.name || p.full_name || p.email || `Hospital ${p.id}`;
            return acc;
          }, {});

        const detailMap = list.reduce((acc, p) => {
          const displayName = p.name || p.full_name || p.email || `Provider ${p.id}`;
          const hospitalId = p.hospital_id || p.hospitalId || null;
          const hospitalName = p.type === 'hospital' ? displayName : hospitalsById[hospitalId];
          acc[p.id] = { displayName, type: p.type, hospitalId, hospitalName };
          return acc;
        }, {});

        setHospitalMap(hospitalsById);
        setProviderDetails(detailMap);
        setProviders(list);
        const map = Object.entries(detailMap).reduce((acc, [id, val]) => {
          acc[id] = val.displayName;
          return acc;
        }, {});
        setProviderMap(map);
      } catch (error) {
        console.error('Error fetching providers:', error);
      }
    };

    const fetchPatients = async () => {
      try {
        const res = await api.get('/users', { params: { role: 'patient' } });
        const users = res.data?.users || [];
        const map = users.reduce((acc, u) => {
          acc[u.id] = `${u.first_name || u.firstName || ''} ${u.last_name || u.lastName || ''}`.trim() || u.email || `Patient ${u.id}`;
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
          acc[entry.id] = formatPatientName(entry.user || {});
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
          status: 'scheduled',
        };

        await api.post('/appointments', payload);
        setStatus({ type: 'success', message: 'Appointment created.' });
        setFormData({ providerId: '', appointmentDate: '', type: 'consultation', reason: '' });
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
        const response = await fetch(`${voiceServiceUrl}/transcribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioContent: voiceNote.audioBase64,
            mimeType: voiceNote.mimeType || 'audio/webm',
            translateToEnglish: true,
          }),
        });
        if (!response.ok) {
          throw new Error('Transcription failed');
        }
        const data = await response.json();
        const text = data?.translatedText || data?.originalText || '';
        setVoiceNote((prev) => ({
          ...prev,
          transcribing: false,
          transcript: text,
          status: 'Transcription complete. Review before saving.',
        }));
      } catch (err) {
        setVoiceNote((prev) => ({
          ...prev,
          transcribing: false,
          error: 'Could not transcribe audio. Ensure the voice service is reachable.',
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
          transcript: voiceNote.transcript || null,
          audioBase64: voiceNote.audioBase64 || null,
          mimeType: voiceNote.mimeType || null,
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
        default:
          return 'default';
      }
    };

    const canEditVisit = selectedAppointment?.status === 'scheduled';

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
      setLabChoice('');
      setTemplateChoice('');
      setDoctorNotes('');
      setPrescriptionText('');
      resetVoiceNoteState();
    };

    const openVisit = async (appointment) => {
      resetVisitState();
      setSelectedAppointment(appointment);
      setEditDateTime(formatForInput(appointment.appointment_date));
      setVisitStatus({ type: '', message: '' });
      setVisitRecord(null);
      await loadVisitRecord(appointment);
      await loadAiAssistRecord(appointment);
    };

    const closeVisit = () => {
      setSelectedAppointment(null);
      setVisitStatus({ type: '', message: '' });
      setRecordStatus({ type: '', message: '' });
      setVisitRecord(null);
    };

    const loadVisitRecord = async (appointment) => {
      const visitDateStr = format(new Date(appointment.appointment_date), 'yyyy-MM-dd');
      try {
        const res = await api.get('/medical-records', {
          params: {
            patientId: appointment.patient_id,
            providerId: appointment.provider_id,
            recordType: 'visit',
            appointmentId: appointment.id,
          },
        });
        let rec = (res.data?.records || [])[0] || null;

        if (!rec) {
          const fallback = await api.get('/medical-records', {
            params: {
              patientId: appointment.patient_id,
              providerId: appointment.provider_id,
              recordType: 'visit',
              dateFrom: visitDateStr,
              dateTo: visitDateStr,
            },
          });
          rec = (fallback.data?.records || [])[0] || null;
        }
        setVisitRecord(rec);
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
      const visitDateStr = format(new Date(appointment.appointment_date), 'yyyy-MM-dd');
      try {
        const res = await api.get('/medical-records', {
          params: {
            patientId: appointment.patient_id,
            providerId: appointment.provider_id,
            recordType: 'ai_assist',
            appointmentId: appointment.id,
          },
        });
        let rec = (res.data?.records || [])[0] || null;

        if (!rec) {
          const fallback = await api.get('/medical-records', {
            params: {
              patientId: appointment.patient_id,
              providerId: appointment.provider_id,
              recordType: 'ai_assist',
              dateFrom: visitDateStr,
              dateTo: visitDateStr,
            },
          });
          rec = (fallback.data?.records || [])[0] || null;
        }
        if (rec?.aiSuggested || rec?.ai_suggested) {
          setAiSuggestedText(rec.aiSuggested || rec.ai_suggested);
        } else if (drOmSessionPlans[appointment.id]?.plan) {
          setAiSuggestedText(drOmSessionPlans[appointment.id].plan);
          setDrOmFields((prev) => ({ ...prev, ...drOmSessionPlans[appointment.id].fields }));
        }
      } catch (err) {
        // ignore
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
        }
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
        providerId: selectedAppointment.provider_id,
        appointmentId: selectedAppointment.id,
        recordType: 'visit',
        title: `Visit on ${format(new Date(selectedAppointment.appointment_date), 'PPpp')}`,
        description: combinedDescription || 'Visit',
        diagnosis: selectedAppointment.reason || undefined,
        labResults: selectedLabs.length ? JSON.stringify(selectedLabs) : null,
        medications: null,
        aiSuggested: aiSuggestedText || undefined,
        aiSymptoms: drOmFields.symptoms || undefined,
        aiHistory: drOmFields.history || undefined,
        aiMeds: drOmFields.medications || undefined,
        visitDate: visitDateStr,
        isSensitive: false,
      };

      try {
        let savedRecord = null;
        const existing = await findExistingRecord({
          patientId: selectedAppointment.patient_id,
          providerId: selectedAppointment.provider_id,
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
            providerId: selectedAppointment.provider_id,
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
              providerId: selectedAppointment.provider_id,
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
          await api.post('/labs/sync', {
            medicalRecordId: savedRecord?.id || existing?.id || null,
            patientId: selectedAppointment.patient_id,
            providerId: selectedAppointment.provider_id,
            appointmentId: selectedAppointment.id,
            visitDate: visitDateStr,
            labs: selectedLabs.map((name) => ({ name })),
          });
        } catch (err) {
          console.warn('Could not sync labs', err?.response?.status);
        }

        try {
          await api.post('/vitals/sync', {
            medicalRecordId: savedRecord?.id || existing?.id || null,
            patientId: selectedAppointment.patient_id,
            providerId: selectedAppointment.provider_id,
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
          console.warn('Could not mark appointment served', err?.response?.status);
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

    const pageTitle = isDoctor ? 'My Schedule' : 'Appointments';

    // Dr Om modal handles AI suggestions; no inline fetch here

    return (
      <>
        <Container maxWidth="lg">
          <Box sx={{ mb: 4 }}>
            <Typography variant="h4" gutterBottom>
              {pageTitle}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Role: {user?.role}
            </Typography>
            {isDoctor && doctorProviderId === null && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                We could not find a provider listing matching your email ({user?.email}). Ask an admin to create a provider record so your appointments show up.
              </Alert>
            )}
          </Box>

          {isDoctor && aiSuggestions.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                AI Suggestions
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

          <Grid container spacing={3}>
            {canCreate && (
              <Grid item xs={12} md={5}>
                <Paper sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Create appointment
                  </Typography>
                  {status.message && (
                    <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                      {status.message}
                    </Alert>
                  )}
                  <Box component="form" onSubmit={handleCreate}>
                    <Stack spacing={2}>
                      <TextField
                        select
                        required
                        fullWidth
                        label="Provider"
                        name="providerId"
                        value={formData.providerId}
                        onChange={(e) => setFormData({ ...formData, providerId: e.target.value })}
                      >
                        {providers.map((provider) => (
                          <MenuItem key={provider.id} value={provider.id}>
                            {(provider.name || provider.full_name || provider.email || `Provider ${provider.id}`) + (provider.type ? ` (${provider.type})` : '')}
                          </MenuItem>
                        ))}
                      </TextField>
                      <TextField
                        required
                        fullWidth
                        label="Date & Time"
                        type="datetime-local"
                        InputLabelProps={{ shrink: true }}
                        value={formData.appointmentDate}
                        onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                      />
                      <TextField
                        select
                        fullWidth
                        label="Type"
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      >
                        <MenuItem value="consultation">Consultation</MenuItem>
                        <MenuItem value="follow-up">Follow-up</MenuItem>
                        <MenuItem value="telehealth">Telehealth</MenuItem>
                      </TextField>
                      <TextField
                        fullWidth
                        multiline
                        minRows={2}
                        label="Reason (optional)"
                        value={formData.reason}
                        onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      />
                      <Button type="submit" variant="contained" disabled={loading}>
                        {loading ? 'Creating...' : 'Schedule Appointment'}
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              </Grid>
            )}

            <Grid item xs={12} md={canCreate ? 7 : 12}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  {isDoctor ? 'Scheduled appointments' : 'My appointments'}
                </Typography>
                {consentStatus.message && (
                  <Alert severity={consentStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 1 }}>
                    {consentStatus.message}
                  </Alert>
                )}
                <Divider sx={{ mb: 2 }} />
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Date & Time</TableCell>
                        <TableCell>Type</TableCell>
                        {isDoctor ? <TableCell>Patient</TableCell> : <TableCell>Provider</TableCell>}
                        <TableCell>Reason</TableCell>
                        <TableCell>Status</TableCell>
                        {isDoctor && <TableCell>Dr Om</TableCell>}
                        {isDoctor && <TableCell>Consent</TableCell>}
                        {isDoctor && <TableCell>Visit</TableCell>}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {appointments.map((appointment) => (
                        <TableRow key={appointment.id}>
                          <TableCell>
                            {format(new Date(appointment.appointment_date), 'PPpp')}
                          </TableCell>
                          <TableCell>{appointment.type}</TableCell>
                          {isDoctor ? (
                            <TableCell>{patientsMap[appointment.patient_id] || appointment.patient_id}</TableCell>
                          ) : (
                            <TableCell>
                              <Stack spacing={0.25}>
                                <Typography variant="body2">{providerMap[appointment.provider_id] || appointment.provider_id}</Typography>
                                {providerDetails[appointment.provider_id]?.hospitalName && (
                                  <Typography variant="caption" color="text.secondary">
                                    {providerDetails[appointment.provider_id].hospitalName}
                                  </Typography>
                                )}
                              </Stack>
                            </TableCell>
                          )}
                          <TableCell>{appointment.reason || 'N/A'}</TableCell>
                          <TableCell>
                            <Chip label={appointment.status} color={getStatusColor(appointment.status)} size="small" />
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
                                  disabled={appointment.status !== 'scheduled'}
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
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Button
                                      variant={consent && !expired ? 'contained' : 'text'}
                                      size="small"
                                      color={consent && !expired ? 'success' : 'primary'}
                                      onClick={() => requestConsent(appointment)}
                                      disabled={!doctorProviderId}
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
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                {appointments.length === 0 && (
                  <Paper sx={{ p: 3, textAlign: 'center', mt: 2 }}>
                    <Typography variant="body1" color="text.secondary">
                      No appointments found.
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

        <Drawer anchor="right" open={Boolean(selectedAppointment)} onClose={closeVisit}>
          <Box sx={{ width: 420, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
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
                  Patient: {patientsMap[selectedAppointment.patient_id] || selectedAppointment.patient_id}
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
                  <Typography variant="subtitle1">Doctor notes</Typography>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    placeholder="Assessment, plan, or observations"
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    disabled={!canEditVisit}
                  />

                  <Typography variant="subtitle1">Voice note</Typography>
                  <Stack spacing={1.5}>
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
                        <ListItemText primary={lab} />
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
      </>
    );
  };

  export default Appointments;
