import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAshaIncentives, approveIncentive, IncentiveRecord } from '../../api/asha';

const GREEN = '#2e7d32';

type Filter = 'ALL' | 'PENDING' | 'PAID';

const MONTH_NAMES = ['','January','February','March','April','May','June',
                     'July','August','September','October','November','December'];

export default function AshaAdminIncentivesScreen() {
  const { t } = useTranslation();
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [records, setRecords]       = useState<IncentiveRecord[]>([]);
  const [filter, setFilter]         = useState<Filter>('ALL');
  const [approving, setApproving]   = useState<string | null>(null);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getAshaIncentives();
      setRecords(data);
      setError('');
    } catch (e: any) {
      setError(e.message || t('asha.admin.failedLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pending        = records.filter(r => r.status === 'PENDING');
  const paid           = records.filter(r => r.status === 'PAID');
  const pendingAmount  = pending.reduce((s, r) => s + r.totalAmount, 0);

  // Quarter: current month - 3
  const now          = new Date();
  const qStart       = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const paidQuarter  = paid.filter(r => {
    const d = new Date(r.year, r.month - 1, 1);
    return d >= qStart;
  });
  const paidQAmount  = paidQuarter.reduce((s, r) => s + r.totalAmount, 0);
  const totalAmount  = paid.reduce((s, r) => s + r.totalAmount, 0);

  const filtered = filter === 'ALL' ? records : records.filter(r => r.status === filter);

  const handleApprove = (rec: IncentiveRecord) => {
    Alert.alert(
      t('asha.admin.inc.approveTitle'),
      t('asha.admin.inc.approveMsg', { amount: rec.totalAmount.toLocaleString(), name: rec.ashaDidiName ?? t('asha.admin.inc.thisAsha') }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('asha.admin.inc.approvePay'),
          style: 'default',
          onPress: async () => {
            setApproving(rec.id);
            try {
              await approveIncentive(rec.id);
              await load();
            } catch (e: any) {
              Alert.alert('Error', e.message || t('asha.admin.inc.failedApprove'));
            } finally {
              setApproving(null);
            }
          },
        },
      ]
    );
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      {/* Sub-header */}
      <View style={styles.subHeader}>
        <Text style={styles.pageTitle}>{t('asha.admin.inc.title')}</Text>
        <Text style={styles.pageSub}>{t('asha.admin.inc.subtitle')}</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={GREEN} />}
        ListHeaderComponent={
          <>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {/* Summary cards */}
            <View style={styles.summaryRow}>
              <SummaryCard
                icon="time"      bg="#fff8e1" iconColor="#f57f17"
                label={t('asha.admin.inc.pendingPayment')} sub={t('asha.admin.inc.records', { n: pending.length })}
                amount={pendingAmount}
              />
              <SummaryCard
                icon="checkmark-circle" bg="#e8f5e9" iconColor={GREEN}
                label={t('asha.admin.inc.paidQuarter')} sub={t('asha.admin.inc.records', { n: paidQuarter.length })}
                amount={paidQAmount}
              />
              <SummaryCard
                icon="wallet" bg="#f3e5f5" iconColor="#7b1fa2"
                label={t('asha.admin.inc.totalDisbursed')} sub={t('asha.admin.inc.allTime')}
                amount={totalAmount}
              />
            </View>

            {/* Filter tabs */}
            <View style={styles.tabRow}>
              {(['ALL', 'PENDING', 'PAID'] as Filter[]).map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.tab, filter === f && styles.tabActive]}
                  onPress={() => setFilter(f)}
                >
                  <Text style={[styles.tabText, filter === f && styles.tabTextActive]}>
                    {f === 'ALL' ? t('asha.admin.inc.all') : f === 'PENDING' ? t('asha.admin.inc.pendingTab') : t('asha.admin.inc.paidTab')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Table header */}
            <View style={styles.tableHeader}>
              <Text style={[styles.col, { flex: 2 }]}>{t('asha.admin.inc.colAsha')}</Text>
              <Text style={[styles.col, { flex: 1.5 }]}>{t('asha.admin.inc.colVillage')}</Text>
              <Text style={[styles.col, { flex: 1.5 }]}>{t('asha.admin.inc.colMonth')}</Text>
              <Text style={[styles.col, { flex: 1, textAlign: 'right' }]}>{t('asha.admin.inc.colAmount')}</Text>
              <Text style={[styles.col, { flex: 1.5, textAlign: 'right' }]}>{t('asha.admin.inc.colStatus')}</Text>
            </View>
          </>
        }
        ListEmptyComponent={<Text style={styles.empty}>{t('asha.admin.inc.noRecords')}</Text>}
        renderItem={({ item: r }) => (
          <View style={styles.tableRow}>
            <Text style={[styles.cellPrimary, { flex: 2 }]} numberOfLines={1}>{r.ashaDidiName ?? '—'}</Text>
            <Text style={[styles.cellSub,     { flex: 1.5 }]} numberOfLines={1}>{r.ashaDidiVillage ?? '—'}</Text>
            <Text style={[styles.cellSub,     { flex: 1.5 }]} numberOfLines={1}>
              {MONTH_NAMES[r.month] ? `${MONTH_NAMES[r.month].slice(0,3)} ${r.year}` : `${r.month}/${r.year}`}
            </Text>
            <Text style={[styles.cellPrimary, { flex: 1, textAlign: 'right' }]}>₹{r.totalAmount.toLocaleString()}</Text>
            <View style={{ flex: 1.5, alignItems: 'flex-end' }}>
              {r.status === 'PENDING' ? (
                <TouchableOpacity
                  style={[styles.approveBtn, approving === r.id && { opacity: 0.6 }]}
                  onPress={() => handleApprove(r)}
                  disabled={approving === r.id}
                >
                  {approving === r.id
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <Text style={styles.approveBtnText}>{t('asha.admin.inc.approvePay')}</Text>
                  }
                </TouchableOpacity>
              ) : (
                <View style={styles.paidChip}>
                  <Ionicons name="checkmark-circle" size={12} color={GREEN} />
                  <Text style={styles.paidText}>{t('asha.admin.inc.paidLabel')}</Text>
                </View>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
}

function SummaryCard({ icon, bg, iconColor, label, sub, amount }: {
  icon: keyof typeof Ionicons.glyphMap; bg: string; iconColor: string;
  label: string; sub: string; amount: number;
}) {
  return (
    <View style={[styles.summaryCard, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={iconColor} style={{ marginBottom: 4 }} />
      <Text style={[styles.summaryAmount, { color: iconColor }]}>₹{amount.toLocaleString()}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summarySub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subHeader:       { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
  pageTitle:       { fontSize: 18, fontWeight: '800', color: '#111' },
  pageSub:         { fontSize: 12, color: '#888', marginTop: 2 },
  error:           { color: '#c62828', margin: 16, textAlign: 'center' },
  summaryRow:      { flexDirection: 'row', padding: 12, gap: 10 },
  summaryCard:     { flex: 1, borderRadius: 12, padding: 12 },
  summaryAmount:   { fontSize: 20, fontWeight: '800', marginBottom: 2 },
  summaryLabel:    { fontSize: 11, fontWeight: '600', color: '#555' },
  summarySub:      { fontSize: 10, color: '#888', marginTop: 2 },
  tabRow:          { flexDirection: 'row', marginHorizontal: 12, marginBottom: 4, gap: 8 },
  tab:             { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0' },
  tabActive:       { backgroundColor: GREEN, borderColor: GREEN },
  tabText:         { fontSize: 12, fontWeight: '600', color: '#777' },
  tabTextActive:   { color: '#fff' },
  tableHeader:     { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fafafa', borderTopWidth: 1, borderTopColor: '#eee' },
  col:             { fontSize: 10, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5 },
  tableRow:        { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', backgroundColor: '#fff', alignItems: 'center' },
  cellPrimary:     { fontSize: 13, color: '#222', fontWeight: '600' },
  cellSub:         { fontSize: 12, color: '#777' },
  approveBtn:      { backgroundColor: GREEN, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  approveBtnText:  { color: '#fff', fontSize: 11, fontWeight: '700' },
  paidChip:        { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#e8f5e9', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  paidText:        { fontSize: 11, color: GREEN, fontWeight: '600' },
  empty:           { textAlign: 'center', color: '#aaa', padding: 40, fontSize: 14 },
});
