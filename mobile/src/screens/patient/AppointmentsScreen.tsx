import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Appointment, AppointmentStatus, getMyAppointments, getMyProfile } from '../../api/patients';
import BookAppointmentModal from '../../components/BookAppointmentModal';
import AppointmentDetailModal from '../../components/AppointmentDetailModal';

const BLUE   = '#1976d2';
const GREEN  = '#2e7d32';
const RED    = '#c62828';
const PURPLE = '#6a0dad';
const GRAY   = '#616161';

const STATUS_CFG: Partial<Record<AppointmentStatus, { label: string; color: string; bg: string }>> = {
  pending:   { label: 'Pending',   color: '#e65100', bg: '#fff3e0' },
  proposed:  { label: 'Proposed',  color: '#e65100', bg: '#fff3e0' },
  scheduled: { label: 'Scheduled', color: BLUE,      bg: '#e3f2fd' },
  confirmed: { label: 'Confirmed', color: GREEN,     bg: '#e8f5e9' },
  completed: { label: 'Served',    color: GREEN,     bg: '#e8f5e9' },
  served:    { label: 'Served',    color: GREEN,     bg: '#e8f5e9' },
  cancelled: { label: 'Cancelled', color: GRAY,      bg: '#f5f5f5' },
  no_show:   { label: 'No-show',   color: GRAY,      bg: '#f5f5f5' },
  'no-show': { label: 'No-show',   color: GRAY,      bg: '#f5f5f5' },
};

type TabKey = 'upcoming' | 'served' | 'cancelled' | 'all';

const TABS_KEYS: { key: TabKey }[] = [
  { key: 'upcoming'  },
  { key: 'served'    },
  { key: 'cancelled' },
  { key: 'all'       },
];

const UPCOMING_STATUSES  = ['pending', 'confirmed', 'scheduled', 'proposed'];
const SERVED_STATUSES    = ['completed', 'served', 'no_show', 'no-show'];
const CANCELLED_STATUSES = ['cancelled'];

function tabFilter(all: Appointment[], tab: TabKey): Appointment[] {
  switch (tab) {
    case 'upcoming':
      return all.filter(a => UPCOMING_STATUSES.includes(a.status))
                .sort((a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime());
    case 'served':
      return all.filter(a => SERVED_STATUSES.includes(a.status))
                .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime());
    case 'cancelled':
      return all.filter(a => CANCELLED_STATUSES.includes(a.status))
                .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime());
    case 'all':
      return [...all].sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime());
  }
}

function fmtRef(item: Appointment): string {
  if (item.appointment_ref) return item.appointment_ref;
  const padded = String(item.id).padStart(10, '0');
  return 'APMT' + padded.slice(0, 5) + '\n' + padded.slice(5);
}

function fmtDateTime(dateStr: string): string {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '--';
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true,
  });
}

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { t } = useTranslation();
  const cfg = STATUS_CFG[status] ?? { label: status, color: GRAY, bg: '#f5f5f5' };
  const label = t(`status.${status.toLowerCase()}` as any, cfg.label);
  return (
    <View style={[s.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[s.badgeTxt, { color: cfg.color }]}>{label}</Text>
    </View>
  );
}

