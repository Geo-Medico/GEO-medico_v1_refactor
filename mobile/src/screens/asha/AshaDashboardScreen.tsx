import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getAshaDashboard } from '../../api/asha';

const GREEN  = '#2e7d32';
const LGREEN = '#e8f5e9';

interface StatCard { label: string; value: number | string; icon: keyof typeof Ionicons.glyphMap; color: string }

export default function AshaDashboardScreen() {
  const { user, logout } = useAuth();
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats]         = useState({ patients: 0, visits: 0, referrals: 0, completed: 0 });
  const [error, setError]         = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getAshaDashboard(String(user?.id ?? ''));
      setStats({
        patients:  data.totalPatients,
        visits:    data.totalVisits,
        referrals: data.pendingReferrals,
        completed: data.completedVisits,
      });
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const cards: StatCard[] = [
    { label: 'Patients',          value: stats.patients,  icon: 'people',      color: '#1565c0' },
    { label: 'Home Visits',       value: stats.visits,    icon: 'walk',        color: '#6a1b9a' },
    { label: 'Pending Referrals', value: stats.referrals, icon: 'git-network', color: '#e65100' },
    { label: 'Completed Visits',  value: stats.completed, icon: 'checkmark-circle', color: GREEN },
  ];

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
        <View>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.name}>{user?.firstName || 'Asha Worker'}</Text>
          <Text style={styles.role}>{user?.role === 'asha_admin' ? 'Admin · Asha Didi Portal' : 'Asha Didi Worker'}</Text>
        </View>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.avatar || (user?.firstName?.[0] || 'A').toUpperCase()}</Text>
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Stats grid */}
      <Text style={styles.section}>Overview</Text>
      <View style={styles.grid}>
        {cards.map((c) => (
          <View key={c.label} style={styles.card}>
            <Ionicons name={c.icon} size={26} color={c.color} />
            <Text style={[styles.cardValue, { color: c.color }]}>{c.value}</Text>
            <Text style={styles.cardLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.hint}>Pull to refresh · Data from Asha Didi portal</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f1f8e9' },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:      { backgroundColor: GREEN, padding: 20, paddingTop: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  welcome:     { color: '#c8e6c9', fontSize: 13 },
  name:        { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 2 },
  role:        { color: '#a5d6a7', fontSize: 12, marginTop: 2 },
  avatarCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center' },
  avatarText:  { color: '#fff', fontSize: 20, fontWeight: '700' },
  error:       { color: '#c62828', margin: 16, textAlign: 'center' },
  section:     { margin: 16, marginBottom: 8, fontSize: 14, fontWeight: '700', color: '#555', textTransform: 'uppercase', letterSpacing: 0.6 },
  grid:        { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10, marginBottom: 8 },
  card:        { width: '46%', backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4 },
  cardValue:   { fontSize: 28, fontWeight: '800', marginTop: 6 },
  cardLabel:   { fontSize: 12, color: '#666', marginTop: 4, textAlign: 'center' },
  hint:        { textAlign: 'center', color: '#aaa', fontSize: 11, marginVertical: 20 },
});
