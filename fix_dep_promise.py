#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Dashboard.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

# Fix the Promise.allSettled destructuring — add depRes + handle it
OLD_PROMISE = (
    "    const [apptRes, recRes, provRes, billRes, enrRes] = await Promise.allSettled([\n"
    "      api.get('/appointments', { params: { patientId: user?.id } }),\n"
    "      api.get(`/patients/${user?.id}/dependants`),\n"
    "      api.get('/medical-records', { params: { patientId: user?.id } }),\n"
    "      api.get('/providers', { params: { type: 'doctor' } }),\n"
    "      api.get('/billing/transactions', { params: { userId: user?.id } }),\n"
    "      api.get('/care-plans/my/enrollments'),\n"
    "    ]);\n"
    "    if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data?.appointments || []);\n"
    "    if (recRes.status === 'fulfilled') setRecords(recRes.value.data?.records || []);\n"
    "    if (provRes.status === 'fulfilled') setProviders(provRes.value.data?.providers || []);\n"
    "    if (billRes.status === 'fulfilled') setTransactions(billRes.value.data?.transactions || []);\n"
    "    if (enrRes.status === 'fulfilled') setEnrollments(Array.isArray(enrRes.value.data) ? enrRes.value.data : []);"
)

NEW_PROMISE = (
    "    const [apptRes, depRes, recRes, provRes, billRes, enrRes] = await Promise.allSettled([\n"
    "      api.get('/appointments', { params: { patientId: user?.id } }),\n"
    "      api.get(`/patients/${user?.id}/dependants`),\n"
    "      api.get('/medical-records', { params: { patientId: user?.id } }),\n"
    "      api.get('/providers', { params: { type: 'doctor' } }),\n"
    "      api.get('/billing/transactions', { params: { userId: user?.id } }),\n"
    "      api.get('/care-plans/my/enrollments'),\n"
    "    ]);\n"
    "    if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data?.appointments || []);\n"
    "    if (depRes.status === 'fulfilled') setDependants(depRes.value.data?.dependants || []);\n"
    "    if (recRes.status === 'fulfilled') setRecords(recRes.value.data?.records || []);\n"
    "    if (provRes.status === 'fulfilled') setProviders(provRes.value.data?.providers || []);\n"
    "    if (billRes.status === 'fulfilled') setTransactions(billRes.value.data?.transactions || []);\n"
    "    if (enrRes.status === 'fulfilled') setEnrollments(Array.isArray(enrRes.value.data) ? enrRes.value.data : []);"
)

if OLD_PROMISE in src:
    src = src.replace(OLD_PROMISE, NEW_PROMISE, 1)
    print('OK: Promise.allSettled destructuring fixed + setDependants added')
else:
    print('MISS: Promise.allSettled block')

# Also add the CRUD handlers before hasApptOnDay (line 1463 = 2nd occurrence)
# The second occurrence is inside PatientDashboard
CRUD_HANDLERS = """
  // ── Dependants CRUD ─────────────────────────────────────────────────────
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
      // Reload dependants
      const res = await api.get(`/patients/${user?.id}/dependants`);
      setDependants(res.data.dependants || []);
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

# Insert before 2nd hasApptOnDay (inside PatientDashboard)
ANCHOR = "  const hasApptOnDay = (day) =>\n"
# Find second occurrence
first = src.find(ANCHOR)
if first != -1:
    second = src.find(ANCHOR, first + len(ANCHOR))
    if second != -1:
        src = src[:second] + CRUD_HANDLERS + src[second:]
        print('OK: CRUD handlers inserted before 2nd hasApptOnDay')
    else:
        print('MISS: 2nd hasApptOnDay not found')
else:
    print('MISS: hasApptOnDay not found at all')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
print('Done.')