function ApptRow({ item, onPress }: { item: Appointment; onPress: () => void }) {
  const { t } = useTranslation();
  const ref      = fmtRef(item);
  const dateTime = fmtDateTime(item.appointment_date);
  const rawType  = item.type ?? 'consultation';
  const type     = t(`apptType.${rawType.toLowerCase()}` as any, rawType);
  const provider = item.doctor_name ?? 'TBD';
  const deptKey  = item.department_name ? ('dept.' + item.department_name.toLowerCase().trim().replace(/[\s&,/]+/g, '_').replace(/_+/g, '_')) : '';
  const dept     = deptKey ? t(deptKey as any, item.department_name!) : '';
  const reason   = item.reason ?? '--';
  const booking  = item.booking_type ?? 'Individual/Clinical';

  return (
    <TouchableOpacity style={s.row} onPress={onPress} activeOpacity={0.75}>
      <View style={s.colRef}>
        <Text style={s.refTxt}>{ref}</Text>
      </View>
      <View style={s.colDate}>
        <Text style={s.dateTxt}>{dateTime}</Text>
      </View>
      <View style={s.colType}>
        <Text style={[s.typeTxt, type === 'emergency' && { color: RED }]}>
          {type}
        </Text>
      </View>
      <View style={s.colProvider}>
        <Text style={s.providerTxt} numberOfLines={2}>{provider}</Text>
        {!!dept && <Text style={s.providerSub} numberOfLines={1}>{dept}</Text>}
      </View>
      <View style={s.colReason}>
        <Text style={s.reasonTxt} numberOfLines={2}>{reason}</Text>
      </View>
      <View style={s.colStatus}>
        <StatusBadge status={item.status} />
      </View>
      <View style={s.colBooking}>
        <Text style={s.bookingTxt}>{booking}</Text>
      </View>
    </TouchableOpacity>
  );
}

function TableHeader() {
  const { t } = useTranslation();
  return (
    <View style={[s.row, s.headerRow]}>
      <View style={s.colRef}><Text style={s.hdr}>{t('appt.ref')}</Text></View>
      <View style={s.colDate}><Text style={s.hdr}>{t('appt.dateTime')}</Text></View>
      <View style={s.colType}><Text style={s.hdr}>{t('appt.type')}</Text></View>
      <View style={s.colProvider}><Text style={s.hdr}>{t('appt.provider')}</Text></View>
      <View style={s.colReason}><Text style={s.hdr}>{t('appt.reason')}</Text></View>
      <View style={s.colStatus}><Text style={s.hdr}>{t('appt.status')}</Text></View>
      <View style={s.colBooking}><Text style={s.hdr}>{t('appt.booking')}</Text></View>
    </View>
  );
}

