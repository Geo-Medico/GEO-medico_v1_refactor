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
import Peer from 'peerjs';
import {
  Box, IconButton, Tooltip, Typography, Paper, Chip, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
} from '@mui/material';
import {
  Mic, MicOff, Videocam, VideocamOff, CallEnd, ChatBubbleOutline,
  Fullscreen, FullscreenExit, Person,
} from '@mui/icons-material';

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
  const [errorType,    setErrorType]    = useState('');   // 'permission' | 'notfound' | 'inuse' | 'insecure' | 'other'
  const [callDuration, setCallDuration] = useState(0);
  const [chatOpen,     setChatOpen]     = useState(false);
  const [retryCount,   setRetryCount]   = useState(0);

  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef        = useRef(null);
  const streamRef      = useRef(null);
  const callRef        = useRef(null);
  const timerRef       = useRef(null);
  const callRetryRef   = useRef(null);   // interval that retries patient→doctor call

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
    } catch (err) { /* non-fatal — server notification failure should not end the call */
      if (import.meta.env.DEV) console.warn('notifyServer non-fatal error:', err);
    }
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
    clearInterval(callRetryRef.current);
    callRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    peerRef.current?.destroy();
    notifyServer('end');
  }, [notifyServer]);

  // ── Initialise PeerJS and get user media ──────────────────────────────────
  useEffect(() => {
    if (!roomId) { setStatus('error'); setErrorType('other'); setErrorMsg('Invalid room link — no room ID found.'); return; }

    let destroyed = false;

    (async () => {
      try {
        // Check for secure context — getUserMedia requires HTTPS (or localhost)
        if (!window.isSecureContext) {
          setErrorType('insecure');
          setErrorMsg('Camera access requires a secure connection (HTTPS). Please contact support.');
          setStatus('error');
          return;
        }

        if (!navigator.mediaDevices?.getUserMedia) {
          setErrorType('insecure');
          setErrorMsg('Your browser does not support camera access on this connection. Please use HTTPS.');
          setStatus('error');
          return;
        }

        // Get local camera + mic
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        if (destroyed) { stream.getTracks().forEach((t) => t.stop()); return; }

        // Create Peer — self-hosted signaling server (no public cloud dependency)
        const peer = new Peer(myPeerId, {
          host:   window.location.hostname,
          port:   window.location.port || (window.location.protocol === 'https:' ? 443 : 80),
          path:   '/peerjs',
          secure: window.location.protocol === 'https:',
          debug:  import.meta.env.DEV ? 1 : 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
            ],
          },
        });
        peerRef.current = peer;

        // Safety timeout — if PeerJS doesn't connect in 15 s, show error
        const connectTimeout = setTimeout(() => {
          if (!destroyed && peerRef.current && !peerRef.current.disconnected) {
            setErrorType('other');
            setErrorMsg('Could not reach the video signaling server. Please check your connection and try again.');
            setStatus('error');
          }
        }, 15000);

        // ── Helper: patient dials doctor ───────────────────────────────────
        const dialDoctor = () => {
          if (destroyed || !peerRef.current || peerRef.current.destroyed) return;
          // Don't open a second call if one is already active
          if (callRef.current) return;
          const call = peerRef.current.call(remotePeerId, stream, { metadata: { name: displayName } });
          if (!call) return;
          callRef.current = call;
          call.on('stream', (s) => {
            clearInterval(callRetryRef.current);  // connected — stop retrying
            attachRemoteStream(s);
          });
          call.on('close', () => { callRef.current = null; setStatus('ended'); });
          call.on('error', () => { callRef.current = null; }); // will retry via interval
        };

        peer.on('open', () => {
          clearTimeout(connectTimeout);
          setStatus('waiting');
          notifyServer('join');

          if (role === 'patient') {
            // Call immediately, then retry every 3 s until the doctor answers
            dialDoctor();
            callRetryRef.current = setInterval(() => {
              if (callRef.current || destroyed) {
                clearInterval(callRetryRef.current);
                return;
              }
              dialDoctor();
            }, 3000);
          }
        });

        // Accept incoming call (doctor side — or patient if doctor calls back)
        peer.on('call', (call) => {
          clearInterval(callRetryRef.current);  // stop any retry loop
          // Close a stale outgoing call if both sides dialled simultaneously
          if (callRef.current && callRef.current !== call) {
            callRef.current.close();
          }
          callRef.current = call;
          call.answer(stream);
          call.on('stream', attachRemoteStream);
          call.on('close', () => { callRef.current = null; setStatus('ended'); });
          call.on('error', (e) => { setErrorMsg(e.message); setStatus('error'); });
          if (call.metadata?.name) setRemoteName(call.metadata.name);
        });

        peer.on('error', (err) => {
          if (err.type === 'peer-unavailable') {
            // Remote hasn't joined yet — retry loop handles it, just stay on waiting
            callRef.current = null;
            setStatus('waiting');
          } else {
            setErrorMsg(`Connection error: ${err.message}`);
            setStatus('error');
          }
        });
      } catch (err) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setErrorType('permission');
          setErrorMsg('Camera or microphone access was denied.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setErrorType('notfound');
          setErrorMsg('No camera or microphone found on this device.');
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setErrorType('inuse');
          setErrorMsg('Camera or microphone is already in use by another app. Close it and try again.');
        } else {
          setErrorType('other');
          setErrorMsg(err.message || 'Could not start video call.');
        }
        setStatus('error');
      }
    })();

    return () => { destroyed = true; cleanup(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, retryCount]);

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
    navigate('/appointments', { replace: true });
  };

  // During connecting/waiting, leave immediately without confirm dialog
  const handleLeave = () => {
    cleanup();
    navigate('/appointments', { replace: true });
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
            <Button
              variant="outlined"
              size="small"
              sx={{ color: '#aaa', borderColor: '#555', mt: 1 }}
              onClick={handleLeave}
            >
              Leave
            </Button>
          </Box>
        ) : null}

        {status === 'error' && (
          <Box sx={{ maxWidth: 480, width: '100%', px: 2 }}>
            <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>

            {errorType === 'permission' && (
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>How to allow camera &amp; microphone:</strong>
                <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
                  <li><strong>Chrome / Edge:</strong> Click the camera icon in the address bar → Allow → Reload</li>
                  <li><strong>Firefox:</strong> Click the lock icon in the address bar → Permissions → Allow camera &amp; microphone</li>
                  <li><strong>Safari:</strong> Safari menu → Settings for This Website → Allow camera &amp; microphone</li>
                </ul>
              </Alert>
            )}

            {errorType === 'inuse' && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Close any other apps using your camera (Zoom, Teams, other browser tabs) then click Try Again.
              </Alert>
            )}

            {(errorType === 'permission' || errorType === 'inuse' || errorType === 'notfound') && (
              <Button
                variant="contained"
                fullWidth
                onClick={() => { setStatus('connecting'); setErrorMsg(''); setErrorType(''); setRetryCount((n) => n + 1); }}
              >
                Try Again
              </Button>
            )}
          </Box>
        )}

        {status === 'ended' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Typography variant="h5" sx={{ color: '#fff' }}>Call ended</Typography>
            <Typography sx={{ color: '#aaa' }}>Duration: {fmtDuration(callDuration)}</Typography>
            <Button variant="outlined" sx={{ color: '#fff', borderColor: '#555' }} onClick={() => navigate('/appointments', { replace: true })}>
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
          <IconButton
            onClick={handleHangup}
            sx={{ bgcolor: '#c62828', color: '#fff', width: 56, height: 56, '&:hover': { bgcolor: '#b71c1c' } }}
          >
            <CallEnd />
          </IconButton>
        </Tooltip>

        <Tooltip title="Chat">
          <IconButton onClick={() => setChatOpen((v) => !v)} sx={{ bgcolor: '#333', color: '#fff', '&:hover': { bgcolor: '#444' } }}>
            <ChatBubbleOutline />
          </IconButton>
        </Tooltip>
      </Box>


    </Box>
  );
}
