/**
 * ChatbotWidget.jsx — Floating AI chat assistant
 *
 * Role-aware: renders a patient-facing booking assistant for patients,
 * and a clinical/doctor assistant for doctors (no booking, no patient-persona content).
 */
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box, IconButton, Paper, Typography, TextField, Tooltip,
  CircularProgress, Chip, Avatar, Divider, Fab,
} from '@mui/material';
import {
  SmartToy, Close, Send, FiberManualRecord,
} from '@mui/icons-material';

// ─── Patient-side helpers ────────────────────────────────────────────────────
const ONLINE_KEYWORDS = ['online', 'available', 'video', 'who is', 'which doctor', 'available doctor', 'free doctor', 'see a doctor', 'book video'];
const APPT_KEYWORDS   = ['my appointment', 'upcoming appointment', 'booked appointment', 'scheduled appointment', 'my booking', 'my schedule', 'when is my', 'do i have', 'show my appointment', 'view appointment', 'check appointment', 'my upcoming', 'already booked', 'i have booked', 'have already book', 'i booked', 'see when', 'my next appointment', 'remind me', 'when it schedul', 'know my upcoming', 'see my booking', 'my next visit'];

function hasOnlineIntent(text) {
  const lower = text.toLowerCase();
  return ONLINE_KEYWORDS.some((kw) => lower.includes(kw));
}

function hasAppointmentIntent(text) {
  // Only trigger for explicit "show me my appointments" queries.
  // Booking requests like "book an appointment" must NOT match here — they go to the LLM.
  const lower = text.toLowerCase();
  return APPT_KEYWORDS.some((kw) => lower.includes(kw));
}

async function fetchOnlineDoctors() {
  try {
    const res = await fetch('/api/providers/online');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : (data.providers || []);
  } catch {
    return [];
  }
}

