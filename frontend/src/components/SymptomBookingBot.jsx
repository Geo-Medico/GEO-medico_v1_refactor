import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box, Paper, Typography, IconButton, Button, Stack,
  TextField, Chip, CircularProgress, Divider, Avatar,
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
const symptomToType = (text) => {
  const l = text.toLowerCase();
  if (l.includes('fever') || l.includes('flu') || l.includes('cough')) return 'primary-care';
  if (l.includes('pain') || l.includes('injury')) return 'urgent consult';
  if (l.includes('skin') || l.includes('rash')) return 'dermatology';
  if (l.includes('heart') || l.includes('cardio')) return 'cardiology';
  if (l.includes('diabetes') || l.includes('sugar')) return 'endocrinology';
  return 'consult';
};

const symptomToSpecialty = (text) => {
  const l = text.toLowerCase();
  if (l.includes('heart') || l.includes('cardio') || l.includes('chest')) return 'cardiology';
  if (l.includes('diabetes') || l.includes('thyroid') || l.includes('sugar')) return 'endocrinology';
  if (l.includes('skin') || l.includes('rash') || l.includes('acne')) return 'dermatology';
  if (l.includes('injury') || l.includes('fracture') || l.includes('joint')) return 'orthopedics';
  if (l.includes('pregnan') || l.includes('gyn')) return 'ob/gyn';
  return 'general';
};

// â”€â”€â”€ chat phases â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// init â†’ askName â†’ askSymptom â†’ askDate â†’ pickDoctor â†’ pickSlot â†’ confirm â†’ done
const PHASES = ['init', 'askName', 'askSymptom', 'askDate', 'pickDoctor', 'pickSlot', 'confirm', 'done'];

// â”€â”€â”€ message helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let _msgId = 0;
const botMsg  = (text) => ({ id: ++_msgId, role: 'assistant', text });
const userMsg = (text) => ({ id: ++_msgId, role: 'user',      text });

