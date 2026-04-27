import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box, Paper, Typography, IconButton, Button, Stack,
  TextField, Chip, CircularProgress, Divider, Avatar, Portal,
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// â”€â”€â”€ keyword helpers (unchanged) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// --- keyword helpers ----------------------------------------------------------
// Returns { specialty, label } where specialty matched against provider.specialization and provider.services[].
const symptomToSpecialty = (text) => {
  const l = text.toLowerCase();

  if (l.includes('heart') || l.includes('cardio') || l.includes('chest pain') ||
      l.includes('palpitation') || l.includes('hypertension') || l.includes('blood pressure') ||
      l.includes('shortness of breath') || l.includes('angina') || l.includes('arrhythmia'))
    return { specialty: 'cardiology', label: 'Cardiology' };

  if (l.includes('kidney') || l.includes('nephro') || l.includes('renal') ||
      l.includes('creatinine') || l.includes('dialysis') || l.includes('swollen legs') || l.includes('edema'))
    return { specialty: 'nephrology', label: 'Nephrology' };

  if (l.includes('headache') || l.includes('migraine') || l.includes('seizure') ||
      l.includes('stroke') || l.includes('numbness') || l.includes('tremor') ||
      l.includes('memory loss') || l.includes('neuro') || l.includes('dizziness') || l.includes('vertigo'))
    return { specialty: 'neurology', label: 'Neurology' };

  if (l.includes('bone') || l.includes('fracture') || l.includes('joint') ||
      l.includes('arthritis') || l.includes('back pain') || l.includes('spine') ||
      l.includes('knee') || l.includes('shoulder') || l.includes('orthop') ||
      l.includes('injury') || l.includes('ligament') || l.includes('muscle pain'))
    return { specialty: 'orthopedics', label: 'Orthopedics' };

  if (l.includes('breathing') || l.includes('asthma') || l.includes('lungs') ||
      l.includes('pulmon') || l.includes('chest tight') || l.includes('pneumonia') ||
      l.includes('bronch') || l.includes('copd') || l.includes('wheezing'))
    return { specialty: 'pulmonology', label: 'Pulmonology' };

  if (l.includes('stomach') || l.includes('digestion') || l.includes('liver') ||
      l.includes('gastro') || l.includes('vomit') || l.includes('diarrhea') ||
      l.includes('constipat') || l.includes('abdomen') || l.includes('nausea') ||
      l.includes('acid reflux') || l.includes('ulcer') || l.includes('hepatitis') ||
      l.includes('jaundice') || l.includes('bloating'))
    return { specialty: 'gastroenterology', label: 'Gastroenterology' };

  if (l.includes('anxiety') || l.includes('depression') || l.includes('stress') ||
      l.includes('mental') || l.includes('psychiatr') || l.includes('insomnia') ||
      l.includes('panic') || l.includes('bipolar') || l.includes('mood swing'))
    return { specialty: 'psychiatry', label: 'Psychiatry' };

  if (l.includes('skin') || l.includes('rash') || l.includes('acne') ||
      l.includes('itch') || l.includes('eczema') || l.includes('psoriasis') || l.includes('dermat'))
    return { specialty: 'dermatology', label: 'Dermatology' };

  if (l.includes('eye') || l.includes('vision') || l.includes('blur') ||
      l.includes('ophth') || l.includes('cataract') || l.includes('glaucoma') || l.includes('retina'))
    return { specialty: 'ophthalmology', label: 'Ophthalmology' };

  if (l.includes('ear') || l.includes('nose') || l.includes('throat') ||
      l.includes('hearing') || l.includes('sinusit') || l.includes('tonsil') || l.includes('nasal'))
    return { specialty: 'ent', label: 'ENT (Ear, Nose & Throat)' };

  if (l.includes('bladder') || l.includes('prostate') || l.includes('uti') ||
      l.includes('urolog') || l.includes('frequent urin') || l.includes('kidney stone') ||
      l.includes('blood in urine') || l.includes('incontinence'))
    return { specialty: 'urology', label: 'Urology' };

  if (l.includes('pregnan') || l.includes('gyn') || l.includes('period') ||
      l.includes('menstrual') || l.includes('ovarian') || l.includes('pcos') ||
      l.includes('uterus') || l.includes('fertility') || l.includes('menopause') || l.includes('obstet'))
    return { specialty: 'gynecology', label: 'Gynecology & Obstetrics' };

  if (l.includes('diabetes') || l.includes('thyroid') || l.includes('sugar') ||
      l.includes('hormone') || l.includes('insulin') || l.includes('endocrin') || l.includes('metabol'))
    return { specialty: 'endocrinology', label: 'Endocrinology' };

  if (l.includes('cancer') || l.includes('tumor') || l.includes('oncol') ||
      l.includes('chemotherapy') || l.includes('biopsy') || l.includes('lymphoma') || l.includes('leukemia'))
    return { specialty: 'oncology', label: 'Oncology' };

  if (l.includes('anemia') || l.includes('hemoglobin') || l.includes('hemato') ||
      l.includes('platelet') || l.includes('sickle cell'))
    return { specialty: 'hematology', label: 'Hematology' };

  if (l.includes('child') || l.includes('baby') || l.includes('infant') ||
      l.includes('pediatr') || l.includes('toddler') || l.includes('newborn'))
    return { specialty: 'pediatrics', label: 'Pediatrics' };

  return { specialty: 'general', label: 'General Medicine' };
};

