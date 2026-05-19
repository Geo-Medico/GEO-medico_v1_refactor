import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  RefreshControl, ActivityIndicator, TouchableOpacity, Alert,
  Modal, ScrollView, KeyboardAvoidingView, Platform, Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAshaUsers, addAshaWorker, AshaUser, AddAshaInput } from '../../api/asha';

const GREEN  = '#2e7d32';
const LGREEN = '#e8f5e9';

// ── Chhattisgarh districts ───────────────────────────────────────────────────
const CG_DISTRICTS = [
  'Balod','Baloda Bazar','Balrampur','Bastar','Bemetara','Bijapur',
  'Bilaspur','Dantewada','Dhamtari','Durg','Gariaband',
  'Gaurela-Pendra-Marwahi','Janjgir-Champa','Jashpur','Kabirdham','Kanker',
  'Kondagaon','Korba','Koriya','Mahasamund','Mungeli','Narayanpur',
  'Raigarh','Raipur','Rajnandgaon','Sakti','Sarangarh-Bilaigarh',
  'Sukma','Surajpur','Surguja',
];

const ALL_STATES = [
  'Chhattisgarh','Madhya Pradesh','Odisha','Maharashtra','Jharkhand','Uttar Pradesh',
];

// ── Dropdown picker ───────────────────────────────────────────────────────────
interface DropdownProps {
  label: string; value: string; placeholder: string; required?: boolean;
  options: string[]; onSelect: (v: string) => void; error?: string;
}