async function fetchMyAppointments(token, patientId) {
  try {
    const res = await fetch(`/api/appointments?patientId=${patientId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : (data.appointments || []);
  } catch {
    return null;
  }
}

function formatAppointmentReply(appts) {
  if (!appts || appts === null) {
    return 'I couldn\'t fetch your appointments right now. Please visit the Appointments page directly to view them.';
  }
  const UPCOMING = ['scheduled', 'confirmed', 'pending', 'waiting', 'rescheduled', 'video-consultation'];
  const upcoming = appts
    .filter((a) => UPCOMING.includes((a.status || '').toLowerCase()))
    .sort((a, b) => new Date(a.appointment_date || a.scheduled_at) - new Date(b.appointment_date || b.scheduled_at))
    .slice(0, 5);
  if (!upcoming.length) {
    const total = appts.length;
    const statuses = [...new Set(appts.map((a) => a.status))].join(', ');
    if (total > 0) {
      return `I found ${total} appointment(s) in your history (statuses: ${statuses}) but none are currently scheduled. Would you like to book a new appointment?`;
    }
    return 'You have no appointments on record. Would you like to book one?';
  }
  const list = upcoming.map((a) => {
    const dt = new Date(a.appointment_date || a.scheduled_at);
    const date = dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const doctor = a.provider_name || a.doctor_name || '';
    const dept   = a.department_name || a.department || '';
    const type   = a.appointment_type || a.type || '';
    return `• ${date} at ${time}${doctor ? ` — ${doctor}` : ''}${dept ? ` (${dept})` : ''}${type ? ` | ${type}` : ''}`;
  }).join('\n');
  return `Here are your upcoming appointments:\n\n${list}\n\nWould you like to book a new appointment or need anything else?`;
}

function formatOnlineReply(docs) {
  if (!docs.length) {
    return 'There are no doctors online for video consultation right now. You can still book an in-person appointment — would you like help with that?';
  }
  const list = docs.map((d) => {
    const name = d.name || `Dr. ${d.first_name || ''} ${d.last_name || ''}`.trim();
    const spec = d.specialization ? ` (${d.specialization})` : '';
    return `• ${name}${spec}`;
  }).join('\n');
  return `Here are the doctors currently online for video consultation:\n\n${list}\n\nWould you like to book a video appointment with any of them?`;
}

function getPatientId() {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.userId) return payload.userId;
    } catch {}
  }
  try {
    const u = JSON.parse(localStorage.getItem('user') || '{}');
    return u.id || null;
  } catch {
    return null;
  }
}

// ─── Doctor schedule helpers ────────────────────────────────────────────────
const DOCTOR_SCHEDULE_KEYWORDS = [
  'my schedule', 'my appointment', 'my patient', 'patient list', "today's schedule",
  "today's patient", 'patients today', 'my roster', 'how many patient', 'who do i have',
  'any appointment', 'any patient', 'schedule today', 'appointment today', 'appointments today',
  'what appointment', 'do i have any', 'show my', 'tell me my', 'can tell me',
  'upcoming', 'next few days', 'next 2 days', 'next two days', 'next 3 days', 'next three days',
  'this week', 'rest of the week', 'coming days', 'what about tomorrow', 'tomorrow',
];

function hasDoctorScheduleIntent(text, recentMessages) {
  const lower = text.toLowerCase();

  // Explicit hard checks (typo-tolerant)
  if (/appo[a-z]*t/.test(lower)) return true;
  if (lower.includes('schedul') || lower.includes('shedul')) return true;
  if (lower.includes('tomorr') || lower.includes('tomoro')) return true; // catches 'tomorrow' + common typos
  if (lower.includes('patient')) return true; // any patient-name or patient-list query
  if (DOCTOR_SCHEDULE_KEYWORDS.some((kw) => lower.includes(kw))) return true;

  // Context-awareness: short follow-up questions in an ongoing schedule conversation
  // ("what about tomorrow?", "and next week?", "how about tuesday?")
  if (recentMessages && recentMessages.length >= 2) {
    const lastAssistant = [...recentMessages].reverse().find((m) => m.role === 'assistant');
    const isScheduleContext = lastAssistant && (
      lastAssistant.text.includes('schedule for') ||
      lastAssistant.text.includes('appointment') ||
      lastAssistant.text.includes('calendar is clear') ||
      lastAssistant.text.includes('appointments:\n')
    );
    if (isScheduleContext) {
      // Any date/time reference in a follow-up counts
      if (/\b(today|tomorrow|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next|upcoming|coming|after)\b/.test(lower)) return true;
      // "what about X" follow-up pattern
      if (/^(what about|how about|and|show|tell me|any|for)/.test(lower)) return true;
    }
  }

  return false;
}

/**
 * Parse the date range the doctor is asking about.
 * Returns { dateFrom, dateTo, label } — all dates as YYYY-MM-DD strings.
 */
function parseDoctorScheduleRange(text) {
  const lower = text.toLowerCase();
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  const fmt = (d) => d.toISOString().split('T')[0];
  const labelFmt = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // Tomorrow only
  if (lower.includes('tomorr') && !lower.includes('day after') && !lower.includes('next 2') && !lower.includes('next two') && !/\bin\s+[23]\s+days?/.test(lower)) {
    const tom = new Date(todayDate);
    tom.setDate(tom.getDate() + 1);
    return { dateFrom: fmt(tom), dateTo: fmt(tom), label: `tomorrow (${labelFmt(tom)})`, multiDay: false };
  }

  // Day after tomorrow
  if (lower.includes('day after tomorrow') || lower.includes('day after tom')) {
    const dat = new Date(todayDate);
    dat.setDate(dat.getDate() + 2);
    return { dateFrom: fmt(dat), dateTo: fmt(dat), label: `the day after tomorrow (${labelFmt(dat)})`, multiDay: false };
  }

  // "in 2 days" / "in two days" → specifically the day 2 days from now (day after tomorrow)
  if (/\bin\s+2\s+days?|\bin\s+two\s+days?/.test(lower) && !lower.includes('next') && !lower.includes('upcoming')) {
    const dat = new Date(todayDate);
    dat.setDate(dat.getDate() + 2);
    return { dateFrom: fmt(dat), dateTo: fmt(dat), label: `2 days from now (${labelFmt(dat)})`, multiDay: false };
  }

  // "in 3 days" / "in three days"
  if (/\bin\s+3\s+days?|\bin\s+three\s+days?/.test(lower) && !lower.includes('next')) {
    const dat = new Date(todayDate);
    dat.setDate(dat.getDate() + 3);
    return { dateFrom: fmt(dat), dateTo: fmt(dat), label: `3 days from now (${labelFmt(dat)})`, multiDay: false };
  }

  // "in the next 2 days" / "next 2 days" → today through day-after-tomorrow (3-day window)
  if (/next\s+2\s+days?|next\s+two\s+days?|in\s+the\s+next\s+2|in\s+the\s+next\s+two/.test(lower) || lower.includes('next few') || lower.includes('coming days')) {
    const end = new Date(todayDate);
    end.setDate(end.getDate() + 2); // today + tomorrow + day after tomorrow
    return { dateFrom: fmt(todayDate), dateTo: fmt(end), label: 'the next 3 days', multiDay: true };
  }

  // "upcoming" alone (without a specific day count) → 7-day window
  if (lower.includes('upcoming')) {
    const end = new Date(todayDate);
    end.setDate(end.getDate() + 6);
    return { dateFrom: fmt(todayDate), dateTo: fmt(end), label: 'the next 7 days', multiDay: true };
  }

  // "next 3 days" / "next three days"
  if (/next\s+3\s+days?|next\s+three\s+days?/.test(lower)) {
    const end = new Date(todayDate);
    end.setDate(end.getDate() + 2);
    return { dateFrom: fmt(todayDate), dateTo: fmt(end), label: 'the next 3 days', multiDay: true };
  }

  // "this week" / "rest of the week"
  if (lower.includes('this week') || lower.includes('rest of the week') || lower.includes('rest of week')) {
    const end = new Date(todayDate);
    const daysUntilSunday = 7 - end.getDay();
    end.setDate(end.getDate() + (daysUntilSunday === 7 ? 0 : daysUntilSunday));
    return { dateFrom: fmt(todayDate), dateTo: fmt(end), label: 'this week', multiDay: true };
  }

  // Default: today
  return { dateFrom: fmt(todayDate), dateTo: fmt(todayDate), label: `today (${labelFmt(todayDate)})`, multiDay: false };
}

async function fetchProviderIdByEmail(email, token) {
  try {
    const res = await fetch('/api/providers', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const providers = Array.isArray(data) ? data : (data.providers || []);
    const matched = providers.find(
      (p) => p.type === 'doctor' && p.email && email && p.email.toLowerCase() === email.toLowerCase()
    );
    return matched?.id || null;
  } catch {
    return null;
  }
}

async function fetchDoctorAppointments(token, providerId, dateFrom, dateTo) {
  try {
    const res = await fetch(`/api/appointments?providerId=${providerId}&dateFrom=${dateFrom}T00:00:00&dateTo=${dateTo}T23:59:59`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : (data.appointments || []);
  } catch {
    return null;
  }
}

function formatDoctorScheduleReply(appts, label, multiDay) {
  if (!appts) {
    return `I couldn't retrieve your schedule right now. Please check the Dashboard directly.`;
  }
  const active = appts.filter(
    (a) => !['cancelled', 'served', 'completed', 'no-show'].includes((a.status || '').toLowerCase())
  );

  if (!active.length) {
    const total = appts.length;
    if (total > 0) return `You have no active appointments for ${label}. ${total} appointment(s) are already completed or cancelled.`;
    return `You have no appointments scheduled for ${label}. Your calendar is clear!`;
  }

  const sorted = [...active].sort(
    (a, b) => new Date(a.appointment_date || a.scheduled_at) - new Date(b.appointment_date || b.scheduled_at)
  );

  if (multiDay) {
    // Group by date
    const byDay = {};
    sorted.forEach((a) => {
      const d = new Date(a.appointment_date || a.scheduled_at);
      const dayKey = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
      if (!byDay[dayKey]) byDay[dayKey] = [];
      byDay[dayKey].push(a);
    });
    const sections = Object.entries(byDay).map(([day, dayAppts]) => {
      const rows = dayAppts.map((a) => {
        const dt = new Date(a.appointment_date || a.scheduled_at);
        const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const patient = a.patient_name || `Patient #${a.patient_id}`;
        const type = a.appointment_type || a.type || '';
        const status = a.status || '';
        return `  • ${time} — ${patient}${type ? ` | ${type}` : ''}${status ? ` [${status}]` : ''}`;
      }).join('\n');
      return `${day}:\n${rows}`;
    }).join('\n\n');
    return `Your schedule for ${label} — ${active.length} appointment(s):\n\n${sections}`;
  }

  // Single day — flat list
  const list = sorted.map((a) => {
    const dt = new Date(a.appointment_date || a.scheduled_at);
    const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const patient = a.patient_name || `Patient #${a.patient_id}`;
    const type = a.appointment_type || a.type || '';
    const status = a.status || '';
    return `• ${time} — ${patient}${type ? ` | ${type}` : ''}${status ? ` [${status}]` : ''}`;
  }).join('\n');
  return `Your schedule for ${label} — ${active.length} appointment(s):\n\n${list}`;
}

// ─── Reschedule helpers ───────────────────────────────────────────────────

function hasRescheduleIntent(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes('reschedul') || lower.includes('reshedul') ||
    lower.includes('change appointment') || lower.includes('move appointment') ||
    lower.includes('change the time') || lower.includes('change time') ||
    lower.includes('new time') || lower.includes('different time') ||
    lower.includes('postpone') || lower.includes('change date') ||
    lower.includes('rebook') || lower.includes('re-book')
  );
}

