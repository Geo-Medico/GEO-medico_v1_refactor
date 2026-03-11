import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Paper, Typography, IconButton, Button, Divider, Stack, TextField, Chip, CircularProgress, Tooltip } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// Simple mapping from symptoms to visit type
const symptomToType = (text) => {
  const lower = text.toLowerCase();
  if (lower.includes('fever') || lower.includes('flu') || lower.includes('cough')) return 'primary-care';
  if (lower.includes('pain') || lower.includes('injury')) return 'urgent consult';
  if (lower.includes('skin') || lower.includes('rash')) return 'dermatology';
  if (lower.includes('heart') || lower.includes('cardio')) return 'cardiology';
  if (lower.includes('diabetes') || lower.includes('sugar')) return 'endocrinology';
  return 'consult';
};

// Map symptoms to the most relevant medical specialty to shortlist doctors
const symptomToSpecialty = (text) => {
  const lower = text.toLowerCase();
  if (lower.includes('heart') || lower.includes('cardio') || lower.includes('chest')) return 'cardiology';
  if (lower.includes('diabetes') || lower.includes('thyroid') || lower.includes('sugar')) return 'endocrinology';
  if (lower.includes('skin') || lower.includes('rash') || lower.includes('acne')) return 'dermatology';
  if (lower.includes('injury') || lower.includes('fracture') || lower.includes('back pain') || lower.includes('joint')) return 'orthopedics';
  if (lower.includes('pregnan') || lower.includes('obgyn') || lower.includes('gyn')) return 'ob/gyn';
  if (lower.includes('fever') || lower.includes('flu') || lower.includes('cough')) return 'internal';
  return 'general';
};

// Choose department ID when possible based on symptom keywords
const symptomToTarget = (text, departments) => {
  const lower = text.toLowerCase();
  const choices = [
    { keys: ['heart', 'cardio', 'chest'], dept: 'cardiology' },
    { keys: ['diabetes', 'thyroid', 'sugar'], dept: 'endocrinology' },
    { keys: ['skin', 'rash', 'acne'], dept: 'dermatology' },
    { keys: ['injury', 'fracture', 'back pain', 'joint'], dept: 'orthopedics' },
    { keys: ['pregnan', 'obgyn', 'gyn'], dept: 'ob/gyn' },
    { keys: ['fever', 'flu', 'cough'], dept: 'internal' },
  ];
  const matched = choices.find((c) => c.keys.some((k) => lower.includes(k)));
  const deptName = matched?.dept || 'general';
  const deptId = departments.find((d) => (d.name || '').toLowerCase().includes(deptName))?.id || null;
  return { deptName, deptId };
};

// Generate next three 30-minute slots starting one hour from now
const generateSlots = () => {
  const slots = [];
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  for (let i = 0; i < 3; i++) {
    const slot = new Date(start.getTime() + i * 30 * 60000);
    slots.push(slot.toISOString());
  }
  return slots;
};

