import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Paper, Tabs, Tab, Button, Grid, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Table, TableHead, TableRow, TableCell, TableBody, IconButton, Stack,
  CircularProgress, Alert, Select, FormControl, InputLabel, Tooltip,
  Divider, Avatar,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import VideocamIcon from '@mui/icons-material/Videocam';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import SendIcon from '@mui/icons-material/Send';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const TEAL = '#00796B';
const NAVY = '#1A2332';

const MEMBER_ROLES = ['lead_doctor','member','support'];
const PRIORITIES    = ['routine','urgent','emergency'];

export default function VirtualCareCenter() {
  const { id }      = useParams();
  const { user }    = useAuth();
  const navigate    = useNavigate();
  const [tab, setTab] = useState(0);

  const [center,    setCenter]    = useState(null);
  const [providers, setProviders] = useState([]);
  const [allCenters, setAllCenters] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // dialogs
  const [memberDialog,   setMemberDialog]   = useState({ open: false, data: {} });
  const [enrollDialog,   setEnrollDialog]   = useState({ open: false, data: {} });
  const [referralDialog, setReferralDialog] = useState({ open: false, data: {} });
  const [patients,       setPatients]       = useState([]);  // all platform patients for search

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, pRes, ctrRes] = await Promise.all([
        api.get(`/virtual-care/centers/${id}`),
        api.get('/providers'),
        api.get('/virtual-care/centers'),
      ]);
      setCenter(cRes.data);
      setProviders(pRes.data);
      setAllCenters(ctrRes.data.filter(c => String(c.id) !== String(id)));
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load center');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // load patients list for enroll dialog
  useEffect(() => {
    api.get('/users?role=patient').then(r => setPatients(r.data || [])).catch(() => {});
  }, []);

  const isAdmin = ['admin','virtualcare_admin','virtualhome_admin'].includes(user?.role);

  // ── Add member ────────────────────────────────────────────────────────────
  const addMember = async () => {
    try {
      await api.post(`/virtual-care/centers/${id}/members`, memberDialog.data);
      setMemberDialog({ open: false, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  const removeMember = async (memberId) => {
    try {
      await api.delete(`/virtual-care/centers/${id}/members/${memberId}`);
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  // ── Enroll patient ────────────────────────────────────────────────────────
  const enrollPatient = async () => {
    try {
      await api.post(`/virtual-care/centers/${id}/enroll`, enrollDialog.data);
      setEnrollDialog({ open: false, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  const dischargePatient = async (patientId) => {
    try {
      await api.post(`/virtual-care/centers/${id}/discharge-patient`, { patient_id: patientId });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  // ── Referral ──────────────────────────────────────────────────────────────
  const sendReferral = async () => {
    try {
      await api.post('/virtual-care/referrals', referralDialog.data);
      setReferralDialog({ open: false, data: {} });
      alert('Referral sent');
    } catch (e) { setError(e?.response?.data?.error || 'Failed'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;
  if (!center)  return <Box sx={{ p: 4 }}><Alert severity="error">{error || 'Center not found'}</Alert></Box>;

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}

      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} mb={3}>
        <IconButton onClick={() => navigate(-1)}><ArrowBackIcon /></IconButton>
        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: center.color || TEAL,
          display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <VideocamIcon sx={{ color: '#fff' }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight={800} sx={{ color: NAVY }}>{center.name}</Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip label={center.care_type || center.template_name || 'General'} size="small"
              sx={{ bgcolor: `${center.color || TEAL}22`, color: center.color || TEAL, fontWeight: 600 }} />
            <Typography variant="body2" color="text.secondary">{center.virtual_home_name}</Typography>
          </Stack>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        {/* Stats */}
        <Paper elevation={0} sx={{ px: 3, py: 1.5, borderRadius: 2, border: '1px solid #E8ECF0', textAlign: 'center' }}>
          <Typography variant="h5" fontWeight={800} color={TEAL}>{center.members?.length || 0}</Typography>
          <Typography variant="caption" color="text.secondary">Members</Typography>
        </Paper>
        <Paper elevation={0} sx={{ px: 3, py: 1.5, borderRadius: 2, border: '1px solid #E8ECF0', textAlign: 'center' }}>
          <Typography variant="h5" fontWeight={800} color={TEAL}>{center.patients?.length || 0}</Typography>
          <Typography variant="caption" color="text.secondary">Patients</Typography>
        </Paper>
      </Stack>

      {center.description && (
        <Typography variant="body1" color="text.secondary" mb={3}>{center.description}</Typography>
      )}

      <Paper sx={{ borderRadius: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '1px solid #E8ECF0', px: 2 }}>
          <Tab label="Team Members" />
          <Tab label="Enrolled Patients" />
          <Tab label="Referrals" />
        </Tabs>

        {/* ── MEMBERS ── */}
        {tab === 0 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Care Team</Typography>
              {isAdmin && (
                <Button variant="contained" startIcon={<AddIcon />} sx={{ bgcolor: TEAL }}
                  onClick={() => setMemberDialog({ open: true, data: {} })}>
                  Add Member
                </Button>
              )}
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Name','Type','Specialization','Email','Role','Actions'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {(center.members || []).map(m => (
                  <TableRow key={m.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, bgcolor: TEAL, fontSize: '0.75rem' }}>
                          {(m.provider_name || '?')[0]}
                        </Avatar>
                        <Typography fontWeight={600}>{m.provider_name}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell><Chip label={m.provider_type} size="small" /></TableCell>
                    <TableCell>{m.specialization || '—'}</TableCell>
                    <TableCell>{m.provider_email || '—'}</TableCell>
                    <TableCell>
                      <Chip label={m.member_role}
                        color={m.member_role === 'lead_doctor' ? 'success' : 'default'} size="small" />
                    </TableCell>
                    <TableCell>
                      {isAdmin && (
                        <Tooltip title="Remove">
                          <IconButton size="small" color="error" onClick={() => removeMember(m.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!(center.members || []).length && (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 3, color: '#999' }}>
                    No members. Add doctors, nurses, labs or pharmacies.
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        )}

        {/* ── PATIENTS ── */}
        {tab === 1 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Enrolled Patients</Typography>
              {isAdmin && (
                <Button variant="contained" startIcon={<PersonAddIcon />} sx={{ bgcolor: TEAL }}
                  onClick={() => setEnrollDialog({ open: true, data: {} })}>
                  Enroll Patient
                </Button>
              )}
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Patient','Email','Phone','City','Conditions','Enrolled','Actions'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {(center.patients || []).map(p => (
                  <TableRow key={p.patient_id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, bgcolor: '#1565C0', fontSize: '0.75rem' }}>
                          {(p.first_name || '?')[0]}
                        </Avatar>
                        <Typography fontWeight={600}>{p.first_name} {p.last_name}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{p.email}</TableCell>
                    <TableCell>{p.phone || '—'}</TableCell>
                    <TableCell>{p.city || '—'}</TableCell>
                    <TableCell>
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {(p.primary_conditions || []).slice(0,3).map(c => (
                          <Chip key={c} label={c} size="small" variant="outlined" />
                        ))}
                      </Stack>
                    </TableCell>
                    <TableCell>{new Date(p.enrolled_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Refer patient">
                          <IconButton size="small"
                            onClick={() => setReferralDialog({ open: true, data: { patient_id: p.patient_id } })}>
                            <SendIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {isAdmin && (
                          <Tooltip title="Discharge from center">
                            <IconButton size="small" color="error" onClick={() => dischargePatient(p.patient_id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {!(center.patients || []).length && (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 3, color: '#999' }}>
                    No patients enrolled yet.
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        )}

        {/* ── REFERRALS ── */}
        {tab === 2 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Send Referral</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Refer a patient from this care center to another hospital, doctor, or virtual care center.
            </Typography>
            <Button variant="contained" startIcon={<SendIcon />} sx={{ bgcolor: TEAL }}
              onClick={() => setReferralDialog({ open: true, data: {} })}>
              Create Referral
            </Button>
          </Box>
        )}
      </Paper>

      {/* ── Dialog: Add Member ── */}
      <Dialog open={memberDialog.open} onClose={() => setMemberDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Add Team Member</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <FormControl fullWidth>
            <InputLabel>Provider *</InputLabel>
            <Select autoFocus label="Provider *" value={memberDialog.data.provider_id || ''}
              onChange={e => setMemberDialog(d => ({ ...d, data: { ...d.data, provider_id: e.target.value } }))}>
              {providers.map(p => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} — {p.type}{p.specialization ? ` (${p.specialization})` : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Role in Care</InputLabel>
            <Select label="Role in Care" value={memberDialog.data.member_role || 'member'}
              onChange={e => setMemberDialog(d => ({ ...d, data: { ...d.data, member_role: e.target.value } }))}>
              {MEMBER_ROLES.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMemberDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={addMember}>Add</Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Enroll Patient ── */}
      <Dialog open={enrollDialog.open} onClose={() => setEnrollDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Enroll Patient</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField autoFocus label="Patient ID" type="number" fullWidth
            helperText="Enter the patient's user ID"
            value={enrollDialog.data.patient_id || ''}
            onChange={e => setEnrollDialog(d => ({ ...d, data: { ...d.data, patient_id: e.target.value } }))} />
          <TextField label="Notes" fullWidth multiline rows={2}
            value={enrollDialog.data.notes || ''}
            onChange={e => setEnrollDialog(d => ({ ...d, data: { ...d.data, notes: e.target.value } }))} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEnrollDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={enrollPatient}>Enroll</Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Referral ── */}
      <Dialog open={referralDialog.open} onClose={() => setReferralDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Send Referral</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField autoFocus label="Patient ID *" type="number" fullWidth
            value={referralDialog.data.patient_id || ''}
            onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, patient_id: e.target.value } }))} />
          <FormControl fullWidth>
            <InputLabel>Refer to Provider (by ID)</InputLabel>
            <Select label="Refer to Provider (by ID)" value={referralDialog.data.to_provider_id || ''}
              onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, to_provider_id: e.target.value, to_virtual_care_id: '' } }))}>
              {providers.filter(p => p.type === 'hospital' || p.type === 'doctor').map(p => (
                <MenuItem key={p.id} value={p.id}>{p.name} ({p.type})</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="caption" color="text.secondary" sx={{ mx: 1 }}>— or —</Typography>
          <FormControl fullWidth>
            <InputLabel>Refer to Virtual Care Center</InputLabel>
            <Select label="Refer to Virtual Care Center" value={referralDialog.data.to_virtual_care_id || ''}
              onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, to_virtual_care_id: e.target.value, to_provider_id: '' } }))}>
              {allCenters.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Reason *" fullWidth multiline rows={2}
            value={referralDialog.data.referral_reason || ''}
            onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, referral_reason: e.target.value } }))} />
          <TextField label="Clinical Notes" fullWidth multiline rows={2}
            value={referralDialog.data.clinical_notes || ''}
            onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, clinical_notes: e.target.value } }))} />
          <FormControl fullWidth>
            <InputLabel>Priority</InputLabel>
            <Select label="Priority" value={referralDialog.data.priority || 'routine'}
              onChange={e => setReferralDialog(d => ({ ...d, data: { ...d.data, priority: e.target.value } }))}>
              {PRIORITIES.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReferralDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={sendReferral}>Send Referral</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