/**
 * Extract a patient name from queries like:
 *   "appointment for deepa", "do i have deepa", "any appt with patient name deepa",
 *   "patient named john", "for the patient john doe"
 * Returns the extracted name string (trimmed, title-cased), or null.
 */
function extractPatientNameQuery(text) {
  const lower = text.toLowerCase();
  // Must look like a schedule/appointment query
  if (!/appo|schedul|shedul|patient|pateint|patiant|have/.test(lower)) return null;
  // Common patterns: "for patient deepa", "for the patient deepa", "patient name deepa",
  //                  "patient named deepa", "for deepa", "with deepa", "name deepa"
  const patterns = [
    /patient\s+(?:name[d]?\s+|named\s+|called\s+)?([a-z][a-z\s]{1,30}?)(?:\s*[?.!]|$)/,
    /pate?i?n?t\s+(?:name[d]?\s+|named\s+|called\s+)?([a-z][a-z\s]{1,30}?)(?:\s*[?.!]|$)/,
    /(?:for|with)\s+(?:the\s+)?patient\s+([a-z][a-z\s]{1,30}?)(?:\s*[?.!]|$)/,
    /(?:appointment|appt|appo\w*)\s+(?:for|with)\s+([a-z][a-z\s]{1,30}?)(?:\s*[?.!]|$)/,
    /(?:for|with)\s+([a-z][a-z\s]{1,20}?)(?:\s+today|\s+tomorrow|\s+this\s+week|\s+upcoming|\s*[?.!]|$)/,
    /name\s+([a-z][a-z\s]{1,25}?)(?:\s*[?.!]|$)/,
    /(?:have|has)\s+([a-z]{3,20})(?:\s+today|\s+this\s+week|\s+upcoming|\s*[?.!]|$)/,
  ];
  const stopWords = new Set([
    'any', 'the', 'a', 'an', 'my', 'i', 'you', 'today', 'tomorrow', 'this', 'week', 'month', 'year',
    'appointment', 'appointments', 'appo', 'have', 'has', 'had', 'scheduled', 'upcoming', 'coming',
    // patient word + common misspellings
    'patient', 'pateint', 'patiant', 'paitent', 'patint', 'paiteint',
    // appointment misspellings (often end up in extracted name)
    'appoitment', 'appoitments', 'apopintment', 'appoinment', 'appoinment', 'appointmnt', 'appt',
    // name/label words
    'name', 'named', 'called', 'with', 'for', 'of',
    // tense/filler/articles
    'ever', 'evar', 'also', 'past', 'previous', 'do', 'did', 'is', 'in', 'at', 'mr', 'ms', 'dr',
    'yes', 'no', 'ok', 'okay', 'was', 'were', 'he', 'she', 'they', 'their', 'his', 'her',
  ]);
  for (const re of patterns) {
    const m = lower.match(re);
    if (m) {
      const raw = m[1].trim();
      const words = raw.split(/\s+/).filter((w) => w.length > 1 && !stopWords.has(w));
      if (words.length > 0 && words.length <= 4) {
        return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      }
    }
  }
  return null;
}

/** Detect if the user is asking about past/historical appointments */
function hasPastIntent(text) {
  return /\bpast\b|\bprevious\b|\bhistory\b|\bbefore\b|\bearlier\b|\bprev\b|\bold\b|\bolder\b|\bback\b/.test(text.toLowerCase());
}

/** Extract a patient name previously mentioned in assistant messages (e.g. from a prior search result) */
function extractLastMentionedPatient(messages) {
  const recentBot = [...messages].reverse().filter((m) => m.role === 'assistant').slice(0, 4);
  for (const msg of recentBot) {
    if (!msg.text) continue;
    // Match: for "Deepa", patient "Deepa", "Deepa" in the next
    const m = msg.text.match(/for\s+"([^"]{2,40})"|(?:patient|for)\s+"([^"]{2,40})"|"([^"]{2,40})"\s+in\s+the/i);
    if (m) return (m[1] || m[2] || m[3]).trim();
  }
  return null;
}

function parseUserDate(text) {
  const lower = text.toLowerCase().trim();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fmt = (d) => d.toISOString().split('T')[0];

  if (lower.includes('today')) return fmt(today);
  if (/\btomorr?o?\w*/.test(lower) && !lower.includes('day after')) {
    const d = new Date(today); d.setDate(d.getDate() + 1); return fmt(d);
  }
  if (lower.includes('day after tomorrow') || lower.includes('day after tom')) {
    const d = new Date(today); d.setDate(d.getDate() + 2); return fmt(d);
  }
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < days.length; i++) {
    if (lower.includes(days[i])) {
      const d = new Date(today);
      const diff = (i - today.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + diff);
      return fmt(d);
    }
  }
  const isoMatch = lower.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  for (let m = 0; m < monthNames.length; m++) {
    const re = new RegExp(`(?:${monthNames[m]}[a-z]*)\\s+(\\d{1,2})|(?:^|\\s)(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:${monthNames[m]}[a-z]*)`);
    const match = lower.match(re);
    if (match) {
      const day = parseInt(match[1] || match[2]);
      const d = new Date(today.getFullYear(), m, day);
      if (d < today) d.setFullYear(d.getFullYear() + 1);
      return fmt(d);
    }
  }
  const mdMatch = lower.match(/(\d{1,2})[/](\d{1,2})(?:[/](\d{2,4}))?/);
  if (mdMatch) {
    const mo = String(parseInt(mdMatch[1])).padStart(2, '0');
    const dy = String(parseInt(mdMatch[2])).padStart(2, '0');
    const yr = mdMatch[3] ? (mdMatch[3].length === 2 ? '20' + mdMatch[3] : mdMatch[3]) : today.getFullYear();
    return `${yr}-${mo}-${dy}`;
  }
  return null;
}

function formatSlotTime(time) {
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return `${hr}:${String(m).padStart(2, '0')} ${ampm}`;
}

