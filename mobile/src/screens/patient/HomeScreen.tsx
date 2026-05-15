import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Linking, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getMyProfile, getMyAppointments, getMyPrescriptions,
  PatientProfile, Appointment, Prescription,
} from '../../api/patients';

const PURPLE = '#6a0dad';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function fmtDate(raw?: string) {
  if (!raw) return '';
  const parts = raw.split('T')[0].split('-').map(Number);
  return `${String(parts[2]).padStart(2,'0')} ${MONTHS[parts[1]-1]} ${parts[0]}`;
}

function timeFromDate(raw?: string) {
  if (!raw) return '';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

const STATUS_COLOR: Record<string, string> = {
  pending: '#f57c00', confirmed: '#2e7d32', completed: '#1565c0',
  cancelled: '#c62828', no_show: '#6d4c41',
};
const STATUS_BG: Record<string, string> = {
  pending: '#fff3e0', confirmed: '#e8f5e9', completed: '#e3f2fd',
  cancelled: '#ffebee', no_show: '#efebe9',
};

export default function HomeScreen() {
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = await getMyProfile().catch(() => null);
      setProfile(p);

      const [appts, rxs] = await Promise.allSettled([
        getMyAppointments(p?.id),
        getMyPrescriptions(p?.id),
      ]);

      if (appts.status === 'fulfilled') {
        const now = Date.now();
        const future = appts.value
          .filter(a => new Date(a.appointment_date).getTime() >= now - 86400000)
          .sort((a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime())
          .slice(0, 3);
        setUpcoming(future);
      }
      if (rxs.status === 'fulfilled') {
        setPrescriptions(rxs.value.slice(0, 3));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={PURPLE} />
      </View>
    );
  }

  const firstName = profile?.firstName || 'Patient';
  const initials = [profile?.firstName?.[0], profile?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'P';
  const bloodGroup = profile?.bloodGroup;

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={PURPLE} />}
    >
      {/* ── Hero banner ─────────────────────────────────────────── */}
      <View style={s.hero}>
        <View style={s.heroRow}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <View style={s.heroText}>
            <Text style={s.greeting}>Hello,</Text>
            <Text style={s.heroName}>{firstName}</Text>
          </View>
          {!!bloodGroup && (
            <View style={s.bloodBadge}>
              <Text style={s.bloodText}>{bloodGroup.toUpperCase()}</Text>
            </View>
          )}
        </View>
        {profile?.abhaNumber && (
          <View style={s.abhaBanner}>
            <Ionicons name="shield-checkmark" size={14} color="#2e7d32" />
            <Text style={s.abhaText}>ABHA: {profile.abhaNumber}</Text>
          </View>
        )}
      </View>

      {/* ── Emergency actions ──────────────────────────────────── */}
      <View style={s.emergencyCard}>
        <View style={s.emergencyHeader}>
          <Ionicons name="warning" size={18} color="#c62828" />
          <Text style={s.emergencyTitle}>Emergency</Text>
        </View>
        <View style={s.emergencyBtns}>
          <TouchableOpacity
            style={s.ambulanceBtn}
            activeOpacity={0.8}
            onPress={() => Linking.openURL('tel:102')}
          >
            <Ionicons name="car-sport" size={18} color="#fff" />
            <Text style={s.ambulanceBtnText}>Call Ambulance (102)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.emergencyApptBtn}
            activeOpacity={0.8}
            onPress={() => Alert.alert('Emergency Appointment', 'Please call your hospital or visit the nearest emergency department for urgent care.')}
          >
            <Ionicons name="medkit" size={18} color="#c62828" />
            <Text style={s.emergencyApptBtnText}>Emergency Appointment</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Quick stats ──────────────────────────────────────────── */}
      <View style={s.statsRow}>
        <View style={[s.statCard, { backgroundColor: '#f3e8ff' }]}>
          <Ionicons name="calendar" size={22} color={PURPLE} />
          <Text style={s.statNum}>{upcoming.length}</Text>
          <Text style={s.statLabel}>Upcoming</Text>
        </View>
        <View style={[s.statCard, { backgroundColor: '#e8f5e9' }]}>
          <Ionicons name="document-text" size={22} color="#2e7d32" />
          <Text style={[s.statNum, { color: '#2e7d32' }]}>{prescriptions.length}</Text>
          <Text style={s.statLabel}>Prescriptions</Text>
        </View>
        <View style={[s.statCard, { backgroundColor: '#e3f2fd' }]}>
          <Ionicons name="shield-checkmark" size={22} color="#1565c0" />
          <Text style={[s.statNum, { color: '#1565c0' }]}>{profile?.abhaNumber ? '✓' : '—'}</Text>
          <Text style={s.statLabel}>ABHA</Text>
        </View>
      </View>

      {/* ── Upcoming appointments ────────────────────────────────── */}
      <View style={s.section}>
        <View style={s.sectionHeader}>
          <Ionicons name="calendar-outline" size={16} color={PURPLE} />
          <Text style={s.sectionTitle}>UPCOMING APPOINTMENTS</Text>
        </View>
        {upcoming.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="calendar-outline" size={32} color="#ccc" />
            <Text style={s.emptyText}>No upcoming appointments</Text>
          </View>
        ) : (
          upcoming.map(appt => {
            const d = new Date(appt.appointment_date);
            const valid = !isNaN(d.getTime());
            const status = appt.status || 'pending';
            return (
              <View key={appt.id} style={s.apptCard}>
                <View style={[s.apptDateBox, { backgroundColor: PURPLE + '18' }]}>
                  <Text style={s.apptDay}>{valid ? d.getDate() : '—'}</Text>
                  <Text style={s.apptMon}>{valid ? MONTHS[d.getMonth()] : ''}</Text>
                </View>
                <View style={s.apptBody}>
                  <Text style={s.apptDoctor}>{appt.doctor_name || 'Doctor TBD'}</Text>
                  {!!appt.department_name && (
                    <Text style={s.apptDept}>{appt.department_name}</Text>
                  )}
                  {!!appt.hospital_name && (
                    <View style={s.apptRow}>
                      <Ionicons name="business-outline" size={11} color="#999" />
                      <Text style={s.apptHosp}> {appt.hospital_name}</Text>
                    </View>
                  )}
                  {valid && (
                    <View style={s.apptRow}>
                      <Ionicons name="time-outline" size={11} color="#999" />
                      <Text style={s.apptTime}> {timeFromDate(appt.appointment_date)}</Text>
                    </View>
                  )}
                </View>
                <View style={[s.statusBadge, { backgroundColor: STATUS_BG[status] ?? '#f5f5f5', borderColor: STATUS_COLOR[status] ?? '#999' }]}>
                  <Text style={[s.statusText, { color: STATUS_COLOR[status] ?? '#555' }]}>
                    {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* ── Recent prescriptions ─────────────────────────────────── */}
      <View style={s.section}>
        <View style={s.sectionHeader}>
          <Ionicons name="document-text-outline" size={16} color="#2e7d32" />
          <Text style={[s.sectionTitle, { color: '#2e7d32' }]}>RECENT PRESCRIPTIONS</Text>
        </View>
        {prescriptions.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="document-text-outline" size={32} color="#ccc" />
            <Text style={s.emptyText}>No prescriptions on record</Text>
          </View>
        ) : (
          prescriptions.map(rx => {
            const preview = rx.prescription_text
              ? rx.prescription_text.substring(0, 80) + (rx.prescription_text.length > 80 ? '...' : '')
              : rx.ai_meds || 'Prescription';
            return (
              <View key={rx.id} style={s.rxCard}>
                <View style={s.rxIcon}>
                  <Ionicons name="document-text" size={20} color="#2e7d32" />
                </View>
                <View style={s.rxBody}>
                  <Text style={s.rxText} numberOfLines={2}>{preview}</Text>
                  <Text style={s.rxDate}>{fmtDate(rx.visit_date || rx.created_at)}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* ── Personal info summary ────────────────────────────────── */}
      {profile && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="person-outline" size={16} color="#1565c0" />
            <Text style={[s.sectionTitle, { color: '#1565c0' }]}>PERSONAL INFORMATION</Text>
          </View>
          <View style={s.infoCard}>
            {profile.email && <InfoRow icon="mail-outline" label="Email" value={profile.email} />}
            {profile.dateOfBirth && <InfoRow icon="calendar-outline" label="Date of Birth" value={fmtDate(profile.dateOfBirth)} />}
            {profile.gender && <InfoRow icon="person-outline" label="Gender" value={profile.gender} />}
            {profile.bloodGroup && <InfoRow icon="water-outline" label="Blood Group" value={profile.bloodGroup.toUpperCase()} />}
            {profile.phone && <InfoRow icon="call-outline" label="Phone" value={profile.phone} />}
            {(profile.city || profile.state) && (
              <InfoRow icon="location-outline" label="Location" value={[profile.city, profile.state].filter(Boolean).join(', ')} />
            )}
          </View>
        </View>
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <Ionicons name={icon as any} size={14} color="#999" style={{ width: 18 }} />
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f5f5f5' },
  content:      { padding: 16 },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Hero
  hero:         { backgroundColor: PURPLE, borderRadius: 16, padding: 18, marginBottom: 16 },
  heroRow:      { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar:       { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText:   { color: '#fff', fontSize: 18, fontWeight: '800' },
  heroText:     { flex: 1 },
  greeting:     { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  heroName:     { color: '#fff', fontSize: 20, fontWeight: '800' },
  bloodBadge:   { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  bloodText:    { color: '#fff', fontWeight: '700', fontSize: 12 },
  abhaBanner:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, backgroundColor: '#e8f5e9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  abhaText:     { fontSize: 12, color: '#2e7d32', fontWeight: '600' },

  // Emergency
  emergencyCard:     { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#ffcdd2', elevation: 2, shadowColor: '#c62828', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  emergencyHeader:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  emergencyTitle:    { fontSize: 14, fontWeight: '800', color: '#c62828', textTransform: 'uppercase', letterSpacing: 0.5 },
  emergencyBtns:     { flexDirection: 'row', gap: 10 },
  ambulanceBtn:      { flex: 1, backgroundColor: '#c62828', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  ambulanceBtnText:  { color: '#fff', fontWeight: '800', fontSize: 13, textAlign: 'center' },
  emergencyApptBtn:  { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 2, borderColor: '#c62828' },
  emergencyApptBtnText: { color: '#c62828', fontWeight: '800', fontSize: 13, textAlign: 'center' },

  // Stats
  statsRow:     { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard:     { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4 },
  statNum:      { fontSize: 22, fontWeight: '800', color: PURPLE },
  statLabel:    { fontSize: 11, color: '#888', textAlign: 'center' },

  // Section
  section:      { marginBottom: 16 },
  sectionHeader:{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: PURPLE, letterSpacing: 0.5 },

  // Empty state
  emptyCard:    { backgroundColor: '#fff', borderRadius: 12, padding: 24, alignItems: 'center', gap: 8 },
  emptyText:    { color: '#bbb', fontSize: 13 },

  // Appointment card
  apptCard:     { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  apptDateBox:  { width: 42, borderRadius: 8, alignItems: 'center', paddingVertical: 6 },
  apptDay:      { fontSize: 18, fontWeight: '800', color: PURPLE },
  apptMon:      { fontSize: 10, fontWeight: '600', color: PURPLE },
  apptBody:     { flex: 1, gap: 2 },
  apptDoctor:   { fontSize: 14, fontWeight: '700', color: '#222' },
  apptDept:     { fontSize: 12, color: PURPLE },
  apptRow:      { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
  apptHosp:     { fontSize: 11, color: '#999' },
  apptTime:     { fontSize: 11, color: '#999' },
  statusBadge:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1, alignSelf: 'flex-start' },
  statusText:   { fontSize: 10, fontWeight: '700' },

  // Prescription card
  rxCard:       { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  rxIcon:       { width: 38, height: 38, borderRadius: 10, backgroundColor: '#e8f5e9', alignItems: 'center', justifyContent: 'center' },
  rxBody:       { flex: 1 },
  rxText:       { fontSize: 13, color: '#333', lineHeight: 18 },
  rxDate:       { fontSize: 11, color: '#aaa', marginTop: 3 },

  // Info card
  infoCard:     { backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  infoRow:      { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  infoLabel:    { flex: 1, fontSize: 13, color: '#888' },
  infoValue:    { fontSize: 13, color: '#333', fontWeight: '600', textAlign: 'right', maxWidth: '55%' },
});
