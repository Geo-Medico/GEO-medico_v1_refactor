import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAshaDashboard, getAshaUsers, getAshaReferrals, AshaUser, AshaDashboardStats, AshaReferral } from '../../api/asha';

const GREEN = '#2e7d32';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING:   { bg: '#fff8e1', text: '#f57f17' },
  ACCEPTED:  { bg: '#e8f5e9', text: '#2e7d32' },
  TREATED:   { bg: '#e3f2fd', text: '#1565c0' },
  CANCELLED: { bg: '#fce4ec', text: '#c62828' },
};

export default function AshaAdminReportsScreen() {
  const { t } = useTranslation();
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats]           = useState<AshaDashboardStats | null>(null);
  const [workers, setWorkers]       = useState<AshaUser[]>([]);
  const [referrals, setReferrals]   = useState<AshaReferral[]>([]);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const [s, users, refs] = await Promise.all([
        getAshaDashboard(''),
        getAshaUsers(),
        getAshaReferrals(),
      ]);
      setStats(s);
      setWorkers(users);
      setReferrals(refs);
      setError('');
    } catch (e: any) {
      setError(e.message || t('asha.admin.failedLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Referral status breakdown
  const pending   = referrals.filter(r => r.status === 'PENDING').length;
  const accepted  = referrals.filter(r => r.status === 'ACCEPTED').length;
  const treated   = referrals.filter(r => r.status === 'TREATED').length;

  // Village-wise coverage from workers
  const villageCoverage = workers
    .filter(w => w.village)
    .map(w => ({ village: w.village!, asha: w.name, patients: w.stats?.patientsRegistered ?? 0 }))
    .sort((a, b) => b.patients - a.patients);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={GREEN} />}
    >
      <View style={styles.subHeader}>
        <Text style={styles.pageTitle}>{t('asha.admin.rep.title')}</Text>
        <Text style={styles.pageSub}>{t('asha.admin.rep.subtitle')}</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Top stats */}
      <View style={styles.statsGrid}>
        <TopStat icon="people"       color="#1565c0" label={t('asha.admin.totalPatients')}  value={stats?.totalPatients ?? 0} />
        <TopStat icon="walk"         color="#6a1b9a" label={t('asha.admin.homeVisits')}     value={stats?.totalVisits ?? 0} />
        <TopStat icon="git-network"  color="#e65100" label={t('asha.admin.referralsMade')}  value={referrals.length} />
        <TopStat icon="alert-circle" color="#c62828" label={t('asha.admin.rep.urgentCases')}    value={referrals.filter(r => r.urgency === 'URGENT' || r.urgency === 'EMERGENCY').length} />
      </View>

      {/* Referral Status Breakdown */}
      <Text style={styles.sectionTitle}>{t('asha.admin.rep.referralBreakdown')}</Text>
      <View style={styles.statusRow}>
        <StatusBox label={t('asha.admin.pending')}              value={pending}  bg="#fff8e1" color="#f57f17" />
        <StatusBox label={t('asha.admin.rep.accepted')} value={accepted} bg="#e8f5e9" color={GREEN}  />
        <StatusBox label={t('asha.admin.rep.treated')}  value={treated}  bg="#e3f2fd" color="#1565c0" />
      </View>

      {/* Referrals list */}
      {referrals.length > 0 ? (
        <>
          <View style={styles.tableHeader}>
            <Text style={[styles.col, { flex: 2 }]}>{t('asha.admin.rep.colPatient')}</Text>
            <Text style={[styles.col, { flex: 2 }]}>{t('asha.admin.rep.colAsha')}</Text>
            <Text style={[styles.col, { flex: 1 }]}>{t('asha.admin.rep.colUrgency')}</Text>
            <Text style={[styles.col, { flex: 1, textAlign: 'right' }]}>{t('asha.admin.rep.colStatus')}</Text>
          </View>
          {referrals.slice(0, 20).map(r => {
            const sc = STATUS_COLORS[r.status] ?? { bg: '#f5f5f5', text: '#555' };
            return (
              <View key={r.id} style={styles.tableRow}>
                <Text style={[styles.cellPrimary, { flex: 2 }]} numberOfLines={1}>{r.patientName}</Text>
                <Text style={[styles.cellSub,     { flex: 2 }]} numberOfLines={1}>{r.ashaDidiName}</Text>
                <Text style={[styles.cellSub,     { flex: 1 }]} numberOfLines={1}>{r.urgency}</Text>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <View style={[styles.statusChip, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.statusText, { color: sc.text }]}>{r.status}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </>
      ) : (
        <Text style={styles.empty}>{t('asha.admin.rep.noReferrals')}</Text>
      )}

      {/* Village-wise Coverage */}
      {villageCoverage.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>{t('asha.admin.rep.villageCoverage')}</Text>
          <View style={styles.villageCard}>
            {villageCoverage.map((v, i) => (
              <View key={i} style={styles.villageRow}>
                <View>
                  <Text style={styles.villageName}>{v.village}</Text>
                  <Text style={styles.villageAsha}>{v.asha}</Text>
                </View>
                <Text style={styles.villagePatients}>{t('asha.admin.patients', { n: v.patients })}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function TopStat({ icon, color, label, value }: {
  icon: keyof typeof Ionicons.glyphMap; color: string; label: string; value: number;
}) {
  return (
    <View style={styles.topStatCard}>
      <View style={[styles.topStatIcon, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.topStatValue, { color }]}>{value}</Text>
      <Text style={styles.topStatLabel}>{label}</Text>
    </View>
  );
}

function StatusBox({ label, value, bg, color }: { label: string; value: number; bg: string; color: string }) {
  return (
    <View style={[styles.statusBox, { backgroundColor: bg }]}>
      <Text style={[styles.statusBoxValue, { color }]}>{value}</Text>
      <Text style={[styles.statusBoxLabel, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#f5f5f5' },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subHeader:       { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
  pageTitle:       { fontSize: 18, fontWeight: '800', color: '#111' },
  pageSub:         { fontSize: 12, color: '#888', marginTop: 2 },
  error:           { color: '#c62828', margin: 16, textAlign: 'center' },
  statsGrid:       { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  topStatCard:     { width: '47%', backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 2 },
  topStatIcon:     { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  topStatValue:    { fontSize: 28, fontWeight: '800' },
  topStatLabel:    { fontSize: 12, color: '#777', marginTop: 2 },
  sectionTitle:    { marginHorizontal: 16, marginTop: 16, marginBottom: 8, fontSize: 15, fontWeight: '700', color: '#333' },
  statusRow:       { flexDirection: 'row', marginHorizontal: 12, gap: 10, marginBottom: 4 },
  statusBox:       { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center' },
  statusBoxValue:  { fontSize: 28, fontWeight: '800' },
  statusBoxLabel:  { fontSize: 12, fontWeight: '600', marginTop: 4 },
  // table
  tableHeader:     { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fafafa', borderTopWidth: 1, borderTopColor: '#eee', marginTop: 12 },
  col:             { fontSize: 11, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5 },
  tableRow:        { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', backgroundColor: '#fff', alignItems: 'center' },
  cellPrimary:     { fontSize: 13, color: '#222', fontWeight: '600' },
  cellSub:         { fontSize: 12, color: '#777' },
  statusChip:      { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusText:      { fontSize: 11, fontWeight: '700' },
  empty:           { textAlign: 'center', color: '#aaa', padding: 40, fontSize: 14 },
  // village
  villageCard:     { marginHorizontal: 12, backgroundColor: '#fff', borderRadius: 12, elevation: 2, overflow: 'hidden' },
  villageRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  villageName:     { fontSize: 14, fontWeight: '600', color: '#222' },
  villageAsha:     { fontSize: 12, color: '#888', marginTop: 2 },
  villagePatients: { fontSize: 13, color: '#555', fontWeight: '600' },
});
