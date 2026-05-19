import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getAshaDashboard, getAshaUsers, getAshaIncentives, AshaUser, AshaDashboardStats, IncentiveRecord } from '../../api/asha';

const GREEN  = '#2e7d32';
const LGREEN = '#e8f5e9';

export default function AshaAdminDashboardScreen() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats]           = useState<AshaDashboardStats | null>(null);
  const [ashaList, setAshaList]     = useState<AshaUser[]>([]);
  const [incentives, setIncentives] = useState<IncentiveRecord[]>([]);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const [s, users, incList] = await Promise.all([
        getAshaDashboard(''),
        getAshaUsers(),
        getAshaIncentives(),
      ]);
      setStats(s);
      setAshaList(users);
      setIncentives(incList);
      setError('');
    } catch (e: any) {
      setError(e.message || t('asha.admin.failedLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const activeAshas   = ashaList.filter(u => u.isActive !== false).length;
  const totalAshas    = ashaList.length;
  const pendingAmount = incentives
    .filter(i => i.status === 'PENDING')
    .reduce((sum, i) => sum + i.totalAmount, 0);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={GREEN} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.district}>{user?.district || 'Raipur District'}</Text>
          <Text style={styles.state}>{user?.state || 'Chhattisgarh'}</Text>
          <Text style={styles.title}>{t('asha.admin.dash.title')}</Text>
          <Text style={styles.subtitle}>{t('asha.admin.dash.subtitle')}</Text>
        </View>
        <TouchableOpacity style={styles.avatarBtn} onPress={logout}>
          <Text style={styles.avatarText}>{user?.avatar || (user?.firstName?.[0] || 'A').toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Stat Cards */}
      <View style={styles.cardRow}>
        <StatCard icon="people-circle" color="#1565c0" label={t('asha.admin.dash.activeAshas')} value={activeAshas} sub={t('asha.admin.dash.totalEnrolled', { n: totalAshas })} />
        <StatCard icon="person-add"   color="#2e7d32" label={t('asha.admin.totalPatients')} value={stats?.totalPatients ?? 0} sub={t('asha.admin.dash.acrossVillages')} />
      </View>
      <View style={styles.cardRow}>
        <StatCard icon="git-network"  color="#e65100" label={t('asha.admin.dash.referrals')} value={stats?.pendingReferrals ?? 0} sub={t('asha.admin.pending')} />
        <StatCard icon="cash"         color="#f57f17" label={t('asha.admin.dash.pendingIncentives')} value={`₹${pendingAmount.toLocaleString()}`} sub={t('asha.admin.dash.awaitingPayment')} />
      </View>

      {/* ASHA Coverage */}
      <Text style={styles.sectionTitle}>{t('asha.admin.dash.ashaCoverage')}</Text>
      <View style={styles.coverageCard}>
        {ashaList.length === 0 ? (
          <Text style={styles.empty}>{t('asha.admin.dash.noAshas')}</Text>
        ) : (
          ashaList.map((a) => (
            <View key={a.id} style={styles.ashaRow}>
              <View style={[styles.ashaAvatar, { backgroundColor: a.isActive !== false ? '#c8e6c9' : '#e0e0e0' }]}>
                <Text style={[styles.ashaAvatarText, { color: a.isActive !== false ? GREEN : '#777' }]}>
                  {a.avatar || a.name[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ashaName}>{a.name}</Text>
                <Text style={styles.ashaSub}>{a.village || a.block || a.district || '—'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.ashaPatients}>{t('asha.admin.patients', { n: a.stats?.patientsRegistered ?? 0 })}</Text>
                <View style={[styles.dot, { backgroundColor: a.isActive !== false ? '#4caf50' : '#bdbdbd' }]} />
              </View>
            </View>
          ))
        )}
      </View>

      {/* Network Impact */}
      <View style={styles.impactCard}>
        <View style={styles.impactHeader}>
          <Text style={styles.impactTitle}>{t('asha.admin.dash.networkImpact')}</Text>
          <Ionicons name="trending-up" size={20} color="#a5d6a7" />
        </View>
        <Text style={styles.impactSub}>{t('asha.admin.dash.networkSub')}</Text>
        <View style={styles.impactRow}>
          <ImpactStat label={t('asha.admin.totalPatients')}   value={stats?.totalPatients  ?? 0} />
          <ImpactStat label={t('asha.admin.homeVisits')}      value={stats?.totalVisits    ?? 0} />
          <ImpactStat label={t('asha.admin.referralsMade')}   value={stats?.pendingReferrals ?? 0} />
          <ImpactStat label={t('asha.admin.dash.emergencies')} value={0} />
        </View>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function StatCard({ icon, color, label, value, sub }: {
  icon: keyof typeof Ionicons.glyphMap; color: string;
  label: string; value: number | string; sub: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconBox, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={26} color={color} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

function ImpactStat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.impactValue}>{value}</Text>
      <Text style={styles.impactLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#f5f5f5' },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // header
  header:         { backgroundColor: GREEN, padding: 20, paddingTop: 28, flexDirection: 'row', alignItems: 'flex-start' },
  district:       { color: '#a5d6a7', fontSize: 13, fontWeight: '600' },
  state:          { color: '#a5d6a7', fontSize: 12 },
  title:          { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 },
  subtitle:       { color: '#c8e6c9', fontSize: 12, marginTop: 2 },
  avatarBtn:      { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  avatarText:     { color: '#fff', fontSize: 18, fontWeight: '700' },
  error:          { color: '#c62828', margin: 16, textAlign: 'center' },
  // stat cards
  cardRow:        { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14, gap: 12 },
  statCard:       { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 2 },
  statIconBox:    { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statLabel:      { fontSize: 12, color: '#777', marginBottom: 2 },
  statValue:      { fontSize: 26, fontWeight: '800' },
  statSub:        { fontSize: 11, color: '#aaa', marginTop: 2 },
  // section
  sectionTitle:   { marginHorizontal: 16, marginTop: 20, marginBottom: 8, fontSize: 15, fontWeight: '700', color: '#333' },
  // coverage
  coverageCard:   { marginHorizontal: 12, backgroundColor: '#fff', borderRadius: 12, padding: 4, elevation: 2 },
  ashaRow:        { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  ashaAvatar:     { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  ashaAvatarText: { fontSize: 15, fontWeight: '700' },
  ashaName:       { fontSize: 14, fontWeight: '600', color: '#222' },
  ashaSub:        { fontSize: 12, color: '#888', marginTop: 1 },
  ashaPatients:   { fontSize: 12, color: '#555', marginBottom: 4 },
  dot:            { width: 8, height: 8, borderRadius: 4 },
  empty:          { padding: 20, color: '#999', textAlign: 'center' },
  // impact
  impactCard:     { margin: 12, marginTop: 16, backgroundColor: GREEN, borderRadius: 12, padding: 16 },
  impactHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  impactTitle:    { color: '#fff', fontSize: 16, fontWeight: '700' },
  impactSub:      { color: '#a5d6a7', fontSize: 12, marginTop: 2, marginBottom: 14 },
  impactRow:      { flexDirection: 'row' },
  impactValue:    { color: '#fff', fontSize: 22, fontWeight: '800' },
  impactLabel:    { color: '#a5d6a7', fontSize: 11, marginTop: 2, textAlign: 'center' },
});
