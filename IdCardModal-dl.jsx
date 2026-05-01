import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog, DialogContent, Box, Typography, Button, CircularProgress,
  Chip, Divider, Stack, IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import axios from 'axios';

const ROLE_LABEL = {
  patient: 'Patient', doctor: 'Doctor', hospital: 'Hospital',
  admin: 'Admin', staff: 'Staff', nurse: 'Nurse', lab: 'Lab', lab_admin: 'Lab Admin',
};
const ROLE_COLOR = {
  patient: '#1976d2', doctor: '#2e7d32', hospital: '#6c63ff',
  admin: '#d32f2f', staff: '#f59e0b', nurse: '#00897b', lab: '#0288d1', lab_admin: '#5c6bc0',
};

export default function IdCardModal({ open, onClose, userId }) {
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cardRef = useRef(null);

  useEffect(() => {
    if (!open || !userId) return;
    setLoading(true);
    setError('');
    axios.get(`/api/users/${userId}/id-card`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then((r) => { setCard(r.data); setLoading(false); })
      .catch((e) => { setError(e.response?.data?.error || 'Could not load ID card'); setLoading(false); });
  }, [open, userId]);

  const handlePrint = () => {
    if (!card) return;
    const win = window.open('', '_blank', 'width=440,height=620');
    win.document.write(buildPrintHtml(card));
    win.document.close();
    win.onload = () => { win.focus(); win.print(); };
  };

  const handleDownload = () => {
    if (!card) return;
    const blob = new Blob([buildPrintHtml(card)], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${card.userIdCode}-registration-card.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmtDate = (iso) => {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: { borderRadius: 3, overflow: 'visible' } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 2.5, pt: 2 }}>
        <Typography variant="h6" fontWeight={700}>Registration Card</Typography>
        <IconButton onClick={onClose} size="small"><CloseIcon fontSize="small" /></IconButton>
      </Box>
      <DialogContent sx={{ pt: 1.5, pb: 2.5 }}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={36} />
          </Box>
        )}
        {error && <Typography color="error" variant="body2" sx={{ textAlign: 'center', py: 2 }}>{error}</Typography>}
        {card && !loading && (
          <>
            {/* Card */}
            <Box ref={cardRef} sx={{
              border: '2px solid #6c63ff', borderRadius: 3, overflow: 'hidden',
              bgcolor: 'white', boxShadow: '0 4px 20px rgba(108,99,255,0.15)',
            }}>
              {/* Header bar */}
              <Box sx={{ bgcolor: '#6c63ff', px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h6" fontWeight={800} color="white" letterSpacing={1}>GeoMedico</Typography>
                  <Typography variant="caption" color="rgba(255,255,255,0.8)">REGISTRATION CARD</Typography>
                </Box>
                <Box sx={{ width: 46, height: 46, bgcolor: 'white', borderRadius: '50%', p: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                  <img src="/logo.png" alt="GeoMedico" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                </Box>
              </Box>

              {/* ID Code */}
              <Box sx={{ bgcolor: '#f8f7ff', px: 2.5, py: 1, textAlign: 'center' }}>
                <Typography variant="h6" fontWeight={800} letterSpacing={2} color="#1a1a2e" sx={{ fontFamily: 'monospace' }}>
                  {card.userIdCode}
                </Typography>
              </Box>

              <Divider />

              {/* Body */}
              <Box sx={{ px: 2.5, py: 2, display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                {/* Info */}
                <Box flex={1}>
                  <Stack spacing={1}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: '0.6rem', letterSpacing: 1 }}>Name</Typography>
                      <Typography variant="body2" fontWeight={700}>{card.name}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: '0.6rem', letterSpacing: 1 }}>Role</Typography>
                      <Box sx={{ mt: 0.25 }}>
                        <Chip
                          label={ROLE_LABEL[card.role] || card.role}
                          size="small"
                          sx={{ bgcolor: ROLE_COLOR[card.role] || '#6c63ff', color: 'white', fontWeight: 700, height: 20, fontSize: '0.65rem' }}
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: '0.6rem', letterSpacing: 1 }}>Email</Typography>
                      <Typography variant="body2" sx={{ fontSize: '0.75rem', wordBreak: 'break-all' }}>{card.email}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: '0.6rem', letterSpacing: 1 }}>Reg Date</Typography>
                      <Typography variant="body2" fontWeight={600}>{fmtDate(card.regDate)}</Typography>
                    </Box>
                  </Stack>
                </Box>

                {/* QR Code */}
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ border: '1px solid #eee', borderRadius: 1.5, p: 0.5, bgcolor: 'white' }}>
                    <img src={card.qrDataUrl} alt="QR Login" width={100} height={100} />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.55rem', textAlign: 'center', maxWidth: 110 }}>
                    Scan to login instantly · No password required
                  </Typography>
                </Box>
              </Box>

              {/* Footer */}
              <Box sx={{ bgcolor: '#f8f7ff', px: 2.5, py: 0.75, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.6rem' }}>
                  geomedico.com · Medical SaaS Solutions – Global Reach
                </Typography>
              </Box>
            </Box>

            {/* Actions */}
            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button variant="outlined" fullWidth startIcon={<CloseIcon />} onClick={onClose}
                sx={{ textTransform: 'none', borderRadius: 2 }}>
                Close
              </Button>
              <Button variant="contained" fullWidth startIcon={<DownloadIcon />} onClick={handlePrint}
                sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a51d4' } }}>
                Download / Print
              </Button>
            </Stack>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Generate a self-contained printable HTML page for the card
function buildPrintHtml(card) {
  const fmtDate = (iso) => {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  };
  const roleLabel = { patient:'Patient', doctor:'Doctor', hospital:'Hospital', admin:'Admin', staff:'Staff', nurse:'Nurse', lab:'Lab', lab_admin:'Lab Admin' };
  const roleColor = { patient:'#1976d2', doctor:'#2e7d32', hospital:'#6c63ff', admin:'#d32f2f', staff:'#f59e0b', nurse:'#00897b', lab:'#0288d1', lab_admin:'#5c6bc0' };

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${card.userIdCode} – GeoMedico Registration Card</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', sans-serif; background: #f0eeff; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
  .card { width: 340px; border: 2px solid #6c63ff; border-radius: 16px; overflow: hidden; background: white; box-shadow: 0 8px 32px rgba(108,99,255,0.2); }
  .card-header { background: #6c63ff; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; }
  .card-header h1 { font-size: 18px; font-weight: 900; color: white; letter-spacing: 1px; }
  .card-header p { font-size: 10px; color: rgba(255,255,255,0.8); }
  .logo-circle { width: 46px; height: 46px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; padding: 3px; box-shadow: 0 2px 8px rgba(0,0,0,0.2); overflow: hidden; }
  .logo-circle img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
  .id-code { background: #f8f7ff; padding: 10px 20px; text-align: center; font-family: monospace; font-size: 18px; font-weight: 800; letter-spacing: 3px; color: #1a1a2e; border-bottom: 1px solid #eeebff; }
  .card-body { padding: 16px 20px; display: flex; gap: 16px; }
  .info { flex: 1; }
  .info-row { margin-bottom: 10px; }
  .info-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #999; }
  .info-value { font-size: 13px; font-weight: 700; color: #1a1a2e; }
  .role-chip { display: inline-block; padding: 2px 10px; border-radius: 20px; color: white; font-size: 11px; font-weight: 700; }
  .qr-block { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .qr-block img { border: 1px solid #eee; border-radius: 8px; padding: 3px; }
  .qr-caption { font-size: 8px; color: #999; text-align: center; max-width: 110px; line-height: 1.4; }
  .card-footer { background: #f8f7ff; padding: 8px 20px; text-align: center; font-size: 9px; color: #999; border-top: 1px solid #eeebff; }
  @media print { body { background: white; } .card { box-shadow: none; } }
</style>
</head>
<body>
<div class="card">
  <div class="card-header">
    <div>
      <h1>GeoMedico</h1>
      <p>REGISTRATION CARD</p>
    </div>
    <div class="logo-circle"><img src="https://geomedico.com/logo.png" alt="GeoMedico" /></div>
  </div>
  <div class="id-code">${card.userIdCode}</div>
  <div class="card-body">
    <div class="info">
      <div class="info-row"><div class="info-label">Name</div><div class="info-value">${card.name}</div></div>
      <div class="info-row"><div class="info-label">Role</div><span class="role-chip" style="background:${roleColor[card.role]||'#6c63ff'}">${roleLabel[card.role]||card.role}</span></div>
      <div class="info-row"><div class="info-label">Email</div><div class="info-value" style="font-size:11px;word-break:break-all">${card.email}</div></div>
      <div class="info-row"><div class="info-label">Reg Date</div><div class="info-value">${fmtDate(card.regDate)}</div></div>
    </div>
    <div class="qr-block">
      <img src="${card.qrDataUrl}" width="110" height="110" alt="QR" />
      <div class="qr-caption">Scan to login instantly · No password required</div>
    </div>
  </div>
  <div class="card-footer">geomedico.com · Medical SaaS Solutions – Global Reach</div>
</div>
<script>window.onload=function(){window.print()}</script>
</body>
</html>`;
}
