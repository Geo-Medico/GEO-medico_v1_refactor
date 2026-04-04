/**
 * ChatbotWidget.jsx — Floating AI chat assistant
 *
 * Detects "online", "available", "video", "doctor" keywords in user messages
 * and injects live GP/specialist availability from GET /api/providers/online
 * into the LLM prompt so the bot can answer "who is online right now?".
 *
 * Uses the existing POST /api/llm/chat endpoint (multi-turn with Ollama).
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box, IconButton, Paper, Typography, TextField, Tooltip,
  CircularProgress, Chip, Avatar, Divider, Fab,
} from '@mui/material';
import {
  SmartToy, Close, Send, FiberManualRecord,
} from '@mui/icons-material';

const ONLINE_KEYWORDS = ['online', 'available', 'video', 'who is', 'which doctor', 'available doctor', 'free doctor', 'see a doctor', 'book video'];

function hasOnlineIntent(text) {
  const lower = text.toLowerCase();
  return ONLINE_KEYWORDS.some((kw) => lower.includes(kw));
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

function buildSystemContext(onlineDocs) {
  if (!onlineDocs.length) {
    return 'There are currently no doctors online for video consultation.';
  }
  const list = onlineDocs.map((d) => {
    const name = `Dr. ${d.first_name || ''} ${d.last_name || ''}`.trim();
    const spec = d.specialization ? ` (${d.specialization})` : '';
    const type = d.type ? ` — ${d.type}` : '';
    return `• ${name}${spec}${type}`;
  }).join('\n');
  return `Currently online doctors available for video consultation:\n${list}\n\nYou can help the patient book a video appointment with any of these doctors.`;
}

export default function ChatbotWidget() {
  const [open,     setOpen]     = useState(false);
  const [input,    setInput]    = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! I\'m your healthcare assistant. I can help you find available doctors, book appointments, or answer health questions. What can I help you with?' },
  ]);
  const [loading,  setLoading]  = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const userMsg = { role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      // Build conversation history for the API
      const history = [...messages, userMsg].map((m) => ({ role: m.role, content: m.text }));

      // Inject live online doctors if the intent matches
      let systemExtra = '';
      if (hasOnlineIntent(text)) {
        const docs = await fetchOnlineDoctors();
        systemExtra = buildSystemContext(docs);
      }

      const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
      const res = await fetch('/api/llm/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messages: history,
          context: systemExtra || undefined,
        }),
      });

      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      const reply = data.reply || data.message || data.content || 'I\'m having trouble responding right now.';
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Sorry, I couldn\'t connect to the assistant. Please try again in a moment.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <>
      {/* Floating action button */}
      {!open && (
        <Tooltip title="Chat with AI assistant">
          <Fab
            color="primary"
            onClick={() => setOpen(true)}
            sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300 }}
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
          <Box sx={{ px: 2, py: 1.5, bgcolor: 'primary.main', color: '#fff', display: 'flex', alignItems: 'center', gap: 1 }}>
            <SmartToy fontSize="small" />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>Healthcare Assistant</Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>Powered by AI  •  Ask about online doctors</Typography>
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
                  <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.light', fontSize: 14 }}>
                    <SmartToy fontSize="inherit" />
                  </Avatar>
                )}
                <Paper
                  variant="outlined"
                  sx={{
                    px: 1.5, py: 1, maxWidth: '80%', borderRadius: 2,
                    bgcolor: msg.role === 'user' ? 'primary.main' : 'grey.50',
                    color: msg.role === 'user' ? '#fff' : 'text.primary',
                    borderColor: msg.role === 'user' ? 'primary.main' : 'grey.200',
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
                <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.light', fontSize: 14 }}>
                  <SmartToy fontSize="inherit" />
                </Avatar>
                <CircularProgress size={18} />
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
              placeholder="Ask about available doctors, appointments…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={loading}
              variant="outlined"
            />
            <IconButton color="primary" onClick={handleSend} disabled={loading || !input.trim()}>
              <Send />
            </IconButton>
          </Box>

          {/* Quick prompts */}
          <Box sx={{ px: 1.5, pb: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {['Who is online?', 'Book video consult', 'My appointments'].map((prompt) => (
              <Chip
                key={prompt}
                label={prompt}
                size="small"
                variant="outlined"
                clickable
                onClick={() => { setInput(prompt); }}
                icon={<FiberManualRecord sx={{ fontSize: '8px !important', color: 'success.main' }} />}
              />
            ))}
          </Box>
        </Paper>
      )}
    </>
  );
}
