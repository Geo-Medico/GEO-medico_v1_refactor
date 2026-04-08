import React, { useEffect, useRef, useState } from 'react';
import {
  Drawer, Box, Typography, Avatar, IconButton, TextField,
  Stack, CircularProgress, Divider, Tooltip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import api from '../utils/api';
import { format, parseISO } from 'date-fns';

export default function AppointmentChat({ open, onClose, appointment, currentUser, onUnreadCleared }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const pollRef = useRef(null);
  const lastMsgIdRef = useRef(null);

  // Keep mutable refs for values used inside the interval so the effect never
  // needs to restart just because a prop/callback reference changed.
  const apptIdRef = useRef(null);
  const onUnreadClearedRef = useRef(onUnreadCleared);
  useEffect(() => { onUnreadClearedRef.current = onUnreadCleared; });

  const apptId = appointment?.id;
  const doctorName = appointment?.doctor_name || appointment?.doctorName || 'Doctor';
  const patientName = `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`.trim() || 'You';

  // Single stable fetch function that always reads apptIdRef
  const doFetch = async () => {
    const id = apptIdRef.current;
    if (!id) return;
    try {
      const res = await api.get(`/messages/${id}`);
      const incoming = res.data?.messages || [];
      const lastId = incoming.length > 0 ? incoming[incoming.length - 1].id : null;
      if (lastId !== lastMsgIdRef.current) {
        lastMsgIdRef.current = lastId;
        setMessages(incoming);
      }
    } catch (_) {}
  };

  const doMarkRead = async () => {
    const id = apptIdRef.current;
    if (!id) return;
    try {
      await api.post(`/messages/${id}/mark-read`);
      onUnreadClearedRef.current?.(id);
    } catch (_) {}
  };

  // Effect only depends on open/apptId — callbacks are accessed via stable refs
  useEffect(() => {
    if (!open || !apptId) return;
    apptIdRef.current = apptId;
    lastMsgIdRef.current = null;

    setLoading(true);
    doFetch().finally(() => setLoading(false));
    doMarkRead();

    pollRef.current = setInterval(doFetch, 5000);
    return () => {
      clearInterval(pollRef.current);
      pollRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, apptId]);

  // Auto-scroll only when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await api.post(`/messages/${apptId}`, { message: trimmed });
      setText('');
      lastMsgIdRef.current = null; // force refresh
      await doFetch();
    } catch (_) {
    } finally {
      setSending(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isMe = (msg) => msg.sender_id === currentUser?.id;

  const displayName = (msg) => {
    if (isMe(msg)) return 'You';
    return msg.sender_role === 'doctor' ? doctorName : patientName;
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      disableEnforceFocus
      PaperProps={{
        sx: {
          width: { xs: '100vw', sm: 380 },
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#f8f9fc',
        },
      }}
    >
      {/* Header */}
      <Box sx={{ px: 2, py: 1.5, bgcolor: '#6c63ff', color: 'white', display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 38, height: 38 }}>
          <LocalHospitalIcon fontSize="small" />
        </Avatar>
        <Box flex={1} minWidth={0}>
          <Typography variant="subtitle2" fontWeight={700} noWrap>
            {doctorName}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }} noWrap>
            Appointment · {appointment?.type || 'Consultation'}
          </Typography>
        </Box>
        <Tooltip title="Close">
          <IconButton size="small" onClick={onClose} sx={{ color: 'white' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Appointment info strip */}
      {appointment && (
        <Box sx={{ px: 2, py: 0.75, bgcolor: '#ede9ff', borderBottom: '1px solid #e0daf8' }}>
          <Typography variant="caption" color="#6c63ff" fontWeight={600}>
            {appointment.appointment_date
              ? format(parseISO(appointment.appointment_date), 'dd MMM yyyy, h:mm a')
              : 'Date TBD'}
            {' · '}
            <span style={{ textTransform: 'capitalize' }}>{appointment.status || 'pending'}</span>
          </Typography>
        </Box>
      )}

      {/* Messages area */}
      <Box sx={{ flex: 1, overflowY: 'auto', px: 2, py: 1.5 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : messages.length === 0 ? (
          <Box sx={{ textAlign: 'center', pt: 6 }}>
            <Typography variant="body2" color="text.secondary">
              No messages yet. Send the first one!
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1.25}>
            {messages.map((msg) => {
              const mine = isMe(msg);
              return (
                <Box
                  key={msg.id}
                  sx={{ display: 'flex', flexDirection: mine ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 0.75 }}
                >
                  {!mine && (
                    <Avatar sx={{ width: 28, height: 28, bgcolor: '#e8e6ff', color: '#6c63ff', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                      {displayName(msg).charAt(0).toUpperCase()}
                    </Avatar>
                  )}
                  <Box sx={{ maxWidth: '72%' }}>
                    {!mine && (
                      <Typography variant="caption" color="text.secondary" sx={{ mb: 0.25, display: 'block', pl: 0.5 }}>
                        {displayName(msg)}
                      </Typography>
                    )}
                    <Box
                      sx={{
                        px: 1.5, py: 1,
                        borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        bgcolor: mine ? '#6c63ff' : 'white',
                        color: mine ? 'white' : '#1a1a2e',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                      }}
                    >
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {msg.message}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5, display: 'block', textAlign: mine ? 'right' : 'left' }}>
                      {msg.created_at ? format(parseISO(msg.created_at), 'h:mm a') : ''}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
            <div ref={bottomRef} />
          </Stack>
        )}
      </Box>

      {/* Input bar */}
      <Divider />
      <Box sx={{ px: 2, py: 1.25, bgcolor: 'white', display: 'flex', alignItems: 'flex-end', gap: 1 }}>
        <TextField
          fullWidth
          multiline
          maxRows={4}
          size="small"
          placeholder="Type a message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          sx={{
            '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: '#f8f9fc' },
          }}
        />
        <IconButton
          onClick={handleSend}
          disabled={!text.trim() || sending}
          sx={{
            bgcolor: '#6c63ff', color: 'white', flexShrink: 0,
            width: 38, height: 38, borderRadius: 2,
            '&:hover': { bgcolor: '#5a52d5' },
            '&.Mui-disabled': { bgcolor: '#e0e0e0', color: '#aaa' },
          }}
        >
          {sending ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <SendIcon fontSize="small" />}
        </IconButton>
      </Box>
    </Drawer>
  );
}
