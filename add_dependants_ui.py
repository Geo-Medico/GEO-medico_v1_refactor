#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Add family member (dependant) Add/Edit/Delete dialog to patient dashboard.
1. Add Select, MenuItem to MUI imports
2. Add EditIcon import
3. Add dependants state + load + CRUD handlers in PatientDashboard
4. Replace static dependants section with real list + dialog
"""

FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# ── 1. Add Select, MenuItem to MUI imports ─────────────────────────────────
OLD_MUI = "  Dialog,\n  DialogTitle,\n  DialogContent,\n  DialogActions,\n} from '@mui/material';"
NEW_MUI = "  Dialog,\n  DialogTitle,\n  DialogContent,\n  DialogActions,\n  Select,\n  MenuItem,\n  FormControl,\n  InputLabel,\n} from '@mui/material';"

if OLD_MUI in src:
    src = src.replace(OLD_MUI, NEW_MUI, 1)
    print('OK: Select/MenuItem/FormControl/InputLabel added')
else:
    print('MISS: MUI imports')

# ── 2. Add DeleteIcon import (likely missing) ───────────────────────────────
OLD_CLOUD = "import CloudUploadIcon from '@mui/icons-material/CloudUpload';"
NEW_CLOUD = (
    "import CloudUploadIcon from '@mui/icons-material/CloudUpload';\n"
    "import EditIcon from '@mui/icons-material/Edit';\n"
    "import DeleteIcon from '@mui/icons-material/Delete';"
)
if OLD_CLOUD in src and 'EditIcon' not in src:
    src = src.replace(OLD_CLOUD, NEW_CLOUD, 1)
    print('OK: EditIcon/DeleteIcon added')
else:
    print('SKIP: EditIcon already present or anchor missing')

# ── 3. Add state + load + CRUD in PatientDashboard ─────────────────────────
# Anchor: after appointments state
OLD_STATE = "  const [appointments, setAppointments] = useState([]);\n  const [selectedCalDay, setSelectedCalDay] = useState(null); // null = show all upcoming\n  const [enrollments, setEnrollments] = useState([]);"

NEW_STATE = (
    "  const [appointments, setAppointments] = useState([]);\n"
    "  const [selectedCalDay, setSelectedCalDay] = useState(null); // null = show all upcoming\n"
    "  const [enrollments, setEnrollments] = useState([]);\n"
    "  // Dependants\n"
    "  const [dependants, setDependants] = useState([]);\n"
    "  const [depDialogOpen, setDepDialogOpen] = useState(false);\n"
    "  const [editingDep, setEditingDep] = useState(null); // null = new\n"
    "  const [depForm, setDepForm] = useState({ name: '', relationship: '', date_of_birth: '', gender: '', blood_group: '', phone: '', email: '', notes: '' });\n"
    "  const [depSaving, setDepSaving] = useState(false);\n"
    "  const [depDeleteId, setDepDeleteId] = useState(null);"
)

idx = src.find('const PatientDashboard')
if idx == -1:
    print('MISS: PatientDashboard not found')
else:
    patch_region = src[idx:]
    if OLD_STATE in patch_region:
        patch_region = patch_region.replace(OLD_STATE, NEW_STATE, 1)
        src = src[:idx] + patch_region
        print('OK: dependants state added')
    else:
        print('MISS: appointments state anchor')

# ── 4. Add loadDependants + CRUD handlers after appointments useEffect ──────
# Anchor: useEffect that loads appointments for patient
OLD_EFFECT_ANCHOR = "    api.get('/appointments', { params: { patientId: user?.id } }),"
# Find the useEffect containing this line and insert after it
# We'll insert after the closing of the PatientDashboard main useEffect
# A safe anchor: the enrollments fetch pattern
OLD_ENROLL = "      api.get('/appointments', { params: { patientId: user?.id } }),\n"

# Let's insert loadDependants after the main fetch useEffect by finding a stable anchor
# We look for a pattern just after the main useEffect closes
CRUD_HANDLERS = """
  // ── Dependants CRUD ─────────────────────────────────────────────────────
  const loadDependants = async () => {
    try {
      const res = await api.get(`/patients/${user?.id}/dependants`);
      setDependants(res.data.dependants || []);
    } catch (_) {}
  };

  const openAddDep = () => {
    setEditingDep(null);
    setDepForm({ name: '', relationship: '', date_of_birth: '', gender: '', blood_group: '', phone: '', email: '', notes: '' });
    setDepDialogOpen(true);
  };

  const openEditDep = (dep) => {
    setEditingDep(dep);
    setDepForm({
      name: dep.name || '',
      relationship: dep.relationship || '',
      date_of_birth: dep.date_of_birth ? dep.date_of_birth.substring(0, 10) : '',
      gender: dep.gender || '',
      blood_group: dep.blood_group || '',
      phone: dep.phone || '',
      email: dep.email || '',
      notes: dep.notes || '',
    });
    setDepDialogOpen(true);
  };

  const saveDep = async () => {
    if (!depForm.name.trim() || !depForm.relationship.trim()) return;
    setDepSaving(true);
    try {
      if (editingDep) {
        await api.put(`/patients/${user?.id}/dependants/${editingDep.id}`, depForm);
      } else {
        await api.post(`/patients/${user?.id}/dependants`, depForm);
      }
      setDepDialogOpen(false);
      await loadDependants();
    } catch (err) {
      console.error('Save dependant failed', err);
    } finally {
      setDepSaving(false);
    }
  };

  const deleteDep = async (depId) => {
    setDepDeleteId(depId);
    try {
      await api.delete(`/patients/${user?.id}/dependants/${depId}`);
      setDependants((prev) => prev.filter((d) => d.id !== depId));
    } catch (err) {
      console.error('Delete dependant failed', err);
    } finally {
      setDepDeleteId(null);
    }
  };