async function fetchAvailableSlots(token, providerId, date) {
  try {
    const res = await fetch(`/api/appointments/available-slots?providerId=${providerId}&date=${date}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.slots || [];
  } catch {
    return null;
  }
}

// ─── Agentic doctor helpers ─────────────────────────────────────────────────

/**
 * Returns true if the message likely relates to scheduling/patients so we
 * pre-fetch real appointment data before invoking the LLM.
 * Very permissive — catches typos, date references and context follow-ups.
 */
function shouldPrefetchSchedule(text, messages) {
  const t = text.toLowerCase().trim();
  // Short affirmations should never trigger schedule
  if (/^(yes|no|ok|okay|sure|thanks|yep|nope|yeah|nah|alright|fine|great|got it|good|understood|hmm|oh)$/.test(t)) return false;
  // Don't route notification/intimation questions to the schedule path
  if (/intimat|notif|sms|email|sent to|patient.*receiv|receiv.*patient|alert.*patient|patient.*alert/.test(t)) return false;
  // Action/settings requests → let LLM handle
  if (/\b(enable|disable|toggle|switch|turn on|turn off|allow|block|plan to|set up|configure|setup|create|add|make|start|activate|deactivate)\b/.test(t) && !/\b(appo|schedul|shedul)\b/.test(t)) return false;
  if (/appo|schedul|shedul|patient|pateint|patiant|roster|slot|booking/.test(t)) return true;
  if (/past|previous|history|before|earlier|back/.test(t)) return true; // past-appointment follow-ups
  if (/reschedul|reshedul|reshdule|reshced|re.schedul|rebook|postpone|cancel|move.*appt|shift.*appt/.test(t)) return true;
  if (/today|tomorr|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday/.test(t)) return true;
  if (/january|february|march|april|may|june|july|august|september|october|november|december/.test(t)) return true;
  if (/\b\d{1,2}(?:st|nd|rd|th)?\b|\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}/.test(t)) return true;
  if (/same time|next week|this week|change time|who do i have|what.?s on/.test(t)) return true;
  // Context: last bot message was about appointments
  const lastBot = [...messages].reverse().find((m) => m.role === 'assistant');
  if (lastBot?.text && /appointment|schedule|calendar|\[scheduled\]|Your schedule/.test(lastBot.text)) return true;
  return false;
}

/** Format appointments into a concise string for LLM context injection */
function formatAgentContext(appts) {
  if (!appts || !appts.length) return 'No upcoming appointments in the next 7 days.';
  const ACTIVE = ['scheduled', 'confirmed', 'pending', 'waiting', 'rescheduled', 'video-consultation'];
  const active = appts.filter((a) => ACTIVE.includes((a.status || '').toLowerCase()));
  if (!active.length) return 'No active upcoming appointments in the next 7 days.';
  return active.map((a) => {
    const dt = new Date(a.appointment_date);
    const dateStr = dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    const pat = a.patient_name || a.patient_display_name || `Patient #${a.patient_id}`;
    return `  [ID:${a.id}] ${dateStr} at ${timeStr} — ${pat} | ${a.type || 'consultation'} | ${a.status || 'scheduled'}`;
  }).join('\n');
}

/** Build agent system prompt, injecting real appointment data when available */
function buildAgentSystemPrompt(agentContext) {
  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const scheduleSection = agentContext
    ? `\nREAL APPOINTMENT DATA (today is ${todayLabel} — do NOT invent appointments):\n${agentContext}\n\nWhen showing the schedule, list appointments clearly from the data above.\n\nACTIONS — to execute an action, end your response with EXACTLY one of these lines (alone on its own line):\nRESCHEDULE [id] to [YYYY-MM-DD] [HH:MM]\nCANCEL [id]\n\nExample: RESCHEDULE 42 to 2026-04-07 06:00\n\nResolve "same time" from the appointment's current time. Resolve relative dates ("7th", "next Monday") relative to today.\nIf multiple appointments exist or the target is ambiguous, ask for clarification instead of guessing.\n`
    : '';
  return `You are a clinical AI agent for licensed doctors on GeoMedico.${scheduleSection}\nClinical capabilities: differential diagnoses, drug interactions, treatment protocols, ICD-10/CPT codes, documentation.\nRules: be concise and professional. Only reference appointments listed above — never fabricate data.`;
}

/** Extract RESCHEDULE/CANCEL action tags from LLM response */
function parseAgentActions(text) {
  const actions = [];
  const reschedMatch = text.match(/RESCHEDULE\s+(\d+)\s+to\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/i);
  if (reschedMatch) {
    actions.push({ type: 'RESCHEDULE', id: parseInt(reschedMatch[1]), date: reschedMatch[2], time: reschedMatch[3] });
  }
  const cancelMatch = text.match(/^CANCEL\s+(\d+)\s*$/im);
  if (cancelMatch && !reschedMatch) {
    actions.push({ type: 'CANCEL', id: parseInt(cancelMatch[1]) });
  }
  const cleanText = text
    .replace(/RESCHEDULE\s+\d+\s+to\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/gi, '')
    .replace(/^CANCEL\s+\d+\s*$/gim, '')
    .trim();
  return { cleanText, actions };
}

/** Execute RESCHEDULE/CANCEL actions emitted by the LLM */
async function executeAgentActions(actions, token) {
  let result = '';
  for (const action of actions) {
    if (action.type === 'RESCHEDULE') {
      try {
        const isoTime = `${action.date}T${action.time}:00`;
        const res = await fetch(`/api/appointments/${action.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ appointmentDate: isoTime, status: 'rescheduled' }),
        });
        if (res.ok) {
          const dt = new Date(isoTime);
          const lbl = dt.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          result += `\n\n✓ Appointment successfully rescheduled to ${lbl}.`;
        } else {
          result += '\n\n⚠️ Could not reschedule via API — please use the Appointments page.';
        }
      } catch {
        result += '\n\n⚠️ Could not reschedule via API — please use the Appointments page.';
      }
    }
    if (action.type === 'CANCEL') {
      try {
        const res = await fetch(`/api/appointments/${action.id}/cancel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ reason: 'Cancelled by doctor via AI assistant' }),
        });
        result += res.ok
          ? '\n\n✓ Appointment cancelled successfully.'
          : '\n\n⚠️ Could not cancel via API — please use the Appointments page.';
      } catch {
        result += '\n\n⚠️ Could not cancel via API — please use the Appointments page.';
      }
    }
  }
  return result;
}

// ─── Doctor system prompt (used by sendToLLM for non-schedule queries) ────
const DOCTOR_SYSTEM_PROMPT = `You are a clinical assistant AI built exclusively for licensed medical doctors and healthcare professionals using the GeoMedico platform.

Your role is to assist doctors with:
- Clinical decision support: differential diagnoses, treatment protocols, drug interactions, dosing guidelines
- Medical knowledge: evidence-based guidelines, ICD-10 codes, CPT codes, lab reference ranges
- Documentation: helping draft clinical notes, discharge summaries, referral letters
- Workflow: scheduling tips, patient management, teleconsultation best practices
- Drug information: pharmacology, contraindications, ADRs, drug-drug interactions

STRICT RULES:
- Do NOT help patients book appointments, find doctors, or provide patient-facing guidance
- Do NOT answer questions about "my appointments", "book a visit", or act as a patient assistant
- If asked a patient-centric question, politely clarify you are a doctor-only assistant
- Always recommend verifying clinical decisions with current guidelines and specialist consultation
- Remind the doctor to use clinical judgment; you are a support tool, not a replacement

Keep responses concise, professional, and medically accurate. Use bullet points for clinical lists.`;