export default function AppointmentsScreen() {
  const { t } = useTranslation();

  const tabLabel = (key: TabKey): string => {
    if (key === 'upcoming')  return t('appt.upcoming');
    if (key === 'served')    return t('appt.served');
    if (key === 'cancelled') return t('appt.cancelled');
    return t('appt.all');
  };

  const [all, setAll]                 = useState<Appointment[]>([]);
  const [activeTab, setActiveTab]     = useState<TabKey>('served');
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [error, setError]             = useState('');
  const [showBookModal, setShowBookModal] = useState(false);
  const [detailAppt, setDetailAppt]   = useState<Appointment | null>(null);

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

  const counts = useMemo(() => ({
    upcoming:  all.filter(a => UPCOMING_STATUSES.includes(a.status)).length,
    served:    all.filter(a => SERVED_STATUSES.includes(a.status)).length,
    cancelled: all.filter(a => CANCELLED_STATUSES.includes(a.status)).length,
    all:       all.length,
  }), [all]);

  const filtered = useMemo(() => tabFilter(all, activeTab), [all, activeTab]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={BLUE} />
        <Text style={s.loadingTxt}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={s.center}>
        <Ionicons name="alert-circle-outline" size={48} color={RED} />
        <Text style={s.errorTxt}>{error}</Text>
        <TouchableOpacity style={s.retryBtn} onPress={load}>
          <Text style={s.retryTxt}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const sectionLabel =
    activeTab === 'upcoming'  ? t('appt.upcoming') :
    activeTab === 'served'    ? t('appt.served') :
    activeTab === 'cancelled' ? t('appt.cancelled') :
    t('appt.all');

  return (
    <View style={s.screen}>
      <View style={s.pageHeader}>
        <View>
          <Text style={s.pageTitle}>{t('nav.appointments')}</Text>
          <Text style={s.pageRole}>{t('appt.role')}</Text>
        </View>
        <TouchableOpacity
          style={s.bookBtn}
          activeOpacity={0.85}
          onPress={() => setShowBookModal(true)}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.bookBtnTxt}>{t('appt.bookBtn')}</Text>
        </TouchableOpacity>
      </View>

      <View style={s.tabBar}>
        {TABS_KEYS.map(tab => {
          const active = activeTab === tab.key;
          const count  = counts[tab.key];
          return (
            <TouchableOpacity
              key={tab.key}
              style={[s.tab, active && s.tabActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}
            >
              <Text style={[s.tabTxt, active && s.tabTxtActive]}>
                {tabLabel(tab.key)} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={s.sectionHdr}>
        <Text style={s.sectionTitle}>{sectionLabel}</Text>
      </View>

      {filtered.length === 0 ? (
        <View style={s.center}>
          <Ionicons name="calendar-outline" size={56} color="#ddd" />
          <Text style={s.emptyTitle}>{t('appt.noAppts')}</Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator style={{ flex: 1 }}>
          <View style={{ minWidth: 715 }}>
            <TableHeader />
            <FlatList
              data={filtered}
              keyExtractor={item => String(item.id)}
              renderItem={({ item, index }) => (
                <View style={index % 2 === 0 ? s.rowEven : s.rowOdd}>
                  <ApptRow item={item} onPress={() => setDetailAppt(item)} />
                </View>
              )}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => { setRefreshing(true); load(); }}
                  tintColor={BLUE}
                />
              }
            />
          </View>
        </ScrollView>
      )}

      <BookAppointmentModal
        visible={showBookModal}
        onClose={() => setShowBookModal(false)}
        onBooked={() => { setShowBookModal(false); load(); }}
      />
      <AppointmentDetailModal
        visible={!!detailAppt}
        appointment={detailAppt}
        onClose={() => setDetailAppt(null)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: '#fff' },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingTxt:   { marginTop: 12, color: '#888', fontSize: 14 },
  errorTxt:     { marginTop: 12, color: RED, fontSize: 14, textAlign: 'center' },
  retryBtn:     { marginTop: 16, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 6, backgroundColor: BLUE },
  retryTxt:     { color: '#fff', fontWeight: '700' },
  emptyTitle:   { marginTop: 16, fontSize: 16, fontWeight: '700', color: '#aaa' },

  pageHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  pageTitle:    { fontSize: 22, fontWeight: '700', color: '#222' },
  pageRole:     { fontSize: 12, color: BLUE, marginTop: 2 },
  bookBtn:      { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: BLUE, borderRadius: 6, paddingHorizontal: 11, paddingVertical: 9 },
  bookBtnTxt:   { color: '#fff', fontWeight: '800', fontSize: 11, letterSpacing: 0.3 },

  tabBar:       { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8, backgroundColor: '#fff', gap: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  tab:          { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  tabActive:    { backgroundColor: BLUE, borderColor: BLUE },
  tabTxt:       { fontSize: 12, fontWeight: '600', color: '#555' },
  tabTxtActive: { color: '#fff' },

  sectionHdr:   { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#222' },

  headerRow:    { backgroundColor: '#f5f5f5', borderBottomWidth: 2, borderBottomColor: '#e0e0e0' },
  rowEven:      { backgroundColor: '#fff' },
  rowOdd:       { backgroundColor: '#fafafa' },

  row:          { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  hdr:          { fontSize: 11, fontWeight: '700', color: '#555', textTransform: 'uppercase', letterSpacing: 0.3 },

  colRef:       { width: 85 },
  colDate:      { width: 135 },
  colType:      { width: 80 },
  colProvider:  { width: 130 },
  colReason:    { width: 90 },
  colStatus:    { width: 80 },
  colBooking:   { width: 115 },

  refTxt:       { fontSize: 12, fontWeight: '700', color: BLUE, lineHeight: 17 },
  dateTxt:      { fontSize: 11, color: '#444', lineHeight: 16 },
  typeTxt:      { fontSize: 12, color: '#444' },
  providerTxt:  { fontSize: 12, color: '#444', fontWeight: '600' },
  providerSub:  { fontSize: 11, color: '#888', marginTop: 2 },
  reasonTxt:    { fontSize: 12, color: '#555' },
  bookingTxt:   { fontSize: 11, color: BLUE },

  badge:        { borderRadius: 12, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeTxt:     { fontSize: 11, fontWeight: '700' },
});