// â”€â”€â”€ component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SymptomBookingBot = () => {
  const { user } = useAuth();
  const [open, setOpen]           = useState(true);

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
    api.get('/providers').then((r) => {
      const list = Array.isArray(r.data?.providers) ? r.data.providers
                 : Array.isArray(r.data)            ? r.data
                 : [];
      setProviders(list);
    }).catch(() => {});
  }, [open]);

  // â”€â”€ start conversation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    if (!open || phase !== 'init') return;
    const greet = user?.name
      ? `Hi ${user.name}! ðŸ‘‹ I'm Abhi, your medical receptionist. What symptoms or health concerns are you experiencing today?`
      : `Hi there! ðŸ‘‹ I'm Abhi, your medical receptionist at GeoMedico. May I know your name?`;
    if (user?.name) {
      setPatientName(user.name);
      setPhase('askSymptom');
    } else {
      setPhase('askName');
    }
    setChatLog([botMsg(greet)]);
    setHistoryForLLM([{ role: 'assistant', content: greet }]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // â”€â”€ filter providers when symptom is set â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    if (!symptom || providers.length === 0) return;
    const specialty = symptomToSpecialty(symptom);
    const filtered = providers.filter((p) =>
      (p.specialization || '').toLowerCase().includes(specialty) ||
      (p.department || '').toLowerCase().includes(specialty)
    );
    setProviderList(filtered.length > 0 ? filtered : providers.slice(0, 5));
  }, [symptom, providers]);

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

    if (phase === 'askName') {
      setPatientName(text.trim());
      nextPhase = 'askSymptom';
      const ctx = `Patient name: ${text.trim()}`;
      botReply = await askLLM([...updatedHistory], ctx);
    } else if (phase === 'askSymptom') {
      setSymptom(text.trim());
      nextPhase = 'askDate';
      const ctx = `Patient: ${patientName || text.trim()}, Symptom: ${text.trim()}.`;
      botReply = await askLLM([...updatedHistory], ctx);
    } else if (phase === 'askDate') {
      setPreferredDate(text.trim());
      nextPhase = 'pickDoctor';
      const specialty = symptomToSpecialty(symptom);
      const ctx = `Patient: ${patientName}, Symptom: ${symptom}, Preferred date: ${text.trim()}, Matching specialty: ${specialty}. Now present available doctors (listed separately in UI) and ask patient to tap one.`;
      botReply = await askLLM([...updatedHistory], ctx);
    } else if (phase === 'confirm') {
      const yes = /\b(yes|confirm|ok|sure|book|proceed|correct|yeah|yep)\b/i.test(text.trim());
      if (yes) {
        botReply = "Great! I'm booking your appointment now.";
        nextPhase = 'done';
        // trigger booking after state update
      } else {
        botReply = "No problem! Which part would you like to change â€” the doctor, the date, or the time slot?";
        nextPhase = 'pickDoctor';
        setSelectedProvider(null);
        setSelectedSlot('');
      }
    } else {
      // fallback for pickDoctor/pickSlot â€” user typed instead of tapping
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
  }, [phase, chatLog, historyForLLM, patientName, symptom, preferredDate, selectedProvider, selectedSlot, llmLoading, creating, askLLM]); // eslint-disable-line react-hooks/exhaustive-deps

  // â”€â”€ doctor selected â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handlePickDoctor = useCallback(async (provider) => {
    setSelectedProvider(provider);
    setPhase('pickSlot');
    const name = provider.name || provider.full_name || `Dr. ${provider.id}`;
    const uText = `I'd like to see ${name}`;
    const uMsg2 = userMsg(uText);
    const updatedLog = [...chatLog, uMsg2];
    setChatLog(updatedLog);
    const updatedHistory = [...historyForLLM, { role: 'user', content: uText }];
    const ctx = `Patient picked doctor: ${name}. Specialty: ${provider.specialization || 'General'}. Fetching available slots for ${preferredDate}. Ask the patient to pick a time slot (shown in UI).`;
    const reply = await askLLM(updatedHistory, ctx);
    const bMsg2 = botMsg(reply);
    setChatLog([...updatedLog, bMsg2]);
    setHistoryForLLM([...updatedHistory, { role: 'assistant', content: reply }]);
  }, [chatLog, historyForLLM, preferredDate, askLLM]);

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
    const ctx = `Booking summary â€” Patient: ${patientName}, Symptom: ${symptom}, Doctor: ${providerName}, Date/time: ${timeLabel} on ${preferredDate}. Ask the patient to confirm.`;
    const reply = await askLLM(updatedHistory, ctx);
    const bMsg3 = botMsg(reply);
    setChatLog([...updatedLog, bMsg3]);
    setHistoryForLLM([...updatedHistory, { role: 'assistant', content: reply }]);
  }, [chatLog, historyForLLM, selectedProvider, patientName, symptom, preferredDate, askLLM]);

  // â”€â”€ create appointment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const createAppointment = useCallback(async () => {
    if (!selectedProvider || !selectedSlot) return;
    setCreating(true);
    try {
      const payload = {
        patientId: user?.id,
        providerId: selectedProvider.id,
        appointmentDate: selectedSlot,
        durationMinutes: 30,
        type: symptomToType(symptom),
        reason: symptom,
        notes: `Auto-booked via agentic bot. Patient: ${patientName}.`,
      };
      const res = await api.post('/appointments', payload);
      if (res.data?.appointment) {
        setBookingMsg('âœ… Your appointment has been booked! Check your schedule.');
      } else {
        setBookingMsg('âŒ Booking failed. Please try another slot.');
      }
    } catch {
      setBookingMsg('âŒ Booking failed. Please try again.');
    } finally {
      setCreating(false);
    }
  }, [user, selectedProvider, selectedSlot, symptom, patientName]);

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
    setInputText('');
    setBookingMsg('');
    setVoiceError('');
    setAvailableSlots([]);
    if (recording) stopRecording(); else stopActiveStream();
  };

  // â”€â”€ closed state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (!open) {
    return (
      <IconButton
        color="primary"
        onClick={() => { setOpen(true); if (phase === 'init') { /* will re-init via useEffect */ } }}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300, boxShadow: 3, bgcolor: 'white' }}
        aria-label="Open appointment helper"
      >
        <ChatIcon />
      </IconButton>
    );
  }

  // â”€â”€ render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const canSend = inputText.trim() && !llmLoading && !creating && phase !== 'done';

  return (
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
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>Abhi â€” Medical Receptionist</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>GeoMedico Â· Powered by Ollama</Typography>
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
            <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>Choose a doctor:</Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} mt={0.5}>
              {providerList.map((p) => {
                const name = p.name || p.full_name || `Dr. ${p.id}`;
                const spec = p.specialization ? ` â€¢ ${p.specialization}` : '';
                return (
                  <Chip
                    key={p.id}
                    label={`${name}${spec}`}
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
          <Typography variant="body2" color={bookingMsg.startsWith('âœ…') ? 'success.main' : 'error.main'} sx={{ px: 0.5 }}>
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
  );
};

export default SymptomBookingBot;
