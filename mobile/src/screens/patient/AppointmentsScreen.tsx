import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Appointment, AppointmentStatus, getMyAppointments, getMyProfile } from '../../api/patients';

const PURPLE = '#6a0dad';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const STATUS_CONFIG: Record<AppointmentStatus, { label: string; color: string; bg: string }> = {
  pending:   { label: 'Pending',   color: '#f57c00', bg: '#fff3e0' },
  confirmed: { label: 'Confirmed', color: '#2e7d32', bg: '#e8f5e9' },
  completed: { label: 'Completed', color: '#1565c0', bg: '#e3f2fd' },
  cancelled: { label: 'Cancelled', color: '#c62828', bg: '#ffebee' },
  no_show:   { label: 'No Show',   color: '#6d4c41', bg: '#efebe9' },
};

type TabKey = 'scheduled' | 'completed' | 'cancelled';
const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'scheduled', label: 'Scheduled', icon: 'calendar' },
  { key: 'completed', label: 'Completed', icon: 'checkmark-circle' },
  { key: 'cancelled', label: 'Cancelled', icon: 'close-circle' },
];

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return (
    <View style={[s.badge, { backgroundColor: cfg.bg, borderColor: cfg.color }]}>
      <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function AppointmentCard({ item }: { item: Appointment }) {
  const date = item.appointment_date ? new Date(item.appointment_date) : null;
  const valid = date && !isNaN(date.getTime());
  const day = valid ? date!.getDate() : '—';
  const mon = valid ? MONTHS[date!.getMonth()] : '';
  const dateStr = valid
    ? `${String(date!.getDate()).padStart(2,'0')} ${MONTHS[date!.getMonth()]} ${date!.getFullYear()}`
    : '';
  const timeStr = valid
    ? date!.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={s.dateBlock}>
          <Text style={s.dateDay}>{day}</Text>
          <Text style={s.dateMon}>{mon}</Text>
        </View>
        <View style={s.cardBody}>
          <Text style={s.doctorName}>{item.doctor_name || 'Doctor TBD'}</Text>
          {!!item.department_name && <Text style={s.dept}>{item.department_name}</Text>}
          {!!item.hospital_name && (
            <View style={s.row}>
              <Ionicons name="business-outline" size={12} color="#999" />
              <Text style={s.sub}> {item.hospital_name}</Text>
            </View>
          )}
          {valid && (
            <View style={s.row}>
              <Ionicons name="time-outline" size={12} color="#999" />
              <Text style={s.sub}> {timeStr}  •  {dateStr}</Text>
            </View>
          )}
          {!!item.type && item.type !== 'regular' && (
            <View style={s.row}>
              <Ionicons name="medical-outline" size={12} color={item.type === 'emergency' ? '#c62828' : PURPLE} />
              <Text style={[s.sub, item.type === 'emergency' && { color: '#c62828', fontWeight: '700' }]}>
                {' '}{item.type.charAt(0).toUpperCase() + item.type.slice(1)}
              </Text>
            </View>
          )}
          {!!item.reason && (
            <Text style={s.reason} numberOfLines={2}>{item.reason}</Text>
          )}
        </View>
        <StatusBadge status={item.status} />
      </View>
    </View>
  );
}

