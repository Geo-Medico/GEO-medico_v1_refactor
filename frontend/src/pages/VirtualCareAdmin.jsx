import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Paper, Tabs, Tab, Button, Grid, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Table, TableHead, TableRow, TableCell, TableBody, IconButton, Stack,
  CircularProgress, Alert, Select, FormControl, InputLabel, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const TEAL = '#00796B';
const NAVY = '#1A2332';

const CARE_TYPES = [
  'diabetes','cardio','mental_health','maternal','oncology',
  'respiratory','ortho','paediatric','general',
];

export default function VirtualCareAdmin() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [tab, setTab] = useState(0);

  // data
  const [homes, setHomes]         = useState([]);
  const [templates, setTemplates] = useState([]);
  const [centers, setCenters]     = useState([]);
  const [homeRegs, setHomeRegs]   = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  // dialogs
  const [homeDialog, setHomeDialog]   = useState({ open: false, data: {} });
  const [tplDialog,  setTplDialog]    = useState({ open: false, data: {} });
  const [ctrDialog,  setCtrDialog]    = useState({ open: false, data: {} });
  const [assignDialog, setAssignDialog] = useState({ open: false, userId: null, data: {} });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [h, t, c, hr, prov] = await Promise.all([
        api.get('/virtual-care/homes'),
        api.get('/virtual-care/templates'),
        api.get('/virtual-care/centers'),
        api.get('/virtual-care/home-registrations'),
        api.get('/providers'),
      ]);
      setHomes(h.data);
      setTemplates(t.data);
      setCenters(c.data);
      setHomeRegs(hr.data);
      setProviders(prov.data);
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Virtual Homes ──────────────────────────────────────────────────────────
  const saveHome = async () => {
    const { id, ...body } = homeDialog.data;
    try {
      id ? await api.put(`/virtual-care/homes/${id}`, body)
         : await api.post('/virtual-care/homes', body);
      setHomeDialog({ open: false, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Save failed'); }
  };

  // ── Templates ─────────────────────────────────────────────────────────────
  const saveTpl = async () => {
    try {
      await api.post('/virtual-care/templates', tplDialog.data);
      setTplDialog({ open: false, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Save failed'); }
  };

  // ── Centers ───────────────────────────────────────────────────────────────
  const saveCtr = async () => {
    try {
      await api.post('/virtual-care/centers', ctrDialog.data);
      setCtrDialog({ open: false, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Save failed'); }
  };

  // ── Assign home reg ───────────────────────────────────────────────────────
  const saveAssign = async () => {
    try {
      await api.put(`/virtual-care/home-registrations/${assignDialog.userId}/assign`, assignDialog.data);
      setAssignDialog({ open: false, userId: null, data: {} });
      load();
    } catch (e) { setError(e?.response?.data?.error || 'Assign failed'); }
  };

  const tabPanels = ['Virtual Homes', 'Care Templates', 'Care Centers', 'Home Registrations'];

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} mb={3}>
        <HomeWorkIcon sx={{ fontSize: 32, color: TEAL }} />
        <Typography variant="h5" fontWeight={800} sx={{ color: NAVY }}>
          Virtual Care Administration
        </Typography>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <CircularProgress sx={{ display: 'block', mx: 'auto', mb: 2 }} />}

      <Paper sx={{ borderRadius: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '1px solid #E8ECF0', px: 2 }}>
          {tabPanels.map((t, i) => <Tab key={i} label={t} />)}
        </Tabs>

        {/* ── VIRTUAL HOMES ── */}
        {tab === 0 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Virtual Homes</Typography>
              <Button variant="contained" startIcon={<AddIcon />}
                sx={{ bgcolor: TEAL }} onClick={() => setHomeDialog({ open: true, data: {} })}>
                Add Home
              </Button>
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Name','City','State','Phone','Centers','Actions'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {homes.map(h => (
                  <TableRow key={h.id} hover>
                    <TableCell><Typography fontWeight={600}>{h.name}</Typography></TableCell>
                    <TableCell>{h.city || '—'}</TableCell>
                    <TableCell>{h.state || '—'}</TableCell>
                    <TableCell>{h.phone || '—'}</TableCell>
                    <TableCell><Chip label={h.center_count} size="small" color="primary" /></TableCell>
                    <TableCell>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => setHomeDialog({ open: true, data: h })}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {!homes.length && (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ color: '#999', py: 3 }}>No virtual homes yet</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        )}

        {/* ── CARE TEMPLATES ── */}
        {tab === 1 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Care Templates</Typography>
              {user?.role === 'admin' && (
                <Button variant="contained" startIcon={<AddIcon />}
                  sx={{ bgcolor: TEAL }} onClick={() => setTplDialog({ open: true, data: {} })}>
                  New Template
                </Button>
              )}
            </Stack>
            <Grid container spacing={2}>
              {templates.map(t => (
                <Grid item xs={12} sm={6} md={4} key={t.id}>
                  <Paper elevation={0} sx={{ p: 2, borderRadius: 2,
                    border: '2px solid', borderColor: t.color || TEAL,
                    transition: '0.2s', '&:hover': { boxShadow: 4 } }}>
                    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                      <MedicalServicesIcon sx={{ color: t.color || TEAL }} />
                      <Typography fontWeight={700} fontSize="0.95rem">{t.name}</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary" mb={1.5}>
                      {t.description}
                    </Typography>
                    <Chip label={t.care_type} size="small"
                      sx={{ bgcolor: `${t.color || TEAL}22`, color: t.color || TEAL, fontWeight: 600 }} />
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* ── CARE CENTERS ── */}
        {tab === 2 && (
          <Box sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={700}>Virtual Care Centers</Typography>
              <Button variant="contained" startIcon={<AddIcon />}
                sx={{ bgcolor: TEAL }} onClick={() => setCtrDialog({ open: true, data: {} })}>
                Create Center
              </Button>
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Name','Type','Virtual Home','Members','Patients','Actions'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {centers.map(c => (
                  <TableRow key={c.id} hover>
                    <TableCell><Typography fontWeight={600}>{c.name}</Typography></TableCell>
                    <TableCell>
                      <Chip label={c.care_type || c.template_name || '—'} size="small"
                        sx={{ bgcolor: `${c.color || TEAL}22`, color: c.color || TEAL }} />
                    </TableCell>
                    <TableCell>{c.virtual_home_name || '—'}</TableCell>
                    <TableCell><Chip label={c.member_count}  size="small" /></TableCell>
                    <TableCell><Chip label={c.patient_count} size="small" color="secondary" /></TableCell>
                    <TableCell>
                      <Tooltip title="Open Dashboard">
                        <IconButton size="small"
                          onClick={() => navigate(`/virtual-care/center/${c.id}`)}>
                          <OpenInNewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {!centers.length && (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ color: '#999', py: 3 }}>No care centers yet</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        )}

        {/* ── HOME REGISTRATIONS ── */}
        {tab === 3 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Home Registrations (Pending Assignment)</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Patient','Email','Phone','City','Conditions','Assigned Home','Action'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {homeRegs.map(r => (
                  <TableRow key={r.id} hover>
                    <TableCell>{r.first_name} {r.last_name}</TableCell>
                    <TableCell>{r.email}</TableCell>
                    <TableCell>{r.phone || '—'}</TableCell>
                    <TableCell>{r.city || '—'}</TableCell>
                    <TableCell>
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {(r.primary_conditions || []).map(c => (
                          <Chip key={c} label={c} size="small" variant="outlined" color="warning" />
                        ))}
                      </Stack>
                    </TableCell>
                    <TableCell>{r.assigned_home_name || <Chip label="Unassigned" size="small" color="error" />}</TableCell>
                    <TableCell>
                      <Tooltip title="Assign Virtual Home / Care">
                        <IconButton size="small"
                          onClick={() => setAssignDialog({ open: true, userId: r.user_id,
                            data: { assigned_virtual_home_id: r.assigned_virtual_home_id,
                                   assigned_virtual_care_id: r.assigned_virtual_care_id } })}>
                          <AssignmentIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {!homeRegs.length && (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ color: '#999', py: 3 }}>No home registrations</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        )}
      </Paper>

      {/* ── Dialog: Add / Edit Virtual Home ── */}
      <Dialog open={homeDialog.open} onClose={() => setHomeDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>{homeDialog.data.id ? 'Edit' : 'Add'} Virtual Home</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField autoFocus label="Name *" value={homeDialog.data.name || ''} fullWidth
            onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, name: e.target.value } }))} />
          <TextField label="Description" value={homeDialog.data.description || ''} fullWidth multiline rows={2}
            onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, description: e.target.value } }))} />
          <TextField label="Address" value={homeDialog.data.address || ''} fullWidth
            onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, address: e.target.value } }))} />
          <Stack direction="row" spacing={1}>
            <TextField label="City" value={homeDialog.data.city || ''} fullWidth
              onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, city: e.target.value } }))} />
            <TextField label="State" value={homeDialog.data.state || ''} fullWidth
              onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, state: e.target.value } }))} />
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField label="Phone" value={homeDialog.data.phone || ''} fullWidth
              onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, phone: e.target.value } }))} />
            <TextField label="Email" value={homeDialog.data.email || ''} fullWidth
              onChange={e => setHomeDialog(d => ({ ...d, data: { ...d.data, email: e.target.value } }))} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHomeDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={saveHome}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: New Template ── */}
      <Dialog open={tplDialog.open} onClose={() => setTplDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>New Care Template</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField autoFocus label="Name *" value={tplDialog.data.name || ''} fullWidth
            onChange={e => setTplDialog(d => ({ ...d, data: { ...d.data, name: e.target.value } }))} />
          <TextField label="Description" value={tplDialog.data.description || ''} fullWidth multiline rows={2}
            onChange={e => setTplDialog(d => ({ ...d, data: { ...d.data, description: e.target.value } }))} />
          <FormControl fullWidth>
            <InputLabel>Care Type *</InputLabel>
            <Select label="Care Type *" value={tplDialog.data.care_type || ''}
              onChange={e => setTplDialog(d => ({ ...d, data: { ...d.data, care_type: e.target.value } }))}>
              {CARE_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Color (hex)" value={tplDialog.data.color || '#00796B'} fullWidth
            onChange={e => setTplDialog(d => ({ ...d, data: { ...d.data, color: e.target.value } }))} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTplDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={saveTpl}>Create</Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Create Center ── */}
      <Dialog open={ctrDialog.open} onClose={() => setCtrDialog({ open: false, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Create Virtual Care Center</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField autoFocus label="Center Name *" value={ctrDialog.data.name || ''} fullWidth
            onChange={e => setCtrDialog(d => ({ ...d, data: { ...d.data, name: e.target.value } }))} />
          <TextField label="Description" value={ctrDialog.data.description || ''} fullWidth multiline rows={2}
            onChange={e => setCtrDialog(d => ({ ...d, data: { ...d.data, description: e.target.value } }))} />
          <FormControl fullWidth>
            <InputLabel>Virtual Home *</InputLabel>
            <Select label="Virtual Home *" value={ctrDialog.data.virtual_home_id || ''}
              onChange={e => setCtrDialog(d => ({ ...d, data: { ...d.data, virtual_home_id: e.target.value } }))}>
              {homes.map(h => <MenuItem key={h.id} value={h.id}>{h.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Care Template</InputLabel>
            <Select label="Care Template" value={ctrDialog.data.template_id || ''}
              onChange={e => setCtrDialog(d => ({ ...d, data: { ...d.data, template_id: e.target.value } }))}>
              {templates.map(t => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCtrDialog({ open: false, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={saveCtr}>Create</Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Assign Home / Care ── */}
      <Dialog open={assignDialog.open} onClose={() => setAssignDialog({ open: false, userId: null, data: {} })} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Assign Virtual Home & Care</DialogTitle>
        <DialogContent sx={{ pt: '16px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <FormControl fullWidth>
            <InputLabel>Virtual Home</InputLabel>
            <Select autoFocus label="Virtual Home" value={assignDialog.data.assigned_virtual_home_id || ''}
              onChange={e => setAssignDialog(d => ({ ...d, data: { ...d.data, assigned_virtual_home_id: e.target.value } }))}>
              {homes.map(h => <MenuItem key={h.id} value={h.id}>{h.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Virtual Care Center</InputLabel>
            <Select label="Virtual Care Center" value={assignDialog.data.assigned_virtual_care_id || ''}
              onChange={e => setAssignDialog(d => ({ ...d, data: { ...d.data, assigned_virtual_care_id: e.target.value } }))}>
              {centers.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog({ open: false, userId: null, data: {} })}>Cancel</Button>
          <Button variant="contained" sx={{ bgcolor: TEAL }} onClick={saveAssign}>Assign</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