const symptomToType = (text) => {
  const { specialty } = symptomToSpecialty(text);
  if (specialty === 'general') return 'primary-care';
  if (['orthopedics', 'neurology'].includes(specialty)) return 'urgent consult';
  return specialty;
};

const normalizeIntentText = (text) => {
  const l = (text || '').toLowerCase();
  return l
    .replace(/appoitment|apointment|appointmet|appoinment/g, 'appointment')
    .replace(/appoitments|apointments|appointmets|appoinments/g, 'appointments')
    .replace(/sheduled|shdeuled|schedueld|schedulled|schedueled/g, 'scheduled')
    .replace(/reseduled|reshedule|rescedule|resceduled|resceduled|resdule|reschdule/g, 'reschedule')
    .replace(/cancek|canceel|cancelled|cancell/g, 'cancel')
    .replace(/checl|chcek|chek/g, 'check')
    .replace(/\s+/g, ' ')
    .trim();
};

const isAppointmentCheckIntent = (text) => {
  const l = normalizeIntentText(text);
  const hasAppointmentWord = /\b(appointment|appointments|booking|bookings|booked|scheduled|upcoming)\b/.test(l);
  const hasLookupWord = /\b(check|show|list|any|have|my|scheduled|booked|upcoming|do i have)\b/.test(l);
  return hasAppointmentWord && hasLookupWord;
};

const isAppointmentRefineIntent = (text) => {
  const l = normalizeIntentText(text);
  return /\b(served|scheduled|upcoming|future|only|exclude|without|not)\b/.test(l);
};

const isDoctorFollowupIntent = (text) => {
  const l = normalizeIntentText(text);
  return /\b(doctor|dr\.?|provider)\b/.test(l)
    && /\b(who|which|with|name)\b/.test(l);
};

const isRescheduleIntent = (text) => {
  const l = normalizeIntentText(text);
  return /\breschedule\b/.test(l)
    || (/\b(change|move|shift)\b/.test(l) && /\bappointment\b/.test(l));
};

const isCancelAllAndRebookIntent = (text) => {
  const l = normalizeIntentText(text);
  const wantsCancel = /\bcancel\b/.test(l);
  const targetMany = /\b(all|both|existing|old|scheduled)\b/.test(l);
  const wantsNew = /\b(new|fresh|create|book)\b/.test(l) && /\bappointment\b/.test(l);
  return wantsCancel && targetMany && wantsNew;
};

const isCancelAllOnlyIntent = (text) => {
  const l = normalizeIntentText(text);
  return /\bcancel\b/.test(l) && /\b(all|both)\b/.test(l);
};

const isCancelReferenceIntent = (text) => {
  const l = normalizeIntentText(text);
  return /\bcancel\b/.test(l) && /\b(those|them|these|that|all|both)\b/.test(l);
};

const isYesIntent = (text) => /\b(yes|confirm|book|proceed|ok|okay|okk|okey|okie|oky|done|nothing|fine|correct|yep|yeah|yup|sure|go ahead|sounds good)\b/i.test(text || '');

const findProviderFromText = (text, providerList) => {
  const l = normalizeIntentText(text);
  const all = Array.isArray(providerList) ? providerList : [];
  const byName = all.find((p) => {
    const name = normalizeIntentText(p?.name || p?.full_name || '');
    return name && l.includes(name);
  });
  if (byName) return byName;
  const hasDr = /\bdr\.?\b/.test(l);
  if (hasDr) {
    return all.find((p) => {
      const name = normalizeIntentText(p?.name || p?.full_name || '');
      return name && name.split(' ').some((part) => part.length > 2 && l.includes(part));
    }) || null;
  }
  return null;
};