const SymptomBookingBot = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(true);
  const [providers, setProviders] = useState([]);
  const [hospitalMap, setHospitalMap] = useState({});
  const [departments, setDepartments] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [symptom, setSymptom] = useState(''); // committed symptom
  const [symptomInput, setSymptomInput] = useState(''); // user typing
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [llmGreeting, setLlmGreeting] = useState('');
  const [messages, setMessages] = useState([]);
  const [recording, setRecording] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [voicePreview, setVoicePreview] = useState(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const slots = useMemo(() => generateSlots(), []);
  const timeGreeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    if (hour < 21) return 'Good evening';
    return 'Good night';
  }, []);

  useEffect(() => {
    if (!open) return;
    const fetchProviders = async () => {
      try {
        setLoadingProviders(true);
        const res = await api.get('/providers');
        const list = res.data?.providers || [];
        const hospitals = list.filter((p) => (p.type || '').toLowerCase() === 'hospital');
        const hospitalsById = hospitals.reduce((acc, h) => {
          acc[h.id] = h.name || h.full_name || h.email || `Hospital ${h.id}`;
          return acc;
        }, {});
        const doctors = list
          .filter((p) => (p.type || '').toLowerCase() === 'doctor')
          .map((p) => ({
            ...p,
            hospitalName: hospitalsById[p.hospital_id || p.hospitalId] || null,
          }));
        setHospitalMap(hospitalsById);
        setProviders(doctors);
      } catch (err) {
        console.warn('Failed to load providers', err?.response?.status);
      } finally {
        setLoadingProviders(false);
      }
    };
    fetchProviders();
  }, [open]);

  useEffect(() => () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks?.().forEach((track) => track.stop());
    } catch (err) {
      // No-op; component is unmounting.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const fetchDepartments = async () => {
      try {
        const res = await api.get('/departments');
        setDepartments(res.data?.departments || res.data || []);
      } catch (err) {
        console.warn('Failed to load departments', err?.response?.status);
      }
    };
    const fetchGreeting = async () => {
      try {
        const res = await api.post('/llm/greeting', { name: 'Abhi' });
        if (res.data?.greeting) {
          const text = res.data.greeting;
          setLlmGreeting(text);
          setMessages((prev) => [{ id: 'greet', sender: 'bot', text }, ...prev.filter((m) => m.id !== 'greet')]);
        }
      } catch (err) {
        // fallback will be used
      }
    };
    fetchDepartments();
    fetchGreeting();
  }, [open]);

  useEffect(() => {
    if (messages.length === 0 && !llmGreeting) {
      const fallback = `Hi, this is Abhi. ${timeGreeting}! May I help you?`;
      setMessages([{ id: 'greet', sender: 'bot', text: fallback }]);
    }
  }, [messages.length, llmGreeting, timeGreeting]);

  const recommendedProviders = useMemo(() => {
    if (!symptom) return [];
    const target = symptomToTarget(symptom, departments);
    const specialty = symptomToSpecialty(symptom).toLowerCase();
    return providers.filter((p) => {
      const spec = (p.specialization || '').toLowerCase();
      const deptMatch = target.deptId && (p.department_id || p.departmentId) && Number(p.department_id || p.departmentId) === Number(target.deptId);
      const specMatch = specialty !== 'general' && spec.includes(specialty);
      return deptMatch || specMatch;
    });
  }, [providers, symptom, departments]);

  const providerList = useMemo(() => {
    if (!symptom) return [];
    return recommendedProviders;
  }, [recommendedProviders, symptom]);

  const hospitalMatches = useMemo(() => {
    const ids = new Set();
    recommendedProviders.forEach((p) => {
      const hid = p.hospital_id || p.hospitalId;
      if (hid) ids.add(hid);
    });
    return Array.from(ids).map((id) => ({ id, name: hospitalMap[id] || `Hospital ${id}` }));
  }, [recommendedProviders, hospitalMap]);

  useEffect(() => {
    if (!symptom) {
      setSelectedProvider(null);
      return;
    }
    if (!selectedProvider && providerList.length) {
      setSelectedProvider(providerList[0]);
    }
  }, [providerList, selectedProvider, symptom]);

  const handleSelectProvider = (p) => {
    setSelectedProvider(p);
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
  };

  const commitSymptom = async (textOverride) => {
    const rawInput = textOverride ?? symptomInput;
    const trimmed = (rawInput || '').trim();
    setSymptom(trimmed);
    setMessage('');
    setSelectedProvider(null);
    setSelectedSlot('');
    setSymptomInput('');
    if (trimmed) {
      const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
      const ack = {
        id: `b-${Date.now()}-ack`,
        sender: 'bot',
        text: `Got it. Checking ${symptomToSpecialty(trimmed)} and nearby hospitals for you...`,
      };
      setMessages((prev) => [...prev, userMsg, ack]);
      try {
        const res = await api.post('/llm/recommendation', { symptom: trimmed });
        const rec = (res.data?.recommendation || '').trim();
        if (rec) {
          setMessages((prev) => [...prev, { id: `b-${Date.now()}-rec`, sender: 'bot', text: rec }]);
        }
      } catch (err) {
        // silent fail, keep existing flow
      }
    }
  };

  const stopActiveStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks?.().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        if (typeof result === 'string') {
          const base64 = result.includes(',') ? result.split(',').pop() : result;
          resolve(base64);
        } else {
          reject(new Error('Unable to read audio blob.'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const submitVoiceBlob = async (blob) => {
    if (!blob || blob.size === 0) {
      setVoiceError('No audio captured. Please try again.');
      return;
    }

    setVoiceLoading(true);
    setVoiceError('');
    try {
      const audioContent = await blobToBase64(blob);
      const res = await api.post('/voice-symptoms', {
        audioContent,
        mimeType: blob.type || 'audio/webm',
        languageCode: 'or-IN',
      });

      const originalText = res.data?.originalText || '';
      const translatedText = res.data?.translatedText || originalText;
      const finalSymptom = (translatedText || originalText || '').trim();
      setVoicePreview({ original: originalText, translated: translatedText });

      if (finalSymptom) {
        await commitSymptom(finalSymptom);
      } else {
        setVoiceError('Could not interpret the speech. Please try again.');
      }
    } catch (err) {
      const detail = err?.response?.data?.error || err.message || 'Could not transcribe audio.';
      setVoiceError(detail);
    } finally {
      setVoiceLoading(false);
    }
  };

  const startRecording = async () => {
    if (recording || voiceLoading) return;
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Browser does not support microphone capture.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = async () => {
        stopActiveStream();
        mediaRecorderRef.current = null;
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        audioChunksRef.current = [];
        await submitVoiceBlob(audioBlob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (err) {
      console.error('Microphone error', err);
      setVoiceError('Microphone permission denied.');
      stopActiveStream();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleMicToggle = () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const reset = () => {
    setSymptom('');
    setSymptomInput('');
    setSelectedProvider(null);
    setSelectedSlot('');
    setMessage('');
    setVoicePreview(null);
    setVoiceError('');
    if (recording) {
      stopRecording();
    } else {
      stopActiveStream();
    }
  };

  const createAppointment = async () => {
    if (!selectedProvider || !selectedSlot || !symptom) return;
    try {
      setCreating(true);
      setMessage('');
      const type = symptomToType(symptom);
      const payload = {
        patientId: user?.id,
        providerId: selectedProvider.id,
        appointmentDate: selectedSlot,
        durationMinutes: 30,
        type,
        reason: symptom,
        notes: `Auto-created from symptom bot: ${symptom}`,
      };
      const res = await api.post('/appointments', payload);
      if (res.data?.appointment) {
        setMessage('Appointment booked. It will appear in your schedule and your doctor portal now.');
        setCreating(false);
        return;
      }
      setMessage('Could not create appointment. Please try another slot.');
    } catch (err) {
      console.error('Appointment create failed', err);
      setMessage('Time slot unavailable. Pick another.');
    } finally {
      setCreating(false);
    }
  };

  if (!open) {
    return (
      <IconButton
        color="primary"
        onClick={() => setOpen(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300, boxShadow: 3, bgcolor: 'white' }}
        aria-label="Open appointment helper"
      >
        <ChatIcon />
      </IconButton>
    );
  }

  return (
    <Paper
      elevation={6}
      sx={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        width: 360,
        maxWidth: '92vw',
        borderRadius: 2,
        overflow: 'hidden',
        zIndex: 1400,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Quick Triage
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close helper" sx={{ color: 'white' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Paper variant="outlined" sx={{ maxHeight: 220, overflowY: 'auto', p: 1, borderRadius: 1 }}>
          <Stack spacing={1}>
            {messages.map((m) => (
              <Box
                key={m.id}
                sx={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  bgcolor: m.sender === 'user' ? 'primary.light' : 'grey.100',
                  color: 'text.primary',
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 1.5,
                  maxWidth: '85%',
                }}
              >
                <Typography variant="body2">{m.text}</Typography>
              </Box>
            ))}
            {messages.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                Start by sharing a symptom.
              </Typography>
            )}
          </Stack>
        </Paper>
        <Typography variant="body2">What symptom are you experiencing?</Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            size="small"
            placeholder="e.g., fever, cough, chest pain"
            value={symptomInput}
            onChange={(e) => {
              setSymptomInput(e.target.value);
              if (voicePreview) setVoicePreview(null);
              if (voiceError) setVoiceError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitSymptom();
              }
            }}
            fullWidth
          />
          <Tooltip title={recording ? 'Stop recording' : 'Speak symptom in Odia'}>
            <span>
              <IconButton
                color={recording ? 'error' : 'primary'}
                onClick={handleMicToggle}
                disabled={voiceLoading}
                size="large"
              >
                {recording ? <StopIcon /> : <MicIcon />}
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="contained" onClick={() => commitSymptom()} disabled={!symptomInput.trim()}>
            Send
          </Button>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Type your concern, or tap the mic to speak in Odia and let us translate it to English for triage.
        </Typography>
        {voiceLoading && (
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={16} />
            <Typography variant="caption" color="text.secondary">
              Transcribing Odia audio...
            </Typography>
          </Stack>
        )}
        {voicePreview && (
          <Paper variant="outlined" sx={{ p: 1, borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Odia: {voicePreview.original || '—'}
            </Typography>
            <Typography variant="caption" display="block">
              English: {voicePreview.translated || '—'}
            </Typography>
          </Paper>
        )}
        {voiceError && (
          <Typography variant="caption" color="error">
            {voiceError}
          </Typography>
        )}

        <Divider />

        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LocalHospitalIcon fontSize="small" /> Suggested doctor/hospital {symptom ? `(best match: ${symptomToSpecialty(symptom)})` : ''}
        </Typography>
        {loadingProviders ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
            <CircularProgress size={20} />
          </Box>
        ) : !symptom ? (
          <Typography variant="body2" color="text.secondary">
            Enter a symptom to get tailored doctor or hospital suggestions.
          </Typography>
        ) : providerList.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No doctors found for that department. Try a different symptom or choose a general consultation.
          </Typography>
        ) : (
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {providerList.map((p) => {
              const isRecommended = recommendedProviders.some((r) => r.id === p.id);
              const name = p.name || p.full_name || `Dr. ${p.id}`;
              const hospitalLabel = p.hospitalName || hospitalMap[p.hospital_id || p.hospitalId] || 'Hospital';
              const specialtyLabel = p.specialization ? ` • ${p.specialization}` : '';
              const label = `${name}${specialtyLabel} • ${hospitalLabel}`;
              return (
                <Chip
                  key={p.id}
                  label={label}
                  color={selectedProvider?.id === p.id ? 'primary' : isRecommended ? 'success' : 'default'}
                  variant={selectedProvider?.id === p.id ? 'filled' : 'outlined'}
                  onClick={() => handleSelectProvider(p)}
                />
              );
            })}
          </Stack>
        )}

        {hospitalMatches.length > 0 && symptom && (
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {hospitalMatches.map((h) => (
              <Chip key={h.id} label={`Hospital • ${h.name}`} variant="outlined" />
            ))}
          </Stack>
        )}

        <Divider />

        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AccessTimeIcon fontSize="small" /> Pick a time
        </Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {slots.map((slot) => (
            <Chip
              key={slot}
              label={new Date(slot).toLocaleString()}
              variant={selectedSlot === slot ? 'filled' : 'outlined'}
              color={selectedSlot === slot ? 'primary' : 'default'}
              onClick={() => handleSelectSlot(slot)}
            />
          ))}
        </Stack>

        <Button
          variant="contained"
          fullWidth
          disabled={!symptom || !selectedProvider || !selectedSlot || creating}
          onClick={createAppointment}
          startIcon={<CheckCircleIcon />}
        >
          {creating ? 'Booking...' : 'Book this appointment'}
        </Button>
        <Button variant="text" fullWidth onClick={reset} sx={{ color: 'text.secondary' }}>
          Reset
        </Button>
        {message && (
          <Typography variant="body2" color="success.main">
            {message}
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default SymptomBookingBot;