export default function AppointmentsScreen() {
  const [all, setAll] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('scheduled');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const profile = await getMyProfile().catch(() => null);
      const data = await getMyAppointments(profile?.id);
      setAll(data);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    switch (activeTab) {
      case 'scheduled':
        return [...all]
          .filter(a => ['pending', 'confirmed'].includes(a.status))
          .sort((a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime());
      case 'completed':
        return [...all]
          .filter(a => ['completed', 'no_show'].includes(a.status))
          .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime());
      case 'cancelled':
        return [...all]
          .filter(a => a.status === 'cancelled')
          .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime());
    }
  }, [all, activeTab]);

  const counts = useMemo(() => ({
    scheduled: all.filter(a => ['pending', 'confirmed'].includes(a.status)).length,
    completed:  all.filter(a => ['completed', 'no_show'].includes(a.status)).length,
    cancelled:  all.filter(a => a.status === 'cancelled').length,
  }), [all]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={PURPLE} />
        <Text style={s.loadingText}>Loading appointments…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={s.center}>
        <Ionicons name="alert-circle-outline" size={48} color="#c62828" />
        <Text style={s.errorText}>{error}</Text>
        <TouchableOpacity style={s.retryBtn} onPress={load}>
          <Text style={s.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      {/* ── Tab bar ── */}
      <View style={s.tabBar}>
        {TABS.map(tab => {
          const active = activeTab === tab.key;
          const count = counts[tab.key];
          return (
            <TouchableOpacity
              key={tab.key}
              style={[s.tab, active && s.tabActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}
            >
              <Ionicons name={tab.icon as any} size={14} color={active ? PURPLE : '#999'} />
              <Text style={[s.tabLabel, active && s.tabLabelActive]}>{tab.label}</Text>
              {count > 0 && (
                <View style={[s.tabCount, active && s.tabCountActive]}>
                  <Text style={[s.tabCountText, active && s.tabCountTextActive]}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── List ── */}
      {filtered.length === 0 ? (
        <View style={s.center}>
          <Ionicons name="calendar-outline" size={56} color="#ddd" />
          <Text style={s.emptyTitle}>No {TABS.find(t => t.key === activeTab)?.label} Appointments</Text>
          <Text style={s.emptySub}>
            {activeTab === 'scheduled'
              ? 'No upcoming or pending appointments'
              : activeTab === 'completed'
              ? 'No completed appointments yet'
              : 'No cancelled appointments'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => <AppointmentCard item={item} />}
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={PURPLE} />}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen:            { flex: 1, backgroundColor: '#f5f5f5' },
  center:            { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f5f5f5' },
  loadingText:       { marginTop: 12, color: '#888', fontSize: 14 },
  errorText:         { marginTop: 12, color: '#c62828', fontSize: 14, textAlign: 'center' },
  emptyTitle:        { marginTop: 16, fontSize: 17, fontWeight: '700', color: '#aaa' },
  emptySub:          { marginTop: 8, fontSize: 13, color: '#ccc', textAlign: 'center' },
  retryBtn:          { marginTop: 16, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8, backgroundColor: PURPLE },
  retryText:         { color: '#fff', fontWeight: '700' },
  tabBar:            { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  tab:               { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive:         { borderBottomColor: PURPLE },
  tabLabel:          { fontSize: 12, fontWeight: '600', color: '#999' },
  tabLabelActive:    { color: PURPLE },
  tabCount:          { backgroundColor: '#eee', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabCountActive:    { backgroundColor: PURPLE + '20' },
  tabCountText:      { fontSize: 10, fontWeight: '700', color: '#888' },
  tabCountTextActive:{ color: PURPLE },
  list:              { padding: 16, gap: 10 },
  card:              { backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  cardHeader:        { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dateBlock:         { width: 44, alignItems: 'center', backgroundColor: PURPLE + '15', borderRadius: 8, paddingVertical: 6 },
  dateDay:           { fontSize: 20, fontWeight: '800', color: PURPLE },
  dateMon:           { fontSize: 11, fontWeight: '600', color: PURPLE },
  cardBody:          { flex: 1, gap: 3 },
  doctorName:        { fontSize: 15, fontWeight: '700', color: '#222' },
  dept:              { fontSize: 12, color: PURPLE },
  row:               { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  sub:               { fontSize: 12, color: '#888' },
  reason:            { fontSize: 12, color: '#555', marginTop: 4, fontStyle: 'italic' },
  badge:             { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, borderWidth: 1, alignSelf: 'flex-start' },
  badgeText:         { fontSize: 10, fontWeight: '700' },
});