function Dropdown({ label, value, placeholder, required, options, onSelect, error }: DropdownProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Text style={styles.fieldLabel}>{label}{required ? ' *' : ''}</Text>
      <TouchableOpacity style={[styles.dropdownBtn, error && styles.inputError]} onPress={() => setOpen(true)}>
        <Text style={[styles.dropdownText, !value && { color: '#aaa' }]}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={16} color="#aaa" />
      </TouchableOpacity>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.pickerOverlay} onPress={() => setOpen(false)}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>{label}</Text>
            <FlatList
              data={options.length ? options : ['No options available']}
              keyExtractor={i => i}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.pickerItem, item === value && styles.pickerItemActive]}
                  onPress={() => { if (options.length) { onSelect(item); setOpen(false); } }}
                >
                  <Text style={[styles.pickerItemText, item === value && { color: GREEN, fontWeight: '700' }]}>{item}</Text>
                  {item === value ? <Ionicons name="checkmark" size={18} color={GREEN} /> : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// ── Add ASHA Didi Modal ───────────────────────────────────────────────────────
const DEFAULT_FORM: AddAshaInput = {
  name: '', email: '', phone: '', password: 'Asha@123',
  ashaDiaryId: '', village: '', block: '', district: '', state: 'Chhattisgarh',
};

interface AddAshaModalProps { visible: boolean; onClose: () => void; onSaved: () => void; }

function AddAshaModal({ visible, onClose, onSaved }: AddAshaModalProps) {
  const [form, setForm]         = useState<AddAshaInput>(DEFAULT_FORM);
  const [pincode, setPincode]   = useState('');
  const [saving, setSaving]     = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [errors, setErrors]     = useState<Partial<Record<keyof AddAshaInput, string>>>({});

  const set = (k: keyof AddAshaInput, v: string | number | undefined) =>
    setForm(f => ({ ...f, [k]: v }));

  const lookupPincode = async () => {
    if (pincode.length !== 6) { Alert.alert('Invalid Pincode', 'Please enter a 6-digit pincode.'); return; }
    setPincodeLoading(true);
    try {
      const res  = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const json = await res.json();
      if (json?.[0]?.Status === 'Success' && json[0].PostOffice?.length) {
        const po = json[0].PostOffice[0];
        setForm(f => ({ ...f,
          state:    po.State    || f.state,
          district: po.District || f.district,
          block:    po.Taluk    || po.Block || f.block,
          village:  po.Name     || f.village,
        }));
      } else { Alert.alert('Not Found', 'No location found for this pincode.'); }
    } catch { Alert.alert('Error', 'Failed to look up pincode.'); }
    finally { setPincodeLoading(false); }
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim())  e.name  = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password)     e.password = 'Password is required';
    if (!form.district)     e.district = 'District is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await addAshaWorker({ ...form, population: form.population ? Number(form.population) : undefined });
      setForm(DEFAULT_FORM); setPincode(''); setErrors({});
      onSaved();
    } catch (e: any) { Alert.alert('Error', e.message || 'Failed to add ASHA Didi'); }
    finally { setSaving(false); }
  };

  const handleClose = () => { setForm(DEFAULT_FORM); setPincode(''); setErrors({}); onClose(); };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add New ASHA Didi</Text>
          <TouchableOpacity onPress={handleClose} style={styles.modalClose}>
            <Ionicons name="close" size={22} color="#555" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>Full Name *</Text>
          <TextInput style={[styles.input, errors.name && styles.inputError]} placeholder="Enter full name" placeholderTextColor="#bbb" value={form.name} onChangeText={v => set('name', v)} />
          {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}

          <Text style={styles.fieldLabel}>Phone Number</Text>
          <TextInput style={styles.input} placeholder="10-digit mobile number" placeholderTextColor="#bbb" keyboardType="phone-pad" value={form.phone} onChangeText={v => set('phone', v)} />

          <Text style={styles.fieldLabel}>Email Address *</Text>
          <TextInput style={[styles.input, errors.email && styles.inputError]} placeholder="worker@example.com" placeholderTextColor="#bbb" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={v => set('email', v)} />
          {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Password *</Text>
              <TextInput style={[styles.input, errors.password && styles.inputError]} placeholder="Asha@123" placeholderTextColor="#bbb" value={form.password} onChangeText={v => set('password', v)} />
              {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>ASHA Diary ID</Text>
              <TextInput style={styles.input} placeholder="Auto-generated" placeholderTextColor="#bbb" value={form.ashaDiaryId} onChangeText={v => set('ashaDiaryId', v)} />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Population Covered</Text>
          <TextInput style={styles.input} placeholder="Number of people covered" placeholderTextColor="#bbb" keyboardType="numeric" value={form.population?.toString() ?? ''} onChangeText={v => set('population', v ? Number(v) : undefined)} />

          <Text style={styles.sectionDivider}>LOCATION</Text>

          <Text style={styles.fieldLabel}>
            <Ionicons name="location-outline" size={13} color="#888" />{'  Auto-fill from Pincode '}
            <Text style={{ fontWeight: '400', color: '#aaa', fontSize: 12 }}>(optional)</Text>
          </Text>
          <View style={styles.pincodeRow}>
            <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="e.g. 492001" placeholderTextColor="#bbb" keyboardType="numeric" maxLength={6} value={pincode} onChangeText={setPincode} />
            <TouchableOpacity style={[styles.fillBtn, pincodeLoading && { opacity: 0.6 }]} onPress={lookupPincode} disabled={pincodeLoading}>
              {pincodeLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.fillBtnText}>Fill</Text>}
            </TouchableOpacity>
          </View>

          <Dropdown label="State" required value={form.state ?? ''} placeholder="Select state..." options={ALL_STATES} onSelect={v => { set('state', v); set('district', ''); }} />
          <Dropdown label="District" required value={form.district ?? ''} placeholder="Select district..." options={form.state === 'Chhattisgarh' ? CG_DISTRICTS : []} onSelect={v => set('district', v)} error={errors.district} />

          <Text style={styles.fieldLabel}>Block</Text>
          <TextInput style={styles.input} placeholder="Enter block / tehsil (or use pincode above)" placeholderTextColor="#bbb" value={form.block} onChangeText={v => set('block', v)} />

          <Text style={styles.fieldLabel}>Village</Text>
          <TextInput style={styles.input} placeholder="Enter village name" placeholderTextColor="#bbb" value={form.village} onChangeText={v => set('village', v)} />

          <View style={{ height: 16 }} />
        </ScrollView>

        <View style={styles.modalFooter}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color="#fff" /> : <><Ionicons name="person-add" size={16} color="#fff" /><Text style={styles.saveBtnText}>  Add ASHA Didi</Text></>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const MONTHS: Record<number, string> = {
  1:'Jan',2:'Feb',3:'Mar',4:'Apr',5:'May',6:'Jun',
  7:'Jul',8:'Aug',9:'Sep',10:'Oct',11:'Nov',12:'Dec',
};

function phaseLabel(p: number | undefined | null): string {
  if (p === null || p === undefined) return '';
  if (p >= 5) return 'Phase 5 — Complete';
  return `Phase ${p} — In progress`;
}

function joinDateLabel(d: string | undefined | null): string {
  if (!d) return '';
  const dt = new Date(d);
  return `Joined ${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}

export default function AshaAdminManageScreen() {
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workers, setWorkers]       = useState<AshaUser[]>([]);
  const [search, setSearch]         = useState('');
  const [showAdd, setShowAdd]       = useState(false);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getAshaUsers();
      setWorkers(data);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = workers.filter(w =>
    w.name.toLowerCase().includes(search.toLowerCase()) ||
    (w.village || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.district || '').toLowerCase().includes(search.toLowerCase())
  );

  const active   = workers.filter(w => w.isActive !== false).length;
  const total    = workers.length;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      {/* Sub-header */}
      <View style={styles.subHeader}>
        <View>
          <Text style={styles.pageTitle}>Manage ASHA Didis</Text>
          <Text style={styles.pageSub}>{total} enrolled · {active} active</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="person-add" size={16} color="#fff" />
          <Text style={styles.addBtnText}>Add ASHA Didi</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <Ionicons name="search" size={16} color="#aaa" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, village, or district..."
          placeholderTextColor="#aaa"
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#aaa" />
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={GREEN} />}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        ListEmptyComponent={<Text style={styles.empty}>No ASHA workers found</Text>}
        renderItem={({ item: w }) => (
          <View style={styles.card}>
            {/* Card header */}
            <View style={styles.cardHeader}>
              <View style={[styles.avatar, { backgroundColor: w.isActive !== false ? LGREEN : '#f0f0f0' }]}>
                <Text style={[styles.avatarText, { color: w.isActive !== false ? GREEN : '#777' }]}>
                  {w.avatar || w.name[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.workerName}>{w.name}</Text>
                  <View style={[styles.badge, { backgroundColor: w.isActive !== false ? '#e8f5e9' : '#f5f5f5' }]}>
                    <View style={[styles.badgeDot, { backgroundColor: w.isActive !== false ? '#4caf50' : '#bdbdbd' }]} />
                    <Text style={[styles.badgeText, { color: w.isActive !== false ? GREEN : '#777' }]}>
                      {w.isActive !== false ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                {w.ashaDiaryId ? <Text style={styles.diaryId}>{w.ashaDiaryId}</Text> : null}
              </View>
            </View>

            {/* Location + Phone */}
            {(w.village || w.block || w.district) ? (
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={13} color="#888" />
                <Text style={styles.infoText}>
                  {[w.village, w.block, w.district].filter(Boolean).join(', ')}
                </Text>
              </View>
            ) : null}
            {w.phone ? (
              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={13} color="#888" />
                <Text style={styles.infoText}>{w.phone}</Text>
              </View>
            ) : null}

            {/* Stats */}
            <View style={styles.statsRow}>
              <StatPill value={w.stats?.patientsRegistered ?? 0} label="Patients" />
              <StatPill value={w.stats?.homeVisits ?? 0}         label="Visits"   />
              <StatPill value={w.stats?.referrals ?? 0}          label="Referrals"/>
            </View>

            {/* Training + Join date */}
            <View style={styles.footerRow}>
              {w.training != null ? (
                <View style={[styles.trainingBadge, { backgroundColor: w.training.completed ? '#e8f5e9' : '#fff3e0' }]}>
                  <Text style={[styles.trainingText, { color: w.training.completed ? GREEN : '#e65100' }]}>
                    {phaseLabel(w.training.phase)}
                  </Text>
                </View>
              ) : null}
              {w.joinDate ? <Text style={styles.joinDate}>{joinDateLabel(w.joinDate)}</Text> : null}
            </View>
          </View>
        )}
      />

      <AddAshaModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onSaved={() => { setShowAdd(false); load(); Alert.alert('Success', 'ASHA Didi added successfully!'); }}
      />
    </View>
  );
}

function StatPill({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.statPill}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subHeader:    { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee' },
  pageTitle:    { fontSize: 18, fontWeight: '800', color: '#111' },
  pageSub:      { fontSize: 12, color: '#888', marginTop: 2 },
  addBtn:       { flexDirection: 'row', alignItems: 'center', backgroundColor: GREEN, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, gap: 6 },
  addBtnText:   { color: '#fff', fontSize: 13, fontWeight: '600' },
  searchRow:    { flexDirection: 'row', alignItems: 'center', margin: 12, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, elevation: 1 },
  searchInput:  { flex: 1, fontSize: 14, color: '#333', padding: 0 },
  error:        { color: '#c62828', margin: 16, textAlign: 'center' },
  empty:        { textAlign: 'center', color: '#aaa', padding: 40, fontSize: 14 },
  // card
  card:         { backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 2 },
  cardHeader:   { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, gap: 12 },
  avatar:       { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  avatarText:   { fontSize: 18, fontWeight: '700' },
  workerName:   { fontSize: 15, fontWeight: '700', color: '#111' },
  badge:        { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, gap: 4 },
  badgeDot:     { width: 6, height: 6, borderRadius: 3 },
  badgeText:    { fontSize: 11, fontWeight: '600' },
  diaryId:      { fontSize: 12, color: '#888', marginTop: 2 },
  infoRow:      { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 3 },
  infoText:     { fontSize: 13, color: '#666' },
  statsRow:     { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 10, paddingTop: 10, gap: 8 },
  statPill:     { flex: 1, alignItems: 'center' },
  statValue:    { fontSize: 20, fontWeight: '800', color: '#222' },
  statLabel:    { fontSize: 11, color: '#888', marginTop: 1 },
  footerRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  trainingBadge:{ borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  trainingText: { fontSize: 12, fontWeight: '600' },
  joinDate:     { fontSize: 11, color: '#aaa' },
  // modal
  modalHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff' },
  modalTitle:     { fontSize: 18, fontWeight: '800', color: '#111' },
  modalClose:     { padding: 4 },
  modalBody:      { flex: 1, paddingHorizontal: 20, paddingTop: 4, backgroundColor: '#fff' },
  modalFooter:    { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: '#eee', backgroundColor: '#fff' },
  cancelBtn:      { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  cancelBtnText:  { fontSize: 15, fontWeight: '600', color: '#555' },
  saveBtn:        { flex: 2, paddingVertical: 12, borderRadius: 10, backgroundColor: GREEN, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  saveBtnText:    { fontSize: 15, fontWeight: '700', color: '#fff' },
  fieldLabel:     { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 6, marginTop: 14 },
  input:          { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: '#222', backgroundColor: '#fafafa', marginBottom: 2 },
  inputError:     { borderColor: '#e53935' },
  fieldError:     { color: '#e53935', fontSize: 12, marginTop: 3, marginBottom: 2 },
  row2:           { flexDirection: 'row', gap: 12 },
  sectionDivider: { fontSize: 11, fontWeight: '800', color: '#888', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 24, marginBottom: 4, borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 16 },
  pincodeRow:     { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 2 },
  fillBtn:        { backgroundColor: '#546e7a', paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10 },
  fillBtnText:    { color: '#fff', fontWeight: '700', fontSize: 14 },
  dropdownBtn:    { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fafafa', marginBottom: 2 },
  dropdownText:   { fontSize: 14, color: '#222' },
  pickerOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  pickerSheet:    { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '60%', paddingBottom: 24 },
  pickerTitle:    { fontSize: 15, fontWeight: '700', color: '#333', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  pickerItem:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f8f8f8' },
  pickerItemActive: { backgroundColor: '#f1f8e9' },
  pickerItemText: { fontSize: 14, color: '#333' },
});
