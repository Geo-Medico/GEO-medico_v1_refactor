/**
 * VideoCall.jsx — WebRTC video consultation room (PeerJS)
 *
 * URL: /video-call?room=<UUID>&role=patient|doctor&appointmentId=<int>&name=<display>
 *
 * How it works:
 *   - PeerJS is loaded from CDN (no npm dep).
 *   - The FIRST participant (whoever opens the room-as-host) creates a Peer with
 *     peerId = room + "-doctor" or room + "-patient".
 *   - When both are present the WebRTC connection forms automatically.
 *   - The appointment service is pinged on join and end.
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box, IconButton, Tooltip, Typography, Paper, Chip, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
} from '@mui/material';
import {
  Mic, MicOff, Videocam, VideocamOff, CallEnd, ChatBubbleOutline,
  Fullscreen, FullscreenExit, Person,
} from '@mui/icons-material';

// Dynamically load PeerJS from CDN so we don't need an npm dependency
function loadPeerJS() {
  return new Promise((resolve, reject) => {
    if (window.Peer) { resolve(window.Peer); return; }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => resolve(window.Peer);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export default function VideoCall() {
  const [searchParams] = useSearchParams();
  const navigate       = useNavigate();
  const roomId         = searchParams.get('room')          || '';
  const role           = searchParams.get('role')          || 'patient';  // 'patient' | 'doctor'
  const appointmentId  = searchParams.get('appointmentId') || '';
  const displayName    = searchParams.get('name')          || (role === 'doctor' ? 'Doctor' : 'Patient');

  const [status,       setStatus]       = useState('connecting');   // connecting | waiting | active | ended | error
  const [muted,        setMuted]        = useState(false);
  const [camOff,       setCamOff]       = useState(false);
  const [fullscreen,   setFullscreen]   = useState(false);
  const [remoteName,   setRemoteName]   = useState(role === 'doctor' ? 'Patient' : 'Doctor');
  const [errorMsg,     setErrorMsg]     = useState('');
  const [endDialog,    setEndDialog]    = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [chatOpen,     setChatOpen]     = useState(false);

  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef        = useRef(null);
  const streamRef      = useRef(null);
  const callRef        = useRef(null);
  const timerRef       = useRef(null);

  const myPeerId    = roomId + '-' + role;                           // e.g. <uuid>-doctor
  const remotePeerId = roomId + '-' + (role === 'doctor' ? 'patient' : 'doctor');

  // ── Notify the appointment service ─────────────────────────────────────────
  const notifyServer = useCallback(async (action) => {
    if (!appointmentId) return;
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
      await fetch(`/api/appointments/${appointmentId}/video/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role }),
      });
    } catch (_) { /* non-fatal */ }
  }, [appointmentId, role]);

  // ── Start call timer ───────────────────────────────────────────────────────
  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    const started = Date.now();
    timerRef.current = setInterval(() => {
      setCallDuration(Math.floor((Date.now() - started) / 1000));
    }, 1000);
  }, []);

  // ── Attach remote stream to video element ──────────────────────────────────
  const attachRemoteStream = useCallback((stream) => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
    }
    setStatus('active');
    startTimer();
    notifyServer('join');
  }, [notifyServer, startTimer]);

  // ── Cleanup ────────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    clearInterval(timerRef.current);
    callRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    peerRef.current?.destroy();
    notifyServer('end');
  }, [notifyServer]);

  // ── Initialise PeerJS and get user media ──────────────────────────────────
  useEffect(() => {
    if (!roomId) { setStatus('error'); setErrorMsg('Invalid room link — no room ID found.'); return; }

    let destroyed = false;

    (async () => {
      try {
        const Peer = await loadPeerJS();

        // Get local camera + mic
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        if (destroyed) { stream.getTracks().forEach((t) => t.stop()); return; }

        // Create Peer
        const peer = new Peer(myPeerId, {
          // Use PeerJS public cloud server (free, for dev/POC).
          // For production, self-host: https://github.com/peers/peerjs-server
          debug: 1,
        });
        peerRef.current = peer;

        peer.on('open', () => {
          setStatus('waiting');
          notifyServer('join');

          // Doctor waits; patient initiates the call
          if (role === 'patient') {
            const call = peer.call(remotePeerId, stream, { metadata: { name: displayName } });
            callRef.current = call;
            call.on('stream', attachRemoteStream);
            call.on('close', () => setStatus('ended'));
            call.on('error', (e) => { setErrorMsg(e.message); setStatus('error'); });
          }
        });

        // Accept incoming call (doctor side)
        peer.on('call', (call) => {
          callRef.current = call;
          call.answer(stream);
          call.on('stream', attachRemoteStream);
          call.on('close', () => setStatus('ended'));
          call.on('error', (e) => { setErrorMsg(e.message); setStatus('error'); });
          if (call.metadata?.name) setRemoteName(call.metadata.name);
        });

        peer.on('error', (err) => {
          if (err.type === 'peer-unavailable') {
            // Remote hasn't joined yet — keep waiting
            setStatus('waiting');
          } else {
            setErrorMsg(`Connection error: ${err.message}`);
            setStatus('error');
          }
        });
      } catch (err) {
        if (err.name === 'NotAllowedError') {
          setErrorMsg('Camera/microphone access was denied. Please allow permissions and reload.');
        } else {
          setErrorMsg(err.message || 'Could not start video call.');
        }
        setStatus('error');
      }
    })();

    return () => { destroyed = true; cleanup(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // ── Controls ───────────────────────────────────────────────────────────────
  const toggleMute = () => {
    streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
    setMuted((v) => !v);
  };

  const toggleCam = () => {
    streamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
    setCamOff((v) => !v);
  };

  const handleHangup = () => {
    cleanup();
    setStatus('ended');
    setEndDialog(false);
    setTimeout(() => navigate(-1), 1500);
  };

  // ── Duration formatter ─────────────────────────────────────────────────────
  const fmtDuration = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  // ── Status badge ───────────────────────────────────────────────────────────
  const statusChip = {
    connecting: <Chip size="small" label="Connecting…" color="default" />,
    waiting:    <Chip size="small" label={`Waiting for ${remoteName}…`} color="warning" />,
    active:     <Chip size="small" label={`Live  ${fmtDuration(callDuration)}`} color="success" />,
    ended:      <Chip size="small" label="Call ended" color="default" />,
    error:      <Chip size="small" label="Error" color="error" />,
  }[status] || null;

  return (
    <Box
      sx={{
        width: '100vw', height: '100vh', bgcolor: '#0a0a0a',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        position: fullscreen ? 'fixed' : 'relative', top: 0, left: 0, zIndex: 9999,
      }}
    >
      {/* ── Header ── */}
      <Box sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#111' }}>
        <Person sx={{ color: '#fff' }} />
        <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 600, flexGrow: 1 }}>
          {role === 'doctor' ? 'Video Consultation — Doctor View' : `Consulting with ${remoteName}`}
        </Typography>
        {statusChip}
        <Tooltip title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
          <IconButton onClick={() => setFullscreen((v) => !v)} size="small" sx={{ color: '#aaa' }}>
            {fullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Tooltip>
      </Box>

      {/* ── Video area ── */}
      <Box sx={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* Remote (large) */}
        {status === 'waiting' || status === 'connecting' ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <CircularProgress size={56} sx={{ color: '#1976d2' }} />
            <Typography sx={{ color: '#ccc' }}>
              {status === 'connecting' ? 'Setting up camera & microphone…' : `Waiting for ${remoteName} to join…`}
            </Typography>
          </Box>
        ) : null}

        {status === 'error' && (
          <Alert severity="error" sx={{ maxWidth: 420 }}>{errorMsg}</Alert>
        )}

        {status === 'ended' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Typography variant="h5" sx={{ color: '#fff' }}>Call ended</Typography>
            <Typography sx={{ color: '#aaa' }}>Duration: {fmtDuration(callDuration)}</Typography>
            <Button variant="outlined" sx={{ color: '#fff', borderColor: '#555' }} onClick={() => navigate(-1)}>
              Back
            </Button>
          </Box>
        )}

        {/* Remote video stream */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          style={{
            display: status === 'active' ? 'block' : 'none',
            width: '100%', height: '100%', objectFit: 'cover',
          }}
        />

        {/* Local video (PiP) */}
        <Paper
          elevation={6}
          sx={{
            position: 'absolute', bottom: 80, right: 16,
            width: 160, height: 120, overflow: 'hidden', borderRadius: 2,
            border: '2px solid #333',
          }}
        >
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
          />
          {camOff && (
            <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <VideocamOff sx={{ color: '#888', fontSize: 36 }} />
            </Box>
          )}
        </Paper>
      </Box>

      {/* ── Controls bar ── */}
      <Box
        sx={{
          height: 72, bgcolor: '#111', display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: 2,
        }}
      >
        <Tooltip title={muted ? 'Unmute' : 'Mute'}>
          <IconButton onClick={toggleMute} sx={{ bgcolor: muted ? '#c62828' : '#333', color: '#fff', '&:hover': { bgcolor: muted ? '#b71c1c' : '#444' } }}>
            {muted ? <MicOff /> : <Mic />}
          </IconButton>
        </Tooltip>

        <Tooltip title={camOff ? 'Camera on' : 'Camera off'}>
          <IconButton onClick={toggleCam} sx={{ bgcolor: camOff ? '#c62828' : '#333', color: '#fff', '&:hover': { bgcolor: camOff ? '#b71c1c' : '#444' } }}>
            {camOff ? <VideocamOff /> : <Videocam />}
          </IconButton>
        </Tooltip>

        <Tooltip title="End call">
          <IconButton onClick={() => setEndDialog(true)} sx={{ bgcolor: '#c62828', color: '#fff', width: 56, height: 56, '&:hover': { bgcolor: '#b71c1c' } }}>
            <CallEnd />
          </IconButton>
        </Tooltip>

        <Tooltip title="Chat">
          <IconButton onClick={() => setChatOpen((v) => !v)} sx={{ bgcolor: '#333', color: '#fff', '&:hover': { bgcolor: '#444' } }}>
            <ChatBubbleOutline />
          </IconButton>
        </Tooltip>
      </Box>

      {/* ── End call confirm dialog ── */}
      <Dialog open={endDialog} onClose={() => setEndDialog(false)}>
        <DialogTitle>End consultation?</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to end this video consultation?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEndDialog(false)}>Cancel</Button>
          <Button onClick={handleHangup} color="error" variant="contained">End Call</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
