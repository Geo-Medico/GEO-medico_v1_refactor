import React, { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  CircularProgress,
  Stack,
  Divider,
  Tooltip,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import { QRCodeSVG } from 'qrcode.react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const userApiBase = import.meta.env.VITE_USER_API_URL || '/api';

/** Format: GEO26PT000001  (GEO + 2-digit year + PT + 6-digit user id) */
const buildRegNo = (userId, createdAt) => {
  const yr = String(new Date(createdAt || Date.now()).getFullYear()).slice(-2);
  return `GEO${yr}PT${String(userId || 0).padStart(6, '0')}`;
};

const RegistrationCard = ({ open, onClose }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [cardToken, setCardToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    Promise.all([
      api.get('/patients/me', { baseURL: userApiBase }),
      api.get('/patients/me/card-token', { baseURL: userApiBase }),
    ])
      .then(([profileRes, tokenRes]) => {
        setProfile(profileRes.data.profile);
        setCardToken(tokenRes.data.cardToken);
      })
      .catch((err) => console.error('[RegistrationCard]', err))
      .finally(() => setLoading(false));
  }, [open, user]);

  const regNo = buildRegNo(user?.id, user?.created_at);
  const scanUrl = cardToken
    ? `${window.location.origin}/scan-login?token=${encodeURIComponent(cardToken)}`
    : `${window.location.origin}/login`;

  const name = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || user?.email || '—'
    : user?.email || '—';

  const ageYrs = profile?.dateOfBirth
    ? new Date().getFullYear() - new Date(profile.dateOfBirth).getFullYear()
    : null;
  const ageSex = [
    ageYrs != null ? `${ageYrs} YRS` : null,
    profile?.gender ? profile.gender.charAt(0).toUpperCase() : null,
  ]
    .filter(Boolean)
    .join(' / ') || '—';

  const bloodGroup = profile?.bloodGroup || '—';
  const address = profile?.address || user?.address || '—';
  const regDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';

  /* ── Print / Download (opens print dialog; user saves as PDF) ── */
  const handlePrint = () => {
    if (!cardRef.current) return;
    const svgEl = cardRef.current.querySelector('svg');
    const svgHtml = svgEl ? svgEl.outerHTML : '';

    const cardHtml = `
      <div style="font-family:Arial,sans-serif;width:340px;border:1.5px solid #1976d2;border-radius:10px;overflow:hidden;box-shadow:0 2px 12px rgba(25,118,210,0.15);">
        <!-- Header -->
        <div style="background:#1976d2;padding:12px 16px;display:flex;align-items:center;gap:12px;">
          <div style="width:40px;height:40px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <img src="${window.location.origin}/logo.png" style="height:32px;width:auto;" onerror="this.style.display='none'" alt="logo"/>
          </div>
          <div>
            <div style="color:white;font-weight:700;font-size:13px;line-height:1.2;">REGISTRATION</div>
            <div style="color:white;font-weight:700;font-size:13px;line-height:1.2;">CARD</div>
          </div>
          <div style="flex:1;text-align:right;color:rgba(255,255,255,0.85);font-size:10px;">GeoMedico</div>
        </div>
        <!-- Patient ID Banner -->
        <div style="background:#e3f2fd;padding:8px 16px;text-align:center;">
          <span style="font-weight:700;font-size:15px;letter-spacing:2px;color:#0d47a1;font-family:monospace;">${regNo}</span>
        </div>
        <!-- Body -->
        <div style="padding:12px 16px 8px;background:white;">
          <table style="width:100%;font-size:11px;border-collapse:collapse;">
            <tr><td style="color:#555;font-weight:700;width:90px;padding:2px 0;">NAME:</td><td style="color:#111;font-weight:600;">${name.toUpperCase()}</td></tr>
            <tr><td style="color:#555;font-weight:700;padding:2px 0;">AGE/SEX:</td><td style="color:#111;">${ageSex}</td></tr>
            <tr><td style="color:#555;font-weight:700;padding:2px 0;vertical-align:top;">ADD:</td><td style="color:#111;">${address}</td></tr>
            <tr>
              <td style="color:#555;font-weight:700;padding:4px 0;">BLOOD GROUP:</td>
              <td style="color:#c62828;font-weight:700;padding:4px 0;">${bloodGroup}</td>
            </tr>
            <tr><td style="color:#555;font-weight:700;padding:2px 0;">REG DATE:</td><td style="color:#111;">${regDate}</td></tr>
          </table>
        </div>
        <hr style="margin:0 16px;border:none;border-top:1px solid #e0e0e0;"/>
        <!-- QR Code -->
        <div style="display:flex;flex-direction:column;align-items:center;padding:16px 12px 12px;">
          <div style="line-height:0;">${svgHtml.replace('<svg ', '<svg width="180" height="180" ')}</div>
          <div style="font-size:8px;color:#888;margin-top:6px;letter-spacing:0.5px;">Scan to login instantly · No password required</div>
        </div>
        <!-- Footer -->
        <div style="background:#1976d2;padding:6px 16px;text-align:center;">
          <span style="font-size:9px;color:rgba(255,255,255,0.85);">geomedico.com &nbsp;|&nbsp; Medical SaaS Solutions – Global Reach</span>
        </div>
      </div>
    `;

    const w = window.open('', '_blank', 'width=520,height=760');
    w.document.write(`
      <html>
        <head>
          <title>Registration Card – ${regNo}</title>
          <style>
            body { margin: 24px; background: #f5f5f5; display:flex; align-items:center; justify-content:center; }
            svg { display:block; }
            @media print {
              body { margin: 0; background: white; }
              @page { size: 90mm 160mm; margin: 4mm; }
            }
          </style>
        </head>
        <body>
          ${cardHtml}
          <script>window.onload = function(){ window.print(); }<\/script>
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogContent sx={{ p: 0, bgcolor: '#f0f4f8' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* ── Card Preview ── */}
            <Box
              ref={cardRef}
              sx={{
                bgcolor: 'white',
                borderRadius: 2,
                overflow: 'hidden',
                mx: 2,
                mt: 2,
                mb: 1,
                border: '1.5px solid #1976d2',
                boxShadow: '0 2px 14px rgba(25,118,210,0.18)',
              }}
            >
              {/* Header */}
              <Box sx={{ bgcolor: '#1976d2', px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    bgcolor: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src="/logo.png"
                    alt="GeoMedico"
                    style={{ height: 36, width: 'auto' }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextSibling.style.display = 'block';
                    }}
                  />
                  <Typography
                    sx={{ display: 'none', fontSize: 9, fontWeight: 700, color: '#1976d2', textAlign: 'center', lineHeight: 1.1 }}
                  >
                    GEO
                  </Typography>
                </Box>
                <Box>
                  <Typography sx={{ color: 'white', fontWeight: 700, fontSize: 14, lineHeight: 1.15 }}>
                    REGISTRATION
                  </Typography>
                  <Typography sx={{ color: 'white', fontWeight: 700, fontSize: 14, lineHeight: 1.15 }}>
                    CARD
                  </Typography>
                </Box>
                <Box sx={{ flexGrow: 1 }} />
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 10, textAlign: 'right' }}>
                  GeoMedico
                </Typography>
              </Box>

              {/* Patient ID banner */}
              <Box sx={{ bgcolor: '#e3f2fd', px: 2, py: 1, textAlign: 'center' }}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    fontSize: 16,
                    letterSpacing: 2,
                    color: '#0d47a1',
                    fontFamily: 'monospace',
                  }}
                >
                  {regNo}
                </Typography>
              </Box>

              {/* Patient info */}
              <Box sx={{ px: 2, pt: 1.5, pb: 0.75 }}>
                <Stack spacing={0.6}>
                  <Stack direction="row" spacing={1}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#555', width: 90, flexShrink: 0 }}>
                      NAME:
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#111', fontWeight: 600 }}>
                      {name.toUpperCase()}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#555', width: 90, flexShrink: 0 }}>
                      AGE/SEX:
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#111' }}>{ageSex}</Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#555', width: 90, flexShrink: 0 }}>
                      ADD:
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#111', flexGrow: 1, wordBreak: 'break-word' }}>
                      {address}
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between" sx={{ pt: 0.25 }}>
                    <Stack direction="row" spacing={0.75}>
                      <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#555' }}>Blood Group:</Typography>
                      <Typography sx={{ fontSize: 11, color: '#c62828', fontWeight: 700 }}>{bloodGroup}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.75}>
                      <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#555' }}>RegDate:</Typography>
                      <Typography sx={{ fontSize: 11, color: '#111' }}>{regDate}</Typography>
                    </Stack>
                  </Stack>
                </Stack>
              </Box>

              <Divider sx={{ mx: 2 }} />

              {/* QR Code */}
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 1.75 }}>
                {cardToken ? (
                  <Tooltip title="Scan to log in instantly — no password needed" placement="top">
                    <Box sx={{ cursor: 'default' }}>
                      <QRCodeSVG value={scanUrl} size={180} level="L" includeMargin />
                    </Box>
                  </Tooltip>
                ) : (
                  <Box
                    sx={{
                      width: 180,
                      height: 180,
                      bgcolor: '#f0f0f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography sx={{ fontSize: 9, color: '#aaa' }}>Generating…</Typography>
                  </Box>
                )}
                <Typography sx={{ fontSize: 8.5, color: '#777', mt: 0.5, letterSpacing: 0.4 }}>
                  Scan to login instantly · No password required
                </Typography>
              </Box>

              {/* Footer bar */}
              <Box
                sx={{
                  bgcolor: '#1976d2',
                  px: 2,
                  py: 0.75,
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 1,
                }}
              >
                <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.85)' }}>geomedico.com</Typography>
                <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.4)' }}>|</Typography>
                <Typography sx={{ fontSize: 9, color: 'rgba(255,255,255,0.85)' }}>
                  Medical SaaS Solutions – Global Reach
                </Typography>
              </Box>
            </Box>

            {/* Action buttons */}
            <Stack direction="row" spacing={1.5} sx={{ px: 2, py: 1.5 }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<DownloadIcon />}
                onClick={handlePrint}
                disabled={!cardToken}
                sx={{ bgcolor: '#1976d2', fontWeight: 600 }}
              >
                Download Card
              </Button>
              <Button variant="outlined" fullWidth startIcon={<CloseIcon />} onClick={onClose}>
                Close
              </Button>
            </Stack>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationCard;
