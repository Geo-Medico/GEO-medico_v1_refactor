import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getAshaVisits, AshaVisit } from '../../api/asha';

const GREEN = '#2e7d32';

const statusColor = (s: string) => {
  switch (s?.toLowerCase()) {
    case 'completed': return { bg: '#e8f5e9', text: GREEN };
    case 'scheduled': return { bg: '#e3f2fd', text: '#1565c0' };
    case 'cancelled': return { bg: '#ffebee', text: '#c62828' };
    default:          return { bg: '#f5f5f5', text: '#757575' };
  }
};

export default function AshaVisitsScreen() {
  const { user } = useAuth();
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visits, setVisits]         = useState<AshaVisit[]>([]);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getAshaVisits(user?.email ?? '');
      setVisits(data);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load visits');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const renderItem = ({ item }: { item: AshaVisit }) => {
    const sc = statusColor(item.status);
    return (
      <View style={styles.card}>
        <View style={styles.dateBox}>
          <Ionicons name="walk" size={20} color={GREEN} />
          <Text style={styles.dateText}>{item.visit_date?.slice(0, 10) ?? '—'}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.patientName}>{item.patient_name || 'Patient'}</Text>
          <Text style={styles.type}>{item.visit_type}</Text>
          {item.notes ? <Text style={styles.notes} numberOfLines={2}>{item.notes}</Text> : null}
        </View>
        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
          <Text style={[styles.badgeText, { color: sc.text }]}>{item.status}</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;
  }

  return (
    <View style={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && visits.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="walk-outline" size={48} color="#ccc" />
          <Text style={styles.empty}>No home visits recorded</Text>
        </View>
      ) : (
        <FlatList
          data={visits}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={GREEN} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f1f8e9' },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error:       { color: '#c62828', margin: 16, textAlign: 'center' },
  empty:       { color: '#bbb', marginTop: 12, fontSize: 14 },
  card:        { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4 },
  dateBox:     { alignItems: 'center', marginRight: 12, minWidth: 48 },
  dateText:    { fontSize: 11, color: '#888', marginTop: 4 },
  info:        { flex: 1 },
  patientName: { fontSize: 15, fontWeight: '600', color: '#222' },
  type:        { fontSize: 12, color: '#666', marginTop: 2 },
  notes:       { fontSize: 12, color: '#888', marginTop: 4 },
  badge:       { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText:   { fontSize: 11, fontWeight: '600' },
});