// ─── Doctor quick prompts ─────────────────────────────────────────────────
const DOCTOR_QUICK_PROMPTS = [
  { text: 'Show my appointments today', label: "Today's Schedule" },
  { text: 'Common drug interactions to watch for in elderly patients', label: 'Drug Interactions' },
  { text: 'Differential diagnosis checklist for chest pain', label: 'Chest Pain DDx' },
  { text: 'How to write a clear referral letter', label: 'Referral Letter' },
];

// ─── Main component ───────────────────────────────────────────────────────
export default function ChatbotWidget({ user }) {
  const { t } = useTranslation();
  const isDoctor = user?.role === 'doctor' || user?.role === 'provider';

  const doctorGreeting = `Hello, Dr. ${user?.firstName || 'Doctor'}! I'm your clinical AI assistant.\n\nI can help with differential diagnoses, drug interactions, treatment protocols, and documentation. You can also ask me to show your appointments for today.\n\nHow can I assist you today?`;
  const patientGreeting = 'Hi! I\'m your healthcare assistant. I can help you find available doctors, book appointments, or answer health questions. What can I help you with?';

  const [open,     setOpen]     = useState(false);
  const [input,    setInput]    = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: isDoctor ? doctorGreeting : patientGreeting },
  ]);
  const [loading,  setLoading]  = useState(false);
  const endRef = useRef(null);
  const rescheduleRef = useRef(null);
  // Cached doctor list — fetched once on mount for patients, reused on every LLM call
  const doctorContextRef = useRef('');
  useEffect(() => {
    if (isDoctor) return;
    fetch('/api/providers/public-doctors')
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        const docs = Array.isArray(data) ? data : (data.providers || []);
        if (!docs.length) return;
        const list = docs.slice(0, 40).map((d) => {
          const name = d.name || `Dr. ${d.first_name || ''} ${d.last_name || ''}`.trim();
          const spec = d.specialization ? ` — ${d.specialization}` : '';
          return `• ${name}${spec}`;
        }).join('\n');
        doctorContextRef.current = `AVAILABLE DOCTORS ON GEOMEDICO (only suggest from this list — never invent doctor names):\n${list}`;
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDoctor]);

  // Reset greeting if the role changes (e.g. after login)
  const prevRoleRef = useRef(isDoctor);
  useEffect(() => {
    if (prevRoleRef.current !== isDoctor) {
      prevRoleRef.current = isDoctor;
      setMessages([{ role: 'assistant', text: isDoctor ? doctorGreeting : patientGreeting }]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDoctor]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendToLLM = async (userMsg, history, token) => {
    const systemMsg = isDoctor
      ? { role: 'system', content: DOCTOR_SYSTEM_PROMPT }
      : null;

    // Use cached doctor list (fetched once on mount) — no per-message network call
    const patientContext = !isDoctor ? doctorContextRef.current : '';

    // Limit history to last 6 turns to prevent old appointment data bleeding into LLM context
    const apiHistory = [
      ...(systemMsg ? [systemMsg] : []),
      ...history.slice(-6).map((m) => ({ role: m.role, content: m.text })),
      { role: 'user', content: userMsg.text },
    ];

    const res = await fetch('/api/llm/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages: apiHistory, ...(patientContext ? { context: patientContext } : {}) }),
    });
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const data = await res.json();
    return data.reply || data.message || data.content || 'I\'m having trouble responding right now.';
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const userMsg = { role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';

    try {
      // ── Doctor agentic path ──
      if (isDoctor) {
        // Multi-turn guided flow (fallback when LLM signals clarification is needed)
        if (rescheduleRef.current) {
          const state = rescheduleRef.current;

          if (state.step === 'select_appt') {
            if (text.toLowerCase().trim() === 'cancel') {
              rescheduleRef.current = null;
              setMessages((prev) => [...prev, { role: 'assistant', text: 'Rescheduling cancelled.' }]);
              return;
            }
            const num = parseInt(text.trim(), 10);
            if (isNaN(num) || num < 1 || num > state.appts.length) {
              setMessages((prev) => [...prev, { role: 'assistant', text: `Type a number 1–${state.appts.length} to select, or "cancel".` }]);
              return;
            }
            const selected = state.appts[num - 1];
            const dt = new Date(selected.appointment_date);
            const pat = selected.patient_name || selected.patient_display_name || `Patient #${selected.patient_id}`;

            // If caller already knew the target date, skip straight to slot selection
            if (state.targetDate) {
              const slots = await fetchAvailableSlots(token, state.providerId, state.targetDate);
              const available = (slots || []).filter((s) => s.available);
              if (!available.length) {
                const lbl = new Date(state.targetDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
                setMessages((prev) => [...prev, { role: 'assistant', text: `No open slots on ${lbl}. Try another date.` }]);
                rescheduleRef.current = { step: 'select_date', appt: selected, providerId: state.providerId };
                return;
              }
              const dateLbl = new Date(state.targetDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
              const slotList = available.slice(0, 10).map((s, i) => `${i + 1}. ${formatSlotTime(s.time)}`).join('\n');
              rescheduleRef.current = { step: 'select_slot', appt: selected, date: state.targetDate, slots: available, providerId: state.providerId };
              setMessages((prev) => [...prev, { role: 'assistant', text: `Available slots on ${dateLbl}:\n\n${slotList}\n\nType a slot number, or "cancel".` }]);
              return;
            }

            rescheduleRef.current = { step: 'select_date', appt: selected, providerId: state.providerId };
            setMessages((prev) => [...prev, { role: 'assistant', text: `Selected: ${pat} (${selected.type || 'consultation'}) at ${dt.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.\n\nWhat date would you like? (e.g. "April 8", "next Monday")` }]);
            return;
          }

          if (state.step === 'select_date') {
            if (text.toLowerCase().trim() === 'cancel') {
              rescheduleRef.current = null;
              setMessages((prev) => [...prev, { role: 'assistant', text: 'Rescheduling cancelled.' }]);
              return;
            }
            const datePart = parseUserDate(text);
            if (!datePart) {
              setMessages((prev) => [...prev, { role: 'assistant', text: 'Couldn\'t recognise that date. Try "April 8" or "next Monday".' }]);
              return;
            }
            const slots = await fetchAvailableSlots(token, state.providerId, datePart);
            const available = (slots || []).filter((s) => s.available);
            if (!available.length) {
              const lbl = new Date(datePart + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
              setMessages((prev) => [...prev, { role: 'assistant', text: `No open slots on ${lbl}. Try another date.` }]);
              return;
            }
            const dateLbl = new Date(datePart + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            const slotList = available.slice(0, 10).map((s, i) => `${i + 1}. ${formatSlotTime(s.time)}`).join('\n');
            rescheduleRef.current = { step: 'select_slot', appt: state.appt, date: datePart, slots: available, providerId: state.providerId };
            setMessages((prev) => [...prev, { role: 'assistant', text: `Available slots on ${dateLbl}:\n\n${slotList}\n\nType a slot number, or "cancel".` }]);
            return;
          }

          if (state.step === 'select_slot') {
            if (text.toLowerCase().trim() === 'cancel') {
              rescheduleRef.current = null;
              setMessages((prev) => [...prev, { role: 'assistant', text: 'Rescheduling cancelled.' }]);
              return;
            }
            const maxSlots = Math.min(state.slots.length, 10);
            const num = parseInt(text.trim(), 10);
            if (isNaN(num) || num < 1 || num > maxSlots) {
              setMessages((prev) => [...prev, { role: 'assistant', text: `Type a slot number 1–${maxSlots}, or "cancel".` }]);
              return;
            }
            const chosen = state.slots[num - 1];
            const patchRes = await fetch(`/api/appointments/${state.appt.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ appointmentDate: chosen.isoTime, status: 'rescheduled' }),
            });
            const newDt = new Date(chosen.isoTime);
            const pat = state.appt.patient_name || state.appt.patient_display_name || `Patient #${state.appt.patient_id}`;
            rescheduleRef.current = null;
            setMessages((prev) => [...prev, { role: 'assistant', text: patchRes.ok
              ? `✓ ${pat}'s appointment rescheduled to ${newDt.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}. A notification has been sent to the patient. Anything else?`
              : 'Failed to reschedule. Please use the Appointments page.' }]);
            return;
          }
        }

        // ── Smart reschedule: parse date/time from the message itself ──
        if (hasRescheduleIntent(text)) {
          const provId = await fetchProviderIdByEmail(user?.email, token);
          if (!provId) {
            setMessages((prev) => [...prev, { role: 'assistant', text: "I couldn't find your provider profile. Please use the Appointments page to reschedule." }]);
            return;
          }
          const todayD = new Date(); todayD.setHours(0, 0, 0, 0);
          const endD = new Date(todayD); endD.setDate(endD.getDate() + 14);
          const fmtD = (d) => d.toISOString().split('T')[0];
          const allAppts = await fetchDoctorAppointments(token, provId, fmtD(todayD), fmtD(endD));
          const ACTIVE_S = ['scheduled', 'confirmed', 'pending', 'waiting', 'rescheduled', 'video-consultation'];
          const active = (allAppts || []).filter((a) => ACTIVE_S.includes((a.status || '').toLowerCase()));

          if (!active.length) {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'You have no upcoming appointments to reschedule in the next 2 weeks.' }]);
            return;
          }

          // Try to parse a target date from the message itself
          const targetDate = parseUserDate(text);
          const wantsSameTime = /same time|same slot/.test(text.toLowerCase());

          if (targetDate && active.length === 1) {
            // Only one appointment + date specified → try single-shot reschedule
            const appt = active[0];
            const currentDt = new Date(appt.appointment_date);
            const currentHH = String(currentDt.getHours()).padStart(2, '0');
            const currentMM = String(currentDt.getMinutes()).padStart(2, '0');

            const slots = await fetchAvailableSlots(token, provId, targetDate);
            const available = (slots || []).filter((s) => s.available);

            if (!available.length) {
              const lbl = new Date(targetDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
              setMessages((prev) => [...prev, { role: 'assistant', text: `No open slots on ${lbl}. Please pick another date.` }]);
              return;
            }

            // If "same time" or if exact time slot is available, book it directly
            const sameSlot = available.find((s) => s.time === `${currentHH}:${currentMM}`);
            if (wantsSameTime || sameSlot) {
              const chosenSlot = sameSlot || available[0];
              const patchRes = await fetch(`/api/appointments/${appt.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ appointmentDate: chosenSlot.isoTime, status: 'rescheduled' }),
              });
              const newDt = new Date(chosenSlot.isoTime);
              const pat = appt.patient_name || appt.patient_display_name || `Patient #${appt.patient_id}`;
              setMessages((prev) => [...prev, { role: 'assistant', text: patchRes.ok
                ? `✓ Done! ${pat}'s appointment has been rescheduled to ${newDt.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}. A notification has been sent to the patient.\n\nIs there anything else I can help you with?`
                : 'Failed to reschedule. Please use the Appointments page.' }]);
              return;
            }

            // Slot not available at same time — show available slots for that date
            const dateLbl = new Date(targetDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            const slotList = available.slice(0, 10).map((s, i) => `${i + 1}. ${formatSlotTime(s.time)}`).join('\n');
            rescheduleRef.current = { step: 'select_slot', appt, date: targetDate, slots: available, providerId: provId };
            setMessages((prev) => [...prev, { role: 'assistant', text: `Available slots on ${dateLbl}:\n\n${slotList}\n\nType a slot number to confirm, or "cancel".` }]);
            return;
          }

          if (targetDate && active.length > 1) {
            // Multiple appointments — ask which one to reschedule
            const listStr = active.map((a, i) => {
              const dt = new Date(a.appointment_date);
              const lbl = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
              const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              const pat = a.patient_name || a.patient_display_name || `Patient #${a.patient_id}`;
              return `${i + 1}. ${lbl} ${time} — ${pat}${a.type ? ' | ' + a.type : ''}`;
            }).join('\n');
            // Store target date so select_appt can use it
            rescheduleRef.current = { step: 'select_appt', appts: active, providerId: provId, targetDate };
            setMessages((prev) => [...prev, { role: 'assistant', text: `Which appointment would you like to reschedule to ${new Date(targetDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}?\n\n${listStr}\n\nType a number to select, or "cancel".` }]);
            return;
          }

          // No date in message — start full multi-turn flow
          const listStr = active.map((a, i) => {
            const dt = new Date(a.appointment_date);
            const lbl = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            const time = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const pat = a.patient_name || a.patient_display_name || `Patient #${a.patient_id}`;
            return `${i + 1}. ${lbl} ${time} — ${pat}${a.type ? ' | ' + a.type : ''}`;
          }).join('\n');
          rescheduleRef.current = { step: 'select_appt', appts: active, providerId: provId };
          setMessages((prev) => [...prev, { role: 'assistant', text: `Which appointment would you like to reschedule?\n\n${listStr}\n\nType a number to select, or "cancel".` }]);
          return;
        }

        // ── Schedule query → deterministic fetch + format (no LLM) ──
        if (shouldPrefetchSchedule(text, messages)) {
          const patientQuery = extractPatientNameQuery(text);
          const { dateFrom, dateTo, label, multiDay } = parseDoctorScheduleRange(text);
          const provId = await fetchProviderIdByEmail(user?.email, token);
          if (!provId) {
            setMessages((prev) => [...prev, { role: 'assistant', text: "I couldn't find your provider profile. Please check the Dashboard." }]);
            return;
          }

          if (patientQuery) {
            const wantsPast = hasPastIntent(text);
            const today = new Date(); today.setHours(0,0,0,0);
            const fmt = (d) => d.toISOString().split('T')[0];

            if (wantsPast) {
              // Search past 365 days when query includes past/history/previous/ever etc.
              const past = new Date(today); past.setDate(past.getDate() - 365);
              const far = new Date(today); far.setDate(far.getDate() + 90);
              // Fetch both past and upcoming in parallel
              const [pastAppts, futureAppts] = await Promise.all([
                fetchDoctorAppointments(token, provId, fmt(past), fmt(today)),
                fetchDoctorAppointments(token, provId, fmt(today), fmt(far)),
              ]);
              const all = [...(pastAppts || []), ...(futureAppts || [])];
              const q = patientQuery.toLowerCase();
              const matched = all.filter((a) => {
                const name = (a.patient_name || a.patient_display_name || '').toLowerCase();
                return name.includes(q) || q.split(' ').every((part) => name.includes(part));
              });
              if (!matched.length) {
                setMessages((prev) => [...prev, { role: 'assistant', text: `No appointments found for "${patientQuery}" in the last 12 months or upcoming 90 days.` }]);
                return;
              }
              const sorted = [...matched].sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
              const list = sorted.slice(0, 15).map((a) => {
                const dt = new Date(a.appointment_date || a.scheduled_at);
                const dateStr = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
                const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const type = a.appointment_type || a.type || 'consultation';
                return `• ${dateStr} at ${timeStr} — ${a.patient_name || patientQuery} | ${type} [${a.status || 'scheduled'}]`;
              }).join('\n');
              const note = matched.length > 15 ? `\n\n(Showing most recent 15 of ${matched.length} total)` : '';
              setMessages((prev) => [...prev, { role: 'assistant', text: `All appointments for "${patientQuery}" (past + upcoming — ${matched.length} found):\n\n${list}${note}` }]);
              return;
            }

            // Upcoming-only search (no past intent)
            const far = new Date(today); far.setDate(far.getDate() + 90);
            const allAppts = await fetchDoctorAppointments(token, provId, fmt(today), fmt(far));
            if (!allAppts) {
              setMessages((prev) => [...prev, { role: 'assistant', text: "I couldn't retrieve appointments right now. Please check the Dashboard." }]);
              return;
            }
            const q = patientQuery.toLowerCase();
            const matched = allAppts.filter((a) => {
              const name = (a.patient_name || a.patient_display_name || '').toLowerCase();
              return name.includes(q) || q.split(' ').every((part) => name.includes(part));
            });
            const active = matched.filter((a) => !['cancelled', 'served', 'completed', 'no-show'].includes((a.status || '').toLowerCase()));
            if (!active.length) {
              const hadCancelled = matched.length > 0;
              setMessages((prev) => [...prev, { role: 'assistant', text: hadCancelled
                ? `No active upcoming appointments for "${patientQuery}". There are ${matched.length} completed/cancelled in the last 90 days. Say "show past" to search history.`
                : `No upcoming appointments found for "${patientQuery}" in the next 90 days. Say "show past" to search history.` }]);
              return;
            }
            const sorted = [...active].sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));
            const list = sorted.map((a) => {
              const dt = new Date(a.appointment_date || a.scheduled_at);
              const dateStr = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
              const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              const type = a.appointment_type || a.type || 'consultation';
              return `• ${dateStr} at ${timeStr} — ${a.patient_name || patientQuery} | ${type} [${a.status || 'scheduled'}]`;
            }).join('\n');
            setMessages((prev) => [...prev, { role: 'assistant', text: `Found ${active.length} upcoming appointment(s) for "${patientQuery}":\n\n${list}` }]);
            return;
          }

          // ── Past search follow-up: "in past also?" with a previously mentioned patient ──
          if (hasPastIntent(text)) {
            const contextPatient = extractPatientNameQuery(text) || extractLastMentionedPatient(messages);
            if (contextPatient) {
              const today = new Date(); today.setHours(0,0,0,0);
              const past = new Date(today); past.setDate(past.getDate() - 365);
              const fmt = (d) => d.toISOString().split('T')[0];
              const allAppts = await fetchDoctorAppointments(token, provId, fmt(past), fmt(today));
              if (!allAppts) {
                setMessages((prev) => [...prev, { role: 'assistant', text: "I couldn't retrieve past appointments right now." }]);
                return;
              }
              const q = contextPatient.toLowerCase();
              const matched = allAppts.filter((a) => {
                const name = (a.patient_name || a.patient_display_name || '').toLowerCase();
                return name.includes(q) || q.split(' ').every((part) => name.includes(part));
              });
              if (!matched.length) {
                setMessages((prev) => [...prev, { role: 'assistant', text: `No past appointments found for "${contextPatient}" in the last 12 months.` }]);
                return;
              }
              const sorted = [...matched].sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
              const list = sorted.slice(0, 10).map((a) => {
                const dt = new Date(a.appointment_date || a.scheduled_at);
                const dateStr = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
                const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const type = a.appointment_type || a.type || 'consultation';
                return `• ${dateStr} at ${timeStr} — ${a.patient_name || contextPatient} | ${type} [${a.status || 'scheduled'}]`;
              }).join('\n');
              const note = matched.length > 10 ? `\n\n(Showing most recent 10 of ${matched.length} past appointments)` : '';
              setMessages((prev) => [...prev, { role: 'assistant', text: `Past appointments for "${contextPatient}" (last 12 months):\n\n${list}${note}` }]);
              return;
            }
          }

          const appts = await fetchDoctorAppointments(token, provId, dateFrom, dateTo);
          setMessages((prev) => [...prev, { role: 'assistant', text: formatDoctorScheduleReply(appts, label, multiDay) }]);
          return;
        }

        // ── Clinical question → LLM with doctor system prompt ──
        const reply = await sendToLLM(userMsg, messages, token);
        setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        return;
      }

      // ── Patient fast-path handlers ──
      if (hasOnlineIntent(text)) {
        const docs = await fetchOnlineDoctors();
        setMessages((prev) => [...prev, { role: 'assistant', text: formatOnlineReply(docs) }]);
        return;
      }
      if (hasAppointmentIntent(text)) {
        const patientId = getPatientId();
        if (!patientId) {
          setMessages((prev) => [...prev, { role: 'assistant', text: t('chatbot.loginRequired') }]);
          return;
        }
        const appts = await fetchMyAppointments(token, patientId);
        setMessages((prev) => [...prev, { role: 'assistant', text: formatAppointmentReply(appts) }]);
        return;
      }

      // ── Patient LLM fallthrough ──
      const reply = await sendToLLM(userMsg, messages, token);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: t('chatbot.error') }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const quickPrompts = isDoctor
    ? DOCTOR_QUICK_PROMPTS
    : user
    ? [
        { text: 'Who is online?',     label: t('chatbot.quick.online') },
        { text: 'Book video consult', label: t('chatbot.quick.book') },
        { text: 'My appointments',    label: t('chatbot.quick.appts') },
      ]
    : [];

  const headerTitle    = isDoctor ? 'Clinical Assistant AI' : t('chatbot.title');
  const headerSubtitle = isDoctor ? 'Doctor-only · Clinical support' : t('chatbot.subtitle');
  const headerBg       = isDoctor ? '#2e7d32' : undefined; // green for doctor mode
  const placeholder    = isDoctor ? 'Ask a clinical question…' : t('chatbot.placeholder');

  const handleQuickPrompt = async (prompt) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
    const userMsg = { role: 'user', text: prompt.text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      if (isDoctor && hasDoctorScheduleIntent(prompt.text, messages)) {
        const { dateFrom, dateTo, label, multiDay } = parseDoctorScheduleRange(prompt.text);
        const providerId = await fetchProviderIdByEmail(user?.email, token);
        if (!providerId) {
          setMessages((prev) => [...prev, { role: 'assistant', text: "I couldn't find your provider profile. Please check your schedule on the Dashboard." }]);
          setLoading(false);
          return;
        }
        const appts = await fetchDoctorAppointments(token, providerId, dateFrom, dateTo);
        setMessages((prev) => [...prev, { role: 'assistant', text: formatDoctorScheduleReply(appts, label, multiDay) }]);
        setLoading(false);
        return;
      }

      if (!isDoctor) {
        if (hasOnlineIntent(prompt.text)) {
          const docs = await fetchOnlineDoctors();
          setMessages((prev) => [...prev, { role: 'assistant', text: formatOnlineReply(docs) }]);
          setLoading(false);
          return;
        }
        if (hasAppointmentIntent(prompt.text)) {
          const patientId = getPatientId();
          if (!patientId) {
            setMessages((prev) => [...prev, { role: 'assistant', text: t('chatbot.loginRequired') }]);
            setLoading(false);
            return;
          }
          const appts = await fetchMyAppointments(token, patientId);
          setMessages((prev) => [...prev, { role: 'assistant', text: formatAppointmentReply(appts) }]);
          setLoading(false);
          return;
        }
      }
      const reply = await sendToLLM(userMsg, messages, token);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: t('chatbot.error') }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating action button */}
      {!open && (
        <Tooltip title={isDoctor ? 'Clinical Assistant AI' : t('chatbot.tooltip')}>
          <Fab
            onClick={() => setOpen(true)}
            sx={{
              position: 'fixed', bottom: 24, right: 24, zIndex: 1300,
              bgcolor: isDoctor ? '#2e7d32' : 'primary.main',
              color: 'white',
              '&:hover': { bgcolor: isDoctor ? '#1b5e20' : 'primary.dark' },
            }}
          >
            <SmartToy />
          </Fab>
        </Tooltip>
      )}

      {/* Chat panel */}
      {open && (
        <Paper
          elevation={12}
          sx={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 1300,
            width: { xs: 'calc(100vw - 32px)', sm: 380 },
            height: 520,
            display: 'flex', flexDirection: 'column',
            borderRadius: 3, overflow: 'hidden',
          }}
        >
          {/* Header */}
          <Box sx={{ px: 2, py: 1.5, bgcolor: headerBg || 'primary.main', color: '#fff', display: 'flex', alignItems: 'center', gap: 1 }}>
            <SmartToy fontSize="small" />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>{headerTitle}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>{headerSubtitle}</Typography>
            </Box>
            <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: '#fff' }}>
              <Close fontSize="small" />
            </IconButton>
          </Box>

          {/* Messages */}
          <Box sx={{ flex: 1, overflowY: 'auto', p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
            {messages.map((msg, i) => (
              <Box
                key={i}
                sx={{
                  display: 'flex',
                  flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  alignItems: 'flex-end',
                  gap: 1,
                }}
              >
                {msg.role === 'assistant' && (
                  <Avatar sx={{ width: 28, height: 28, bgcolor: isDoctor ? '#2e7d32' : 'primary.light', fontSize: 14 }}>
                    <SmartToy fontSize="inherit" />
                  </Avatar>
                )}
                <Paper
                  variant="outlined"
                  sx={{
                    px: 1.5, py: 1, maxWidth: '80%', borderRadius: 2,
                    bgcolor: msg.role === 'user' ? (isDoctor ? '#2e7d32' : 'primary.main') : 'grey.50',
                    color: msg.role === 'user' ? '#fff' : 'text.primary',
                    borderColor: msg.role === 'user' ? 'transparent' : 'grey.200',
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    {msg.text}
                  </Typography>
                </Paper>
              </Box>
            ))}

            {loading && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: isDoctor ? '#2e7d32' : 'primary.light', fontSize: 14 }}>
                  <SmartToy fontSize="inherit" />
                </Avatar>
                <CircularProgress size={18} sx={{ color: isDoctor ? '#2e7d32' : undefined }} />
              </Box>
            )}
            <div ref={endRef} />
          </Box>

          <Divider />

          {/* Input */}
          <Box sx={{ px: 1.5, py: 1, display: 'flex', alignItems: 'flex-end', gap: 1 }}>
            <TextField
              fullWidth
              multiline
              maxRows={3}
              size="small"
              placeholder={placeholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={loading}
              variant="outlined"
            />
            <IconButton
              onClick={handleSend}
              disabled={loading || !input.trim()}
              sx={{ color: isDoctor ? '#2e7d32' : 'primary.main' }}
            >
              <Send />
            </IconButton>
          </Box>

          {/* Quick prompts */}
          <Box sx={{ px: 1.5, pb: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {quickPrompts.map((prompt) => (
              <Chip
                key={prompt.text}
                label={prompt.label}
                size="small"
                variant="outlined"
                clickable
                onClick={() => handleQuickPrompt(prompt)}
                sx={ isDoctor ? { borderColor: '#2e7d32', color: '#2e7d32', '&:hover': { bgcolor: '#f1f8e9' } } : {} }
                icon={<FiberManualRecord sx={{ fontSize: '8px !important', color: isDoctor ? '#2e7d32' : 'success.main' }} />}
              />
            ))}
          </Box>
        </Paper>
      )}
    </>
  );
}
