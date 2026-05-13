/**
 * AbhaLinkCard â€” ABHA (Ayushman Bharat Health Account) onboarding component
 *
 * Shows on PatientProfile or registration flow. Three paths:
 *   1. Create ABHA via Aadhaar OTP (V3, M1 primary flow â€” CRT_ABHA_101-115)
 *   2. Patient already has ABHA â€” verify and link via 14-digit number
 *   3. Find/link via mobile OTP (legacy V1)
 *
 * Usage:
 *   <AbhaLinkCard patientId={userId} onLinked={(abhaNumber) => ...} />
 */

import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, TextField,
  Stepper, Step, StepLabel, Alert, CircularProgress,
  Chip, Divider, IconButton, Collapse, Checkbox, FormControlLabel,
} from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import LinkIcon from '@mui/icons-material/Link';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import api from '../utils/api';

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const formatAbhaNumber = (v) => {
  const digits = v.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2)  return digits;
  if (digits.length <= 6)  return `${digits.slice(0,2)}-${digits.slice(2)}`;
  if (digits.length <= 10) return `${digits.slice(0,2)}-${digits.slice(2,6)}-${digits.slice(6)}`;
  return `${digits.slice(0,2)}-${digits.slice(2,6)}-${digits.slice(6,10)}-${digits.slice(10)}`;
};