"""

# Find a stable anchor: just before the return ( of PatientDashboard
# We'll insert CRUD_HANDLERS just before "  return (" inside PatientDashboard
# by finding a small section: the hasApptOnDay helper which is unique to PatientDashboard
OLD_HAS_APPT = "  const hasApptOnDay = (day) => appointments.some((a) => {"
if OLD_HAS_APPT in src:
    # Insert CRUD_HANDLERS before hasApptOnDay
    src = src.replace(OLD_HAS_APPT, CRUD_HANDLERS + OLD_HAS_APPT, 1)
    print('OK: dependants CRUD handlers added')
else:
    print('MISS: hasApptOnDay anchor')

# ── 5. Call loadDependants in the main useEffect ────────────────────────────
# Find the main useEffect in PatientDashboard that loads appointments
OLD_LOAD = "      api.get('/appointments', { params: { patientId: user?.id } }),\n"
NEW_LOAD = (
    "      api.get('/appointments', { params: { patientId: user?.id } }),\n"
    "      api.get(`/patients/${user?.id}/dependants`),\n"
)

# Only replace within PatientDashboard context
idx = src.find('const PatientDashboard')
if idx != -1:
    patch_region = src[idx:]
    if OLD_LOAD in patch_region:
        patch_region = patch_region.replace(OLD_LOAD, NEW_LOAD, 1)
        src = src[:idx] + patch_region
        print('OK: loadDependants added to main useEffect fetch')
    else:
        print('MISS: patientId appointments fetch')

# Also capture the dependants from Promise.all results
# Find where appointments are set from Promise.all
OLD_PROMISE_RESULTS = (
    "      const [apptRes, enrollRes] = await Promise.all([\n"
    "        api.get('/appointments', { params: { patientId: user?.id } }),\n"
    "        api.get(`/patients/${user?.id}/dependants`),\n"
)
# Find: setAppointments(apptRes.data...) pattern with enrollRes
# Let's just look for what the Promise.all returns
idx = src.find('const PatientDashboard')
if idx != -1:
    patch_region = src[idx:]
    # find Promise.all destructuring
    import re
    m = re.search(r'const \[(\w+),\s*(\w+)\]\s*=\s*await Promise\.all\(', patch_region)
    if m:
        old_var = m.group(0)
        new_var = old_var.replace(f'const [{m.group(1)}, {m.group(2)}]', f'const [{m.group(1)}, {m.group(2)}, depRes]')
        patch_region = patch_region.replace(old_var, new_var, 1)
        src = src[:idx] + patch_region
        print(f'OK: depRes added to destructuring ({m.group(1)}, {m.group(2)})')
        # Now set dependants from depRes
        enroll_var = m.group(2)
        OLD_ENROLL_SET = f"      setEnrollments({enroll_var}.data"
        if OLD_ENROLL_SET in src[idx:]:
            new_enroll_set = f"      setDependants(depRes.data.dependants || []);\n      setEnrollments({enroll_var}.data"
            new_src_region = src[idx:].replace(OLD_ENROLL_SET, new_enroll_set, 1)
            src = src[:idx] + new_src_region
            print('OK: setDependants added after setEnrollments')
        else:
            print(f'MISS: setEnrollments anchor ({OLD_ENROLL_SET})')
    else:
        print('MISS: Promise.all destructuring')

# ── 6. Replace static dependants section with real list + dialog ────────────
OLD_DEP_SECTION = """          {/* Dependants */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>{t('pt.dash.dependants')}</Typography>
              <Button size="small" endIcon={<PersonAddIcon sx={{ fontSize: 14 }} />} sx={{ textTransform: 'none' }}>
                {t('common.addNew')}
              </Button>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, px: 1.5, borderRadius: 2, bgcolor: 'grey.50' }}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: '#e8eaf6', color: '#3f51b5', fontSize: 14 }}>F</Avatar>
              <Box>
                <Typography variant="body2" fontWeight={600}>{t('pt.dash.familyMembers')}</Typography>
                <Typography variant="caption" color="text.secondary">{t('pt.dash.addDependantsDesc')}</Typography>
              </Box>
            </Box>
          </Paper>"""

NEW_DEP_SECTION = """          {/* Dependants */}
          <Paper sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>{t('pt.dash.dependants')}</Typography>
              <Button size="small" startIcon={<PersonAddIcon sx={{ fontSize: 14 }} />}
                onClick={openAddDep}
                sx={{ textTransform: 'none', bgcolor: 'primary.main', color: 'white', borderRadius: 2, px: 1.5,
                  '&:hover': { bgcolor: 'primary.dark' } }}>
                Add Member
              </Button>
            </Box>

            {dependants.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 2 }}>
                <PeopleIcon sx={{ fontSize: 36, color: 'grey.300', mb: 0.5 }} />
                <Typography variant="body2" color="text.secondary">{t('pt.dash.familyMembers')}</Typography>
                <Typography variant="caption" color="text.secondary">{t('pt.dash.addDependantsDesc')}</Typography>
              </Box>
            ) : (
              <Stack spacing={1}>
                {dependants.map((dep) => (
                  <Box key={dep.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, px: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'grey.200', bgcolor: 'grey.50' }}>
                    <Avatar sx={{ width: 36, height: 36, bgcolor: '#e8eaf6', color: '#3f51b5', fontSize: 13, fontWeight: 700 }}>
                      {dep.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box flex={1} minWidth={0}>
                      <Typography variant="body2" fontWeight={700} noWrap>{dep.name}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {dep.relationship}{dep.gender ? ` · ${dep.gender}` : ''}{dep.blood_group ? ` · ${dep.blood_group}` : ''}
                      </Typography>
                      {dep.phone && (
                        <Typography variant="caption" color="primary" display="block">
                          <PhoneIcon sx={{ fontSize: 10, mr: 0.3, verticalAlign: 'middle' }} />{dep.phone}
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEditDep(dep)} sx={{ color: 'primary.main' }}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Remove">
                        <IconButton size="small"
                          onClick={() => deleteDep(dep.id)}
                          disabled={depDeleteId === dep.id}
                          sx={{ color: 'error.main' }}>
                          {depDeleteId === dep.id ? <CircularProgress size={14} /> : <DeleteIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          {/* Add / Edit Dependant Dialog */}
          <Dialog open={depDialogOpen} onClose={() => setDepDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 700 }}>
              {editingDep ? 'Edit Family Member' : 'Add Family Member'}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField label="Full Name *" value={depForm.name} size="small" fullWidth
                  onChange={(e) => setDepForm((p) => ({ ...p, name: e.target.value }))} />

                <FormControl size="small" fullWidth>
                  <InputLabel>Relationship *</InputLabel>
                  <Select label="Relationship *" value={depForm.relationship}
                    onChange={(e) => setDepForm((p) => ({ ...p, relationship: e.target.value }))}>
                    {['Spouse', 'Child', 'Parent', 'Sibling', 'Guardian', 'Grandparent', 'Other'].map((r) => (
                      <MenuItem key={r} value={r}>{r}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Stack direction="row" spacing={1.5}>
                  <TextField label="Date of Birth" type="date" value={depForm.date_of_birth} size="small" fullWidth
                    InputLabelProps={{ shrink: true }}
                    onChange={(e) => setDepForm((p) => ({ ...p, date_of_birth: e.target.value }))} />

                  <FormControl size="small" fullWidth>
                    <InputLabel>Gender</InputLabel>
                    <Select label="Gender" value={depForm.gender}
                      onChange={(e) => setDepForm((p) => ({ ...p, gender: e.target.value }))}>
                      {['Male', 'Female', 'Other'].map((g) => <MenuItem key={g} value={g}>{g}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Stack>

                <Stack direction="row" spacing={1.5}>
                  <FormControl size="small" fullWidth>
                    <InputLabel>Blood Group</InputLabel>
                    <Select label="Blood Group" value={depForm.blood_group}
                      onChange={(e) => setDepForm((p) => ({ ...p, blood_group: e.target.value }))}>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <MenuItem key={bg} value={bg}>{bg}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField label="Phone / Contact" value={depForm.phone} size="small" fullWidth
                    onChange={(e) => setDepForm((p) => ({ ...p, phone: e.target.value }))} />
                </Stack>

                <TextField label="Email (optional)" value={depForm.email} size="small" fullWidth
                  onChange={(e) => setDepForm((p) => ({ ...p, email: e.target.value }))} />

                <TextField label="Notes (allergies, conditions…)" value={depForm.notes}
                  size="small" fullWidth multiline rows={2}
                  onChange={(e) => setDepForm((p) => ({ ...p, notes: e.target.value }))} />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => setDepDialogOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
              <Button variant="contained" onClick={saveDep} disabled={depSaving || !depForm.name.trim() || !depForm.relationship.trim()}
                sx={{ textTransform: 'none', borderRadius: 2 }}>
                {depSaving ? <CircularProgress size={16} sx={{ color: 'white' }} /> : (editingDep ? 'Save Changes' : 'Add Member')}
              </Button>
            </DialogActions>
          </Dialog>"""

if OLD_DEP_SECTION in src:
    src = src.replace(OLD_DEP_SECTION, NEW_DEP_SECTION, 1)
    print('OK: dependants section replaced')
else:
    print('MISS: dependants section')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('\nDone.')
