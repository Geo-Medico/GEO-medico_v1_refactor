import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getAshaPatients, AshaPatient } from '../../api/asha';

const GREEN = '#2e7d32';

export default function AshaPatientsScreen() {
  const { user } = useAuth();
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [patients, setPatients]   = useState<AshaPatient[]>([]);
  const [search, setSearch]       = useState('');
  const [error, setError]         = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getAshaPatients(user?.email ?? '');
      setPatients(data);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load patients');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.village.toLowerCase().includes(search.toLowerCase()),
  );

  const renderItem = ({ item }: { item: AshaPatient }) => (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name[0].toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.sub}>{item.age}y · {item.gender} · {item.village}</Text>
        {item.phone ? <Text style={styles.sub}>{item.phone}</Text> : null}
      </View>
      <View style={[styles.badge, item.status === 'active' ? styles.active : styles.inactive]}>
        <Text style={[styles.badgeText, item.status === 'active' ? styles.activeText : styles.inactiveText]}>
          {item.status}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={GREEN} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color="#888" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search patients or village…"
          placeholderTextColor="#aaa"
          value={search}
          onChangeText={setSearch}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && filtered.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="people-outline" size={48} color="#ccc" />
          <Text style={styles.empty}>No patients found</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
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
  container:    { flex: 1, backgroundColor: '#f1f8e9' },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  searchRow:    { flexDirection: 'row', alignItems: 'center', margin: 12, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, elevation: 2 },
  searchInput:  { flex: 1, fontSize: 14, color: '#333' },
  error:        { color: '#c62828', margin: 16, textAlign: 'center' },
  empty:        { color: '#bbb', marginTop: 12, fontSize: 14 },
  card:         { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4 },
  avatar:       { width: 44, height: 44, borderRadius: 22, backgroundColor: GREEN, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText:   { color: '#fff', fontSize: 18, fontWeight: '700' },
  info:         { flex: 1 },
  name:         { fontSize: 15, fontWeight: '600', color: '#222' },
  sub:          { fontSize: 12, color: '#666', marginTop: 2 },
  badge:        { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  active:       { backgroundColor: '#e8f5e9' },
  inactive:     { backgroundColor: '#f5f5f5' },
  badgeText:    { fontSize: 11, fontWeight: '600' },
  activeText:   { color: GREEN },
  inactiveText: { color: '#757575' },
});