// â”€â”€ Sub-component: Already Linked Banner â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function LinkedBanner({ abhaNumber, abhaAddress, linkedAt }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5,
               bgcolor: '#f0fff4', borderRadius: 2, border: '1px solid #b7ebc7' }}>
      <VerifiedIcon sx={{ color: '#2e7d32', fontSize: 28 }} />
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" fontWeight={700} color="#2e7d32">ABHA Linked âœ“</Typography>
        <Typography variant="caption" color="text.secondary">
          {abhaNumber} {abhaAddress ? `Â· ${abhaAddress}` : ''}
        </Typography>
        {linkedAt && (
          <Typography variant="caption" display="block" color="text.secondary">
            Linked on {new Date(linkedAt).toLocaleDateString('en-IN')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

// â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function AbhaLinkCard({ onLinked }) {
  const [status, setStatus]         = useState(null);  // null | { linked, verified, abhaNumber, abhaAddress, linkedAt }
  const [loading, setLoading]       = useState(true);
  const [expanded, setExpanded]     = useState(false);

  // Flow state
  const [flow, setFlow]             = useState(null);  // 'aadhaar' | 'create' | 'link-existing'
  const [step, setStep]             = useState(0);

  // Aadhaar OTP flow state
  const [aadhaar, setAadhaar]       = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [aadhaarTxnId, setAadhaarTxnId] = useState('');
  const [aadhaarOtp, setAadhaarOtp] = useState('');
  const [needsMobileVerify, setNeedsMobileVerify] = useState(false);
  const [commMobile, setCommMobile] = useState('');
  const [abhaCard, setAbhaCard]     = useState(null); // base64 PNG

  // Mobile OTP flow state (legacy)
  const [mobile, setMobile]         = useState('');
  const [txnId, setTxnId]           = useState('');
  const [otp, setOtp]               = useState('');

  // Link-existing flow state
  const [abhaInput, setAbhaInput]   = useState('');
  const [multiAccounts, setMultiAccounts] = useState(null);

  const [error, setError]           = useState('');
  const [busy, setBusy]             = useState(false);

  // â”€â”€ Load current ABHA status â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    api.get('/abha/status')
      .then((r) => { setStatus(r.data); if (r.data?.linked) setExpanded(false); })
      .catch(() => setStatus({ linked: false }))
      .finally(() => setLoading(false));
  }, []);

  const reset = () => {
    setFlow(null); setStep(0);
    setAadhaar(''); setConsentGiven(false); setAadhaarTxnId(''); setAadhaarOtp('');
    setNeedsMobileVerify(false); setCommMobile(''); setAbhaCard(null);
    setMobile(''); setTxnId(''); setOtp('');
    setAbhaInput(''); setMultiAccounts(null);
    setError('');
  };

  const onLinkedSuccess = (abhaNumber, abhaAddress) => {
    setStatus({ linked: true, verified: true, abhaNumber, abhaAddress, linkedAt: new Date().toISOString() });
    setExpanded(false);
    onLinked?.(abhaNumber);
    reset();
  };

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // FLOW: Create via Aadhaar OTP (V3 â€” M1 primary)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

  // CRT_ABHA_103/104: request Aadhaar OTP
  async function handleAadhaarRequestOtp() {
    const clean = aadhaar.replace(/\s/g, '');
    if (!/^\d{12}$/.test(clean)) { setError('Enter a valid 12-digit Aadhaar number'); return; }
    if (!consentGiven) { setError('Please agree to the consent terms to proceed'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/aadhaar/request-otp', { aadhaar: clean });
      setAadhaarTxnId(r.data.txnId);
      setStep(1);
    } catch (e) {
      setError(e.response?.data?.error || e.response?.data?.message || 'Failed to send OTP. Check Aadhaar and retry.');
    } finally { setBusy(false); }
  }

  // CRT_ABHA_105: resend OTP
  async function handleAadhaarResendOtp() {
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/aadhaar/resend-otp', { aadhaar: aadhaar.replace(/\s/g, ''), txnId: aadhaarTxnId });
      setAadhaarTxnId(r.data.txnId);
      setAadhaarOtp('');
      setError('');
    } catch (e) {
      setError(e.response?.data?.error || 'Resend failed. Try again.');
    } finally { setBusy(false); }
  }

  // CRT_ABHA_106: verify OTP + enrol
  async function handleAadhaarEnrol() {
    if (!/^\d{6}$/.test(aadhaarOtp)) { setError('Enter the 6-digit OTP'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/aadhaar/enrol', { txnId: aadhaarTxnId, otp: aadhaarOtp });
      if (r.data.mobileVerificationRequired) {
        // CRT_ABHA_107/114: communication mobile differs from Aadhaar mobile
        setAadhaarTxnId(r.data.txnId);
        setCommMobile(r.data.mobile || '');
        setNeedsMobileVerify(true);
        setAadhaarOtp('');
        setStep(2);
      } else {
        setStep(3);
        // Try to fetch ABHA card (CRT_ABHA_112)
        api.get('/abha/card').then((cr) => setAbhaCard(cr.data.card)).catch(() => {});
        onLinkedSuccess(r.data.abhaNumber, r.data.abhaAddress);
      }
    } catch (e) {
      setError(e.response?.data?.error || e.response?.data?.message || 'OTP verification failed. Please retry.');
    } finally { setBusy(false); }
  }

  // CRT_ABHA_114/115: send mobile OTP for communication mobile
  async function handleCheckMobileOtp() {
    if (!/^[6-9]\d{9}$/.test(commMobile)) { setError('Enter a valid 10-digit mobile number'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/aadhaar/check-mobile-otp', { txnId: aadhaarTxnId, mobile: commMobile });
      setAadhaarTxnId(r.data.txnId);
      setAadhaarOtp('');
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to send mobile OTP.');
    } finally { setBusy(false); }
  }

  // CRT_ABHA_108: verify mobile OTP
  async function handleVerifyMobileOtp() {
    if (!/^\d{6}$/.test(aadhaarOtp)) { setError('Enter the 6-digit OTP'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/aadhaar/verify-mobile-otp', { txnId: aadhaarTxnId, otp: aadhaarOtp });
      setStep(3);
      api.get('/abha/card').then((cr) => setAbhaCard(cr.data.card)).catch(() => {});
      onLinkedSuccess(r.data.abhaNumber, r.data.abhaAddress);
    } catch (e) {
      setError(e.response?.data?.error || 'Mobile OTP verification failed.');
    } finally { setBusy(false); }
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // FLOW: Create / Find via Mobile OTP (V1 legacy)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

  async function handleGenerateOtp() {
    if (!/^[6-9]\d{9}$/.test(mobile)) { setError('Enter a valid 10-digit Indian mobile number'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/generate-otp', { mobile });
      setTxnId(r.data.txnId);
      setStep(1);
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to send OTP. Try again.');
    } finally { setBusy(false); }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otp)) { setError('Enter the 6-digit OTP'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/verify-otp', { txnId, otp });
      if (r.data.linked) {
        onLinkedSuccess(r.data.abhaNumber, r.data.abhaAddress);
      } else if (r.data.multipleAccounts) {
        setMultiAccounts(r.data.accounts);
        setTxnId(r.data.txnId);
        setStep(2);
      } else {
        const s = await api.get('/abha/status');
        if (s.data?.linked) onLinkedSuccess(s.data.abhaNumber, s.data.abhaAddress);
        else { setError('ABHA created but linking pending. Please retry.'); reset(); }
      }
    } catch (e) {
      setError(e.response?.data?.error || 'OTP verification failed.');
    } finally { setBusy(false); }
  }

  async function handleSelectAccount(account) {
    setBusy(true); setError('');
    try {
      await api.post('/abha/link', { healthIdNumber: account.healthIdNumber, healthId: account.healthId, txnId });
      onLinkedSuccess(account.healthIdNumber, account.healthId);
    } catch (e) {
      setError(e.response?.data?.error || 'Linking failed.');
    } finally { setBusy(false); }
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // FLOW: Link existing ABHA by 14-digit number
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

  // Step 0: user enters ABHA number -> NHA sends OTP to registered mobile
  async function handleLinkExistingRequestOtp() {
    const clean = abhaInput.replace(/\D/g, '');
    if (clean.length !== 14) { setError('Enter your complete 14-digit ABHA number'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/link-existing/request-otp', { abhaNumber: formatAbhaNumber(clean) });
      setTxnId(r.data.txnId);
      setStep(1);
    } catch (e) {
      const status = e.response?.status;
      if (status === 404) setError('ABHA number not found. Please check and retry.');
      else setError(e.response?.data?.error || 'Could not reach ABHA service. Please try again.');
    } finally { setBusy(false); }
  }

  // Step 1: user enters OTP -> verify with NHA -> link to account
  async function handleLinkExistingVerifyOtp() {
    if (!/^\d{6}$/.test(otp)) { setError('Enter the 6-digit OTP'); return; }
    setBusy(true); setError('');
    try {
      const r = await api.post('/abha/link-existing/verify-otp', { txnId, otp });
      onLinkedSuccess(r.data.abhaNumber, r.data.abhaAddress);
    } catch (e) {
      setError(e.response?.data?.error || e.response?.data?.message || 'OTP verification failed. Please retry.');
    } finally { setBusy(false); }
  }

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (loading) return null;

  return (
    <Card variant="outlined" sx={{ mb: 2, borderColor: status?.linked ? '#b7ebc7' : '#e3e8f0' }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>

        {/* Header row */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LinkIcon sx={{ color: '#1565c0', fontSize: 20 }} />
            <Typography variant="subtitle2" fontWeight={700}>ABHA Health Account</Typography>
            {status?.linked && <Chip label="Linked" size="small" color="success" sx={{ height: 20, fontSize: 11 }} />}
          </Box>
          <IconButton size="small" onClick={() => setExpanded((e) => !e)}>
            {expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
          </IconButton>
        </Box>

        {/* Linked banner (always visible if linked) */}
        {status?.linked && (
          <Box mt={1}>
            <LinkedBanner
              abhaNumber={status.abhaNumber}
              abhaAddress={status.abhaAddress}
              linkedAt={status.linkedAt}
            />
          </Box>
        )}

        {/* Expandable content */}
        <Collapse in={expanded || (!status?.linked)}>
          <Box mt={1.5}>

            {/* â”€â”€ Flow selector â”€â”€ */}
            {!status?.linked && !flow && (
              <>
                <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                  Link your ABHA (Ayushman Bharat Health Account) to access your health records across hospitals in India.
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button size="small" variant="contained" startIcon={<FingerprintIcon />}
                    onClick={() => { setFlow('aadhaar'); setStep(0); }}
                    sx={{ bgcolor: '#1565c0', fontSize: 12 }}>
                    Create ABHA via Aadhaar
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<LinkIcon />}
                    onClick={() => { setFlow('link-existing'); setStep(0); }}
                    sx={{ fontSize: 12 }}>
                    I have an ABHA number
                  </Button>
                  <Button size="small" variant="text" startIcon={<PhoneAndroidIcon />}
                    onClick={() => { setFlow('create'); setStep(0); }}
                    sx={{ fontSize: 11, color: 'text.secondary' }}>
                    Link via Mobile OTP
                  </Button>
                </Box>
                <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                  Don't have ABHA? Create one using your Aadhaar. You can also skip and link later.
                </Typography>
              </>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {/* FLOW: Create ABHA via Aadhaar OTP (M1 primary â€” CRT_ABHA_101-115) */}
            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {flow === 'aadhaar' && (
              <Box>
                <Stepper activeStep={step} sx={{ mb: 2 }} alternativeLabel>
                  {['Aadhaar & Consent', 'Enter OTP', needsMobileVerify ? 'Mobile Verify' : 'Done'].map((l) => (
                    <Step key={l}><StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: 11 } }}>{l}</StepLabel></Step>
                  ))}
                </Stepper>

                {/* Step 0: Consent + Aadhaar input (CRT_ABHA_102/103) */}
                {step === 0 && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {/* CRT_ABHA_102: Consent */}
                    <Box sx={{ p: 1.5, bgcolor: '#f8faff', borderRadius: 1, border: '1px solid #e3e8f0' }}>
                      <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                        <strong>Consent:</strong> I authorise NHA to use my Aadhaar details to create/retrieve my ABHA
                        (Ayushman Bharat Health Account) and share it with GeoMedico for health records management,
                        in accordance with the Health Data Management Policy.
                      </Typography>
                      <FormControlLabel
                        control={<Checkbox size="small" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} />}
                        label={<Typography variant="caption">I agree to the above consent</Typography>}
                      />
                    </Box>
                    {/* CRT_ABHA_103: Aadhaar input */}
                    <TextField
                      label="Aadhaar Number" size="small"
                      value={aadhaar}
                      onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                      placeholder="12-digit Aadhaar number"
                      inputProps={{ maxLength: 12, inputMode: 'numeric' }}
                      helperText={
                        aadhaar.length > 0 && aadhaar.length < 12
                          ? 'Aadhaar must be exactly 12 digits'
                          : 'OTP will be sent to your Aadhaar-registered mobile'
                      }
                      error={aadhaar.length > 0 && aadhaar.length < 12}
                    />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="contained" onClick={handleAadhaarRequestOtp}
                        disabled={busy || !consentGiven || aadhaar.length !== 12}>
                        {busy ? <CircularProgress size={16} /> : 'Send OTP'}
                      </Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}

                {/* Step 1: Aadhaar OTP entry (CRT_ABHA_104/105/106) */}
                {step === 1 && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      OTP sent to mobile linked with Aadhaar â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢{aadhaar.slice(-4)}
                    </Typography>
                    <TextField
                      label="6-digit OTP" size="small" value={aadhaarOtp}
                      inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                      onChange={(e) => setAadhaarOtp(e.target.value.replace(/\D/g, ''))}
                      autoFocus
                    />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button size="small" variant="contained" onClick={handleAadhaarEnrol} disabled={busy}>
                        {busy ? <CircularProgress size={16} /> : 'Verify OTP'}
                      </Button>
                      {/* CRT_ABHA_105: Resend OTP */}
                      <Button size="small" variant="outlined" onClick={handleAadhaarResendOtp} disabled={busy}>
                        Resend OTP
                      </Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}

                {/* Step 2: Communication mobile OTP (CRT_ABHA_107/108/114/115) */}
                {step === 2 && needsMobileVerify && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Alert severity="info" sx={{ py: 0.5 }}>
                      Your communication mobile number needs to be verified.
                    </Alert>
                    <TextField
                      label="Communication Mobile" size="small" value={commMobile}
                      inputProps={{ maxLength: 10, inputMode: 'numeric' }}
                      onChange={(e) => setCommMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile"
                      helperText="Enter the mobile number you want as communication number"
                    />
                    {/* OTP entry (shows after Send OTP) */}
                    {aadhaarTxnId && (
                      <TextField
                        label="6-digit OTP" size="small" value={aadhaarOtp}
                        inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                        onChange={(e) => setAadhaarOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="OTP sent to above mobile"
                      />
                    )}
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button size="small" variant="outlined" onClick={handleCheckMobileOtp} disabled={busy}>
                        Send OTP to Mobile
                      </Button>
                      {aadhaarOtp.length === 6 && (
                        <Button size="small" variant="contained" onClick={handleVerifyMobileOtp} disabled={busy}>
                          {busy ? <CircularProgress size={16} /> : 'Verify Mobile OTP'}
                        </Button>
                      )}
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {/* FLOW: Create / Find via mobile OTP (V1 legacy) */}
            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {flow === 'create' && (
              <Box>
                <Stepper activeStep={step} sx={{ mb: 2 }} alternativeLabel>
                  {['Enter Mobile', 'Verify OTP', 'Done'].map((l) => (
                    <Step key={l}><StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: 11 } }}>{l}</StepLabel></Step>
                  ))}
                </Stepper>

                {step === 0 && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <TextField label="Mobile Number" size="small" value={mobile}
                      inputProps={{ maxLength: 10, inputMode: 'numeric' }}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile" helperText="OTP will be sent to this number via NHA" />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="contained" onClick={handleGenerateOtp} disabled={busy}>
                        {busy ? <CircularProgress size={16} /> : 'Send OTP'}
                      </Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}

                {step === 1 && !multiAccounts && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">OTP sent to +91-{mobile}</Typography>
                    <TextField label="6-digit OTP" size="small" value={otp}
                      inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="contained" onClick={handleVerifyOtp} disabled={busy}>
                        {busy ? <CircularProgress size={16} /> : 'Verify & Link'}
                      </Button>
                      <Button size="small" onClick={() => { setStep(0); setOtp(''); setError(''); }}>Resend OTP</Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}

                {step === 2 && multiAccounts && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      Multiple ABHA accounts found. Select yours:
                    </Typography>
                    {multiAccounts.map((a) => (
                      <Box key={a.healthIdNumber} onClick={() => handleSelectAccount(a)}
                        sx={{ p: 1.5, border: '1px solid #e0e0e0', borderRadius: 1, cursor: 'pointer',
                              '&:hover': { bgcolor: '#f5f5f5' } }}>
                        <Typography variant="body2" fontWeight={600}>{a.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{a.healthIdNumber} Â· {a.healthId}</Typography>
                      </Box>
                    ))}
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Button size="small" onClick={reset}>Cancel</Button>
                  </Box>
                )}
              </Box>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {/* FLOW: Link existing ABHA number */}
            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {flow === 'link-existing' && (
              <Box>
                <Stepper activeStep={step} sx={{ mb: 2 }} alternativeLabel>
                  {['Enter ABHA Number', 'Verify OTP', 'Done'].map((l) => (
                    <Step key={l}><StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: 11 } }}>{l}</StepLabel></Step>
                  ))}
                </Stepper>

                {/* Step 0: Enter ABHA number */}
                {step === 0 && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <TextField label="ABHA Number" size="small"
                      value={abhaInput}
                      onChange={(e) => setAbhaInput(formatAbhaNumber(e.target.value))}
                      placeholder="XX-XXXX-XXXX-XXXX"
                      inputProps={{ maxLength: 17 }}
                      helperText="14-digit ABHA number from your health card or ABHA app" />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="contained" onClick={handleLinkExistingRequestOtp} disabled={busy}>
                        {busy ? <CircularProgress size={16} /> : 'Send OTP'}
                      </Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      An OTP will be sent to the mobile number registered with your ABHA.
                    </Typography>
                  </Box>
                )}

                {/* Step 1: Verify OTP */}
                {step === 1 && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      OTP sent to the mobile registered with ABHA {abhaInput}
                    </Typography>
                    <TextField label="6-digit OTP" size="small" value={otp}
                      inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      autoFocus />
                    {error && <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert>}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="contained" onClick={handleLinkExistingVerifyOtp} disabled={busy}>
                        {busy ? <CircularProgress size={16} /> : 'Verify & Link'}
                      </Button>
                      <Button size="small" variant="outlined"
                        onClick={() => { setOtp(''); setError(''); handleLinkExistingRequestOtp(); }}
                        disabled={busy}>Resend OTP</Button>
                      <Button size="small" onClick={reset}>Cancel</Button>
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {/* CRT_ABHA_112: ABHA Card display (shown after Aadhaar enrollment) */}
            {abhaCard && (
              <Box mt={2}>
                <Divider sx={{ mb: 1.5 }} />
                <Typography variant="caption" fontWeight={600} display="block" mb={1}>
                  <CreditCardIcon sx={{ fontSize: 14, mr: 0.5, verticalAlign: 'middle' }} />
                  Your ABHA Card
                </Typography>
                <Box component="img" src={abhaCard} alt="ABHA Card"
                  sx={{ width: '100%', maxWidth: 400, borderRadius: 1, border: '1px solid #e0e0e0' }} />
                <Button size="small" variant="outlined" sx={{ mt: 1, fontSize: 11 }}
                  href={abhaCard} download="ABHA_Card.png">
                  Download Card
                </Button>
              </Box>
            )}

          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
}