const findSlotFromText = (text, slots) => {
  const m = String(text || '').match(/\b(\d{1,2}):(\d{2})\b/);
  if (!m || !Array.isArray(slots) || slots.length === 0) return null;
  const hh = String(parseInt(m[1], 10)).padStart(2, '0');
  const mm = m[2];
  const wanted = `${hh}:${mm}`;
  return slots.find((s) => {
    const label = s.time || new Date(s.isoTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return label.includes(wanted);
  }) || null;
};

// â”€â”€â”€ chat phases â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// init â†’ askName â†’ askSymptom â†’ askDate â†’ pickDoctor â†’ pickSlot â†’ confirm â†’ done
const PHASES = ['init', 'askName', 'askSymptom', 'askDate', 'pickDoctor', 'pickSlot', 'confirm', 'done'];

// â”€â”€â”€ message helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let _msgId = 0;
const botMsg  = (text) => ({ id: ++_msgId, role: 'assistant', text });
const userMsg = (text) => ({ id: ++_msgId, role: 'user',      text });

// â”€â”€â”€ component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SymptomBookingBot = ({ departmentId, departmentName } = {}) => {
  const { user } = useAuth();
  const [open, setOpen]           = useState(false);

  // conversation
  const [phase, setPhase]         = useState('init');
  const [chatLog, setChatLog]     = useState([]);   // {id, role, text}
  const [historyForLLM, setHistoryForLLM] = useState([]); // {role, content} for api

  // collected info
  const [patientName, setPatientName]     = useState('');
  const [symptom, setSymptom]             = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedSlot, setSelectedSlot]   = useState('');

  // data from API
  const [providers, setProviders]       = useState([]);
  const [providerList, setProviderList] = useState([]);   // filtered by symptom
  const [availableSlots, setAvailableSlots] = useState([]);

  // UI state
  const [inputText, setInputText]   = useState('');
  const [llmLoading, setLlmLoading] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [bookingMsg, setBookingMsg] = useState('');
  const [lookupMode, setLookupMode] = useState(false);
  const [lastLookupItems, setLastLookupItems] = useState([]);
  const [pendingReschedule, setPendingReschedule] = useState(null);
  const [pendingBulkCancel, setPendingBulkCancel] = useState([]);

  // voice
  const [recording, setRecording]     = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError]   = useState('');
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef   = useRef(null);
  const audioChunksRef   = useRef([]);

  const scrollRef = useRef(null);

  // auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [chatLog]);

  // â”€â”€ fetch all providers once on open â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    if (!open) return;
    const params = departmentId ? { departmentId, type: 'doctor' } : {};
    api.get('/providers', { params }).then((r) => {
      const list = Array.isArray(r.data?.providers) ? r.data.providers
                 : Array.isArray(r.data)            ? r.data
                 : [];
      setProviders(list);
    }).catch(() => {});
  }, [open, departmentId]);

  // â”€â”€ start conversation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    if (!open || phase !== 'init') return;
    const deptCtx = departmentName ? `${departmentName} dept ` : '';
    const greet = user?.name
      ? `Hi ${user.name}! I'm Abhi, your ${deptCtx}medical receptionist. What symptoms or health concerns are you experiencing today?`
      : `Hi there! I'm Abhi, your ${deptCtx}medical receptionist at GeoMedico. May I know your name?`;
    if (user?.name) {
      setPatientName(user.name);
      setPhase('askSymptom');
    } else {
      setPhase('askName');
    }
    setChatLog([botMsg(greet)]);
    setHistoryForLLM([{ role: 'assistant', content: greet }]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── filter providers by dept (priority) or by symptom specialty ──────────────────
  useEffect(() => {
    if (providers.length === 0) return;
    const doctors = providers.filter((p) => p.type === 'doctor');
    // In department mode all loaded providers are already dept-filtered
    if (departmentId) {
      setProviderList(doctors.length > 0 ? doctors : []);
      return;
    }
    if (!symptom) return;
    const { specialty } = symptomToSpecialty(symptom);
    const parseServices = (p) => { try { const raw = p.services; if (!raw) return []; if (Array.isArray(raw)) return raw; return JSON.parse(raw); } catch { return []; } };
    const filtered = doctors.filter((p) => {
      const specLc = (p.specialization || '').toLowerCase();
      const deptLc = (p.department || '').toLowerCase();
      const svcs = parseServices(p).map((s) => s.toLowerCase());
      return specLc.includes(specialty) || deptLc.includes(specialty) ||
             svcs.some((s) => s.includes(specialty) || specialty.includes(s));
    });
    setProviderList(filtered.length > 0 ? filtered : doctors.slice(0, 5));
  }, [symptom, providers, departmentId]);

  // â”€â”€ fetch real slots when provider + date are set â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    if (!selectedProvider || !preferredDate) return;
    const dateStr = preferredDate.match(/\d{4}-\d{2}-\d{2}/)
      ? preferredDate.match(/\d{4}-\d{2}-\d{2}/)[0]
      : new Date().toISOString().slice(0, 10);

    api.get(`/appointments/available-slots?providerId=${selectedProvider.id}&date=${dateStr}&duration=30`)
      .then((r) => {
        const free = (r.data?.slots || []).filter((s) => s.available).slice(0, 6);
        setAvailableSlots(free);
      })
      .catch(() => {
        // fallback: generate 3 slots 1 hour from now
        const fallback = [];
        const start = new Date();
        start.setMinutes(0, 0, 0);
        start.setHours(start.getHours() + 1);
        for (let i = 0; i < 3; i++) fallback.push({ isoTime: new Date(start.getTime() + i * 30 * 60000).toISOString(), time: '' });
        setAvailableSlots(fallback);
      });
  }, [selectedProvider, preferredDate]);

  // â”€â”€ call Ollama chat endpoint â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const askLLM = useCallback(async (newHistory, contextStr = '') => {
    setLlmLoading(true);
    try {
      const res = await api.post('/llm/chat', { messages: newHistory, context: contextStr });
      return (res.data?.reply || '').trim();
    } catch {
      return "I'm having a little trouble right now. Please try again.";
    } finally {
      setLlmLoading(false);
    }
  }, []);

  const fetchMyAppointments = useCallback(async (queryText = '') => {
    if (!user?.id) {
      return {
        ok: false,
        message: 'I can check appointments only for a signed-in patient account. Please log in first.',
      };
    }

    try {
      const q = normalizeIntentText(queryText || '');
      const wantsServed = /\bserved\b/.test(q) && !/\b(no|not|dont|don't|exclude|without)\b.*\bserved\b/.test(q);
      const scheduledOnly = /\b(upcoming|future|scheduled|only)\b/.test(q) || /\b(no|not|dont|don't|exclude|without)\b.*\bserved\b/.test(q);

      const [apptRes, providerRes] = await Promise.all([
        api.get(`/appointments?patientId=${user.id}`),
        providers.length > 0
          ? Promise.resolve({ data: { providers } })
          : api.get('/providers').catch(() => ({ data: { providers: [] } })),
      ]);

      const providerListRaw = Array.isArray(providerRes.data?.providers)
        ? providerRes.data.providers
        : Array.isArray(providerRes.data)
          ? providerRes.data
          : [];
      const providerById = new Map(providerListRaw.map((p) => [String(p.id), p]));

      const res = apptRes;
      const list = Array.isArray(res.data?.appointments) ? res.data.appointments : [];
      const relevant = list
        .filter((a) => {
          const st = String(a.status || '').toLowerCase();
          if (['cancelled'].includes(st)) return false;
          if (wantsServed) return st === 'served';
          if (scheduledOnly) return st === 'scheduled';
          return !['served', 'completed'].includes(st);
        })
        .map((a) => {
          const p = providerById.get(String(a.provider_id));
          const doctorName = p?.name || p?.full_name || (a.provider_id ? `Doctor #${a.provider_id}` : 'Assigned doctor');
          return { ...a, doctorName };
        })
        .sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));

      if (relevant.length === 0) {
        return { ok: true, message: 'I could not find any upcoming scheduled appointments for your account.' };
      }

      const top = relevant.slice(0, 3).map((a) => {
        const when = new Date(a.appointment_date).toLocaleString([], {
          year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit',
        });
        const ref = a.appointment_id || `#${a.id}`;
        return `${ref} with ${a.doctorName} on ${when} (${a.status || 'scheduled'})`;
      });

      const head = relevant.length === 1
        ? 'Yes, I found 1 scheduled appointment:'
        : `Yes, I found ${relevant.length} scheduled appointments:`;
      return { ok: true, message: `${head} ${top.join('; ')}`, items: relevant };
    } catch {
      return { ok: false, message: 'I could not fetch appointments right now. Please try again in a moment.' };
    }
  }, [user?.id, providers]);

  const cancelAppointments = useCallback(async (targets, reason) => {
    const uniq = [];
    (targets || []).forEach((a) => {
      if (!a?.id) return;
      if (!uniq.find((x) => x.id === a.id)) uniq.push(a);
    });
    if (uniq.length === 0) return { cancelled: [], failed: [] };

    const results = await Promise.allSettled(
      uniq.map((a) => api.post(`/appointments/${a.id}/cancel`, { reason }))
    );
    return {
      cancelled: uniq.filter((_, i) => results[i].status === 'fulfilled'),
      failed: uniq.filter((_, i) => results[i].status === 'rejected'),
    };
  }, []);

  // â”€â”€ push a user message and advance the conversation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || llmLoading || creating) return;

    // optimistic UI
    const uMsg = userMsg(text.trim());
    const updatedLog = [...chatLog, uMsg];
    setChatLog(updatedLog);
    setInputText('');

    const updatedHistory = [...historyForLLM, { role: 'user', content: text.trim() }];

    let botReply = '';
    let nextPhase = phase;
    const input = text.trim();

    if (phase === 'done') {
      const ln = normalizeIntentText(input);
      if (/\b(appointment|id|reference|number|booking|confirm|get|what|show)\b/.test(ln) && /\b(id|number|reference|booked|confirm)\b/.test(ln)) {
        botReply = bookingMsg || 'Your appointment is confirmed. Please check your appointments list for the full details.';
      } else {
        botReply = 'Your appointment is confirmed. Is there anything else I can help you with? You can ask me to check your appointments or book a new one.';
      }
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (isCancelReferenceIntent(input) || isCancelAllOnlyIntent(input)) {
      const norm = normalizeIntentText(input);
      let base = lastLookupItems;
      if (!Array.isArray(base) || base.length === 0) {
        const check = await fetchMyAppointments('upcoming scheduled appointments only');
        base = Array.isArray(check.items) ? check.items : [];
      }
      const targets = base.filter((a) => String(a.status || '').toLowerCase() === 'scheduled');
      if (targets.length === 0) {
        botReply = 'There are no scheduled appointments in the current list to cancel.';
      } else if (/\b(new|fresh|create|book)\b/.test(norm)) {
        setPendingBulkCancel(targets);
        setPendingReschedule(null);
        setLookupMode(false);
        setPhase('askSymptom');
        const refs = targets.map((a) => a.appointment_id || `#${a.id}`).join(', ');
        botReply = `Understood. I will cancel ${refs} after your new booking is confirmed. Please share your symptoms or preferred new date/time.`;
      } else {
        try {
          const { cancelled, failed } = await cancelAppointments(targets, 'Cancelled via chatbot by patient request');
          const cRefs = cancelled.map((a) => a.appointment_id || `#${a.id}`).join(', ');
          const fRefs = failed.map((a) => a.appointment_id || `#${a.id}`).join(', ');
          if (cancelled.length > 0 && failed.length === 0) {
            botReply = `Done. Cancelled: ${cRefs}.`;
          } else if (cancelled.length > 0 && failed.length > 0) {
            botReply = `Partially done. Cancelled: ${cRefs}. Could not cancel: ${fRefs}.`;
          } else {
            botReply = 'I could not cancel those appointments right now. Please try again.';
          }
          setLastLookupItems((prev) => prev.map((a) => (cancelled.find((c) => c.id === a.id) ? { ...a, status: 'cancelled' } : a)));
        } catch {
          botReply = 'I could not cancel those appointments right now. Please try again.';
        }
      }
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (phase === 'pickDoctor') {
      const picked = findProviderFromText(input, providerList.length > 0 ? providerList : providers);
      if (picked) {
        await handlePickDoctor(picked);
        return;
      }
    }

    if (phase === 'pickSlot') {
      const pickedSlot = findSlotFromText(input, availableSlots);
      if (pickedSlot) {
        await handlePickSlot(pickedSlot);
        return;
      }
    }

    if ((phase === 'confirm' || (selectedProvider && selectedSlot)) && isYesIntent(input)) {
      const bMsg = botMsg('Great! I am booking your appointment now.');
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: bMsg.text }]);
      setPhase('done');
      createAppointment();
      return;
    }

    if (isCancelAllAndRebookIntent(input) || isCancelAllOnlyIntent(input)) {
      const check = await fetchMyAppointments('upcoming scheduled appointments only');
      const items = Array.isArray(check.items) ? check.items.filter((a) => String(a.status || '').toLowerCase() === 'scheduled') : [];
      if (items.length === 0) {
        botReply = 'I could not find any scheduled appointments to cancel. You can proceed to book a new appointment.';
      } else {
        setPendingBulkCancel(items);
        setPendingReschedule(null);
        setLookupMode(false);
        setLastLookupItems(items);
        setPhase('askSymptom');
        const refs = items.map((a) => a.appointment_id || `#${a.id}`).join(', ');
        if (isCancelAllOnlyIntent(input) && !/\b(new|fresh|create|book)\b/.test(normalizeIntentText(input))) {
          botReply = `I will cancel these scheduled appointments after you confirm a replacement booking: ${refs}. Please share your symptoms or preferred new date/time.`;
        } else {
          botReply = `Understood. I will cancel these scheduled appointments after the new booking is confirmed: ${refs}. Please share your symptoms or preferred new date/time.`;
        }
      }
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (lookupMode && isDoctorFollowupIntent(input)) {
      if (lastLookupItems.length === 0) {
        botReply = 'Please ask me to check your scheduled appointments first.';
      } else if (lastLookupItems.length === 1) {
        botReply = `Your scheduled appointment is with ${lastLookupItems[0].doctorName}.`;
      } else {
        const names = lastLookupItems.slice(0, 3).map((a) => a.doctorName).join(', ');
        botReply = `You have appointments with: ${names}.`;
      }
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (isRescheduleIntent(input)) {
      const check = await fetchMyAppointments('upcoming scheduled appointments only');
      const candidates = Array.isArray(check.items) ? check.items : [];
      if (candidates.length === 0) {
        botReply = 'I could not find any scheduled appointment to reschedule. Please book a new appointment.';
      } else {
        const target = candidates[0];
        const ref = target.appointment_id || `#${target.id}`;
        const when = new Date(target.appointment_date).toLocaleString([], {
          year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit',
        });
        setPendingReschedule(target);
        setLookupMode(false);
        setLastLookupItems(candidates);
        setPhase('askSymptom');
        botReply = `Sure, I can reschedule ${ref} with ${target.doctorName} on ${when}. Please share your preferred new date or symptoms. I will cancel the old appointment after the new one is confirmed.`;
      }
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (isAppointmentCheckIntent(input) || (lookupMode && isAppointmentRefineIntent(input))) {
      const check = await fetchMyAppointments(input);
      botReply = check.message;
      setLookupMode(true);
      setLastLookupItems(Array.isArray(check.items) ? check.items : []);
      const bMsg = botMsg(botReply);
      setChatLog([...updatedLog, bMsg]);
      setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
      return;
    }

    if (phase === 'askName') {
      const cleanedName = input.replace(/^my name is\s+/i, '').replace(/\b(here)\b$/i, '').trim();
      setPatientName(cleanedName);
      nextPhase = 'askSymptom';
      botReply = `Thank you, ${cleanedName}. How may I help you today? You can describe symptoms for booking, or ask me to check your scheduled appointments.`;
    } else if (phase === 'askSymptom') {
      setSymptom(text.trim());
      setLookupMode(false);
      setLastLookupItems([]);
      nextPhase = 'askDate';
      const ctx = `Patient: ${patientName || text.trim()}, Symptom: ${text.trim()}.`;
      botReply = await askLLM([...updatedHistory], ctx);
    } else if (phase === 'askDate') {
      setPreferredDate(text.trim());
      nextPhase = 'pickDoctor';
      const { specialty, label: specialtyLabel } = symptomToSpecialty(symptom);
      const ctx = `Patient: ${patientName}, Symptom: ${symptom}, Preferred date: ${text.trim()}, Matching specialty: ${specialtyLabel}. Now present available doctors (listed separately in UI) and ask patient to tap one.`;
      botReply = await askLLM([...updatedHistory], ctx);
    } else if (phase === 'confirm') {
      const ln = normalizeIntentText(input);
      // If the user is asking about their appointment ID / reference, just answer — don't reset the flow
      if (/\b(appointment|id|number|reference|booking)\b/.test(ln) && /\b(id|number|reference|what|get|show|my)\b/.test(ln)) {
        botReply = 'I have not booked the appointment yet — please confirm first! Reply yes to confirm, or no to change something.';
        const bMsg = botMsg(botReply);
        setChatLog([...updatedLog, bMsg]);
        setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
        return;
      }
      const yes = isYesIntent(text.trim());
      if (yes) {
        botReply = "Great! I'm booking your appointment now.";
        nextPhase = 'done';
        // trigger booking after state update
      } else {
        botReply = "No problem. Which part would you like to change — the doctor, the date, or the time slot?";
        nextPhase = 'pickDoctor';
        setSelectedProvider(null);
        setSelectedSlot('');
      }
    } else {
      // fallback for pickDoctor/pickSlot - user typed instead of tapping
      const ctx = `Patient: ${patientName}, Symptom: ${symptom}, Date: ${preferredDate}, Provider: ${selectedProvider?.name || 'not selected'}, Slot: ${selectedSlot || 'not selected'}.`;
      botReply = await askLLM([...updatedHistory], ctx);
    }

    const bMsg = botMsg(botReply);
    setChatLog([...updatedLog, bMsg]);
    setHistoryForLLM([...updatedHistory, { role: 'assistant', content: botReply }]);
    setPhase(nextPhase);

    if (nextPhase === 'done') {
      createAppointment();
    }
  }, [phase, chatLog, historyForLLM, patientName, symptom, preferredDate, selectedProvider, selectedSlot, llmLoading, creating, askLLM, lookupMode, fetchMyAppointments, lastLookupItems, providerList, providers, availableSlots]); // eslint-disable-line react-hooks/exhaustive-deps

  // â”€â”€ doctor selected â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handlePickDoctor = useCallback((provider) => {
    setSelectedProvider(provider);
    setPhase('pickSlot');
    const name = provider.name || provider.full_name || `Dr. ${provider.id}`;
    const uText = `I'd like to see ${name}`;
    const uMsg2 = userMsg(uText);
    const updatedLog = [...chatLog, uMsg2];
    setChatLog(updatedLog);
    // Hardcoded reply — the LLM tends to hallucinate "booking done" here.
    const reply = `Great choice! Please pick a time slot for your appointment with ${name} on ${preferredDate}. The available slots are shown below.`;
    const bMsg2 = botMsg(reply);
    setChatLog([...updatedLog, bMsg2]);
    setHistoryForLLM([...historyForLLM, { role: 'user', content: uText }, { role: 'assistant', content: reply }]);
  }, [chatLog, historyForLLM, preferredDate]);

  // â”€â”€ slot selected â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handlePickSlot = useCallback(async (slot) => {
    setSelectedSlot(slot.isoTime);
    setPhase('confirm');
    const timeLabel = slot.time || new Date(slot.isoTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const uText = `I'll take the ${timeLabel} slot`;
    const uMsg3 = userMsg(uText);
    const updatedLog = [...chatLog, uMsg3];
    setChatLog(updatedLog);
    const updatedHistory = [...historyForLLM, { role: 'user', content: uText }];
    const providerName = selectedProvider?.name || selectedProvider?.full_name || 'the doctor';
    // Use a hardcoded confirmation message so the LLM cannot hallucinate a "booking done" reply.
    const reply = `Here is your booking summary:\n• Doctor: ${providerName}\n• Reason: ${symptom}\n• Date: ${preferredDate}\n• Time: ${timeLabel}\n\nShall I confirm this appointment? Please reply yes or no.`;
    const bMsg3 = botMsg(reply);
    setChatLog([...updatedLog, bMsg3]);
    setHistoryForLLM([...updatedHistory, { role: 'assistant', content: reply }]);
  }, [chatLog, historyForLLM, selectedProvider, patientName, symptom, preferredDate]);

  // â”€â”€ create appointment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const createAppointment = useCallback(async () => {
    if (!selectedProvider || !selectedSlot) return;
    if (!user?.id) {
      const msg = 'Booking needs a signed-in patient account. Please log in and try again.';
      setBookingMsg(msg);
      setChatLog((prev) => [...prev, botMsg(msg)]);
      return;
    }

    setCreating(true);
    try {
      const payload = {
        patientId: user?.id,
        doctorId: selectedProvider.id,
        appointmentDate: selectedSlot,
        durationMinutes: 30,
        type: symptomToType(symptom),
        reason: symptom,
        notes: `Auto-booked via agentic bot. Patient: ${patientName}.`,
        appointmentSource: pendingReschedule ? 'reschedule' : 'bot',
        ...(departmentId ? { departmentId: Number(departmentId) } : {}),
      };
      const res = await api.post('/appointments', payload);
      if (res.data?.appointment) {
        const appointmentId = res.data?.appointment?.appointment_id || res.data?.appointmentId || res.data?.appointment?.id;
        let ok = `Appointment confirmed. Your appointment ID is ${appointmentId}.`;

        const cancelTargets = [];
        if (pendingReschedule?.id) cancelTargets.push(pendingReschedule);
        if (Array.isArray(pendingBulkCancel) && pendingBulkCancel.length > 0) {
          pendingBulkCancel.forEach((a) => {
            if (!cancelTargets.find((x) => x.id === a.id)) cancelTargets.push(a);
          });
        }

        if (cancelTargets.length > 0) {
          try {
            const { cancelled, failed } = await cancelAppointments(
              cancelTargets,
              `Rebooked via chatbot to ${appointmentId}`
            );

            if (cancelled.length > 0) {
              const refs = cancelled.map((a) => a.appointment_id || `#${a.id}`).join(', ');
              ok = `${ok} Cancelled previous appointment(s): ${refs}.`;
            }
            if (failed.length > 0) {
              const refs = failed.map((a) => a.appointment_id || `#${a.id}`).join(', ');
              ok = `${ok} Could not cancel: ${refs}. Please cancel these manually from your appointment list.`;
            }
          } catch {
            ok = `${ok} I could not cancel previous appointment(s) automatically. Please cancel them from your appointment list.`;
          }
        }

        setBookingMsg(ok);
        setChatLog((prev) => [...prev, botMsg(ok)]);
        setPendingReschedule(null);
        setPendingBulkCancel([]);
      } else {
        const msg = 'Booking failed. Please try another slot.';
        setBookingMsg(msg);
        setChatLog((prev) => [...prev, botMsg(msg)]);
      }
    } catch (e) {
      const msg = e?.response?.data?.error || 'Booking failed. Please try again.';
      setBookingMsg(msg);
      setChatLog((prev) => [...prev, botMsg(msg)]);
    } finally {
      setCreating(false);
    }
  }, [user, selectedProvider, selectedSlot, symptom, patientName, pendingReschedule, pendingBulkCancel, cancelAppointments, lastLookupItems]);

  // â”€â”€ voice recording â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const stopActiveStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const submitVoiceBlob = async (blob) => {
    setVoiceLoading(true);
    setVoiceError('');
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'recording.webm');
      formData.append('languageCode', 'or-IN');
      const res = await api.post('/voice-symptoms/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const translated = res.data?.translatedText || res.data?.transcribedText || '';
      if (translated) setInputText(translated);
    } catch {
      setVoiceError('Voice transcription failed. Please type instead.');
    } finally {
      setVoiceLoading(false);
    }
  };

  const startRecording = async () => {
    if (recording || voiceLoading) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Browser does not support microphone capture.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stopActiveStream();
        mediaRecorderRef.current = null;
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        audioChunksRef.current = [];
        await submitVoiceBlob(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setVoiceError('Microphone permission denied.');
      stopActiveStream();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const reset = () => {
    setPhase('init');
    setChatLog([]);
    setHistoryForLLM([]);
    setPatientName('');
    setSymptom('');
    setPreferredDate('');
    setSelectedProvider(null);
    setSelectedSlot('');
    setLookupMode(false);
    setLastLookupItems([]);
    setPendingReschedule(null);
    setPendingBulkCancel([]);
    setInputText('');
    setBookingMsg('');
    setVoiceError('');
    setAvailableSlots([]);
    if (recording) stopRecording(); else stopActiveStream();
  };

  // â”€â”€ closed state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (!open) {
    return (
      <Portal>
        <IconButton
          color="primary"
          onClick={() => { setOpen(true); if (phase === 'init') { /* will re-init via useEffect */ } }}
          sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300, boxShadow: 3, bgcolor: 'white' }}
          aria-label="Open appointment helper"
        >
          <ChatIcon />
        </IconButton>
      </Portal>
    );
  }

  // â”€â”€ render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const canSend = inputText.trim() && !llmLoading && !creating && phase !== 'done';

  return (
    <Portal>
    <Paper
      elevation={8}
      sx={{
        position: 'fixed', bottom: 16, right: 16,
        width: 380, maxWidth: '95vw',
        height: 580, maxHeight: '90vh',
        borderRadius: 3, overflow: 'hidden', zIndex: 1400,
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* â”€â”€ header â”€â”€ */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, bgcolor: 'primary.main', color: 'white', flexShrink: 0 }}>
        <SmartToyIcon />
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>Abhi - Medical Receptionist</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>GeoMedico - Powered by Ollama</Typography>
        </Box>
        <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: 'white' }} aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* â”€â”€ chat area â”€â”€ */}
      <Box ref={scrollRef} sx={{ flex: 1, overflowY: 'auto', p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {chatLog.map((m) => {
          const isBot = m.role === 'assistant';
          return (
            <Box key={m.id} sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.75, flexDirection: isBot ? 'row' : 'row-reverse' }}>
              <Avatar sx={{ width: 28, height: 28, bgcolor: isBot ? 'primary.main' : 'secondary.main', fontSize: 14 }}>
                {isBot ? <SmartToyIcon sx={{ fontSize: 16 }} /> : <PersonIcon sx={{ fontSize: 16 }} />}
              </Avatar>
              <Paper
                variant="outlined"
                sx={{
                  px: 1.5, py: 0.75, maxWidth: '78%', borderRadius: 2,
                  bgcolor: isBot ? 'grey.100' : 'primary.light',
                  borderColor: isBot ? 'grey.300' : 'primary.light',
                }}
              >
                <Typography variant="body2">{m.text}</Typography>
              </Paper>
            </Box>
          );
        })}

        {/* typing indicator */}
        {llmLoading && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main' }}><SmartToyIcon sx={{ fontSize: 16 }} /></Avatar>
            <CircularProgress size={16} />
          </Box>
        )}

        {/* â”€â”€ doctor picker â”€â”€ */}
        {phase === 'pickDoctor' && providerList.length > 0 && (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>{symptom ? (symptomToSpecialty(symptom).label + ' specialists matching your concern:') : 'Choose a doctor:'}</Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} mt={0.5}>
              {providerList.map((p) => {
                const name = p.name || p.full_name || `Dr. ${p.id}`;
                const spec = p.specialization ? ` • ${p.specialization}` : '';
                const hospitalId = p.hospital_id || p.hospitalId;
                const hospitalProvider = hospitalId
                  ? providers.find((h) => String(h.id) === String(hospitalId) && h.type === 'hospital')
                  : null;
                const hospital = hospitalProvider
                  ? ` (${hospitalProvider.name || hospitalProvider.full_name || hospitalProvider.email})`
                  : '';
                return (
                  <Chip
                    key={p.id}
                    label={`${name}${spec}${hospital}`}
                    color={selectedProvider?.id === p.id ? 'primary' : 'default'}
                    variant={selectedProvider?.id === p.id ? 'filled' : 'outlined'}
                    size="small"
                    onClick={() => handlePickDoctor(p)}
                  />
                );
              })}
            </Stack>
          </Box>
        )}

        {/* â”€â”€ slot picker â”€â”€ */}
        {phase === 'pickSlot' && (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>
              {availableSlots.length > 0 ? 'Choose a time slot:' : 'Loading slotsâ€¦'}
            </Typography>
            {availableSlots.length > 0 && (
              <Stack direction="row" flexWrap="wrap" gap={0.75} mt={0.5}>
                {availableSlots.map((s) => {
                  const label = s.time || new Date(s.isoTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <Chip
                      key={s.isoTime}
                      label={label}
                      color={selectedSlot === s.isoTime ? 'primary' : 'default'}
                      variant={selectedSlot === s.isoTime ? 'filled' : 'outlined'}
                      size="small"
                      onClick={() => handlePickSlot(s)}
                    />
                  );
                })}
              </Stack>
            )}
          </Box>
        )}

        {/* â”€â”€ booking result â”€â”€ */}
        {bookingMsg && (
          <Typography variant="body2" color={bookingMsg.startsWith('Appointment confirmed') ? 'success.main' : 'error.main'} sx={{ px: 0.5 }}>
            {bookingMsg}
          </Typography>
        )}

        {creating && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="caption" color="text.secondary">Booking your appointmentâ€¦</Typography>
          </Box>
        )}
      </Box>

      {/* â”€â”€ input bar â”€â”€ */}
      <Divider />
      <Box sx={{ p: 1, display: 'flex', gap: 0.5, alignItems: 'flex-end', flexShrink: 0 }}>
        <TextField
          size="small"
          multiline
          maxRows={3}
          placeholder={phase === 'done' ? 'Appointment booked!' : 'Type a messageâ€¦'}
          value={inputText}
          disabled={phase === 'done' || llmLoading}
          onChange={(e) => { setInputText(e.target.value); if (voiceError) setVoiceError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputText); } }}
          sx={{ flex: 1 }}
        />
        <IconButton
          color={recording ? 'error' : 'default'}
          onClick={recording ? stopRecording : startRecording}
          disabled={voiceLoading || phase === 'done'}
          size="small"
          aria-label={recording ? 'Stop recording' : 'Speak in Odia'}
        >
          {voiceLoading ? <CircularProgress size={18} /> : recording ? <StopIcon /> : <MicIcon />}
        </IconButton>
        <IconButton
          color="primary"
          onClick={() => sendMessage(inputText)}
          disabled={!canSend}
          size="small"
          aria-label="Send"
        >
          <SendIcon />
        </IconButton>
      </Box>
      {voiceError && (
        <Typography variant="caption" color="error" sx={{ px: 1.5, pb: 0.5 }}>{voiceError}</Typography>
      )}

      {/* â”€â”€ footer actions â”€â”€ */}
      <Box sx={{ px: 1, pb: 1, display: 'flex', justifyContent: 'flex-end', flexShrink: 0 }}>
        <Button size="small" variant="text" sx={{ color: 'text.secondary', fontSize: 11 }} onClick={reset}>
          Start over
        </Button>
      </Box>
    </Paper>
    </Portal>
  );
};

export default SymptomBookingBot;
