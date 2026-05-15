import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, SectionList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  getMyPrescriptions, getMyVitals, getMyMedicalRecords, getMyProfile,
  Prescription, Vital, MedicalRecord,
} from '../../api/patients';

const PURPLE = '#6a0dad';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function fmtDate(raw?: string) {
  if (!raw) return '';
  const d = raw.split('T')[0].split('-').map(Number);
  return `${String(d[2]).padStart(2,'0')} ${MONTHS[d[1]-1]} ${d[0]}`;
}

// ── Section header ──────────────────────────────────────────────────────────
function SectionHeader({ title, icon }: { title: string; icon: string }) {
  return (
    <View style={s.sectionHeader}>
      <Ionicons name={icon as any} size={16} color={PURPLE} />
      <Text style={s.sectionTitle}>{title}</Text>
    </View>
  );
}

// ── Prescription card ───────────────────────────────────────────────────────
function PrescriptionCard({ item }: { item: Prescription }) {
  const [expanded, setExpanded] = useState(false);
  const title = item.prescription_text
    ? item.prescription_text.substring(0, 60) + (item.prescription_text.length > 60 ? '...' : '')
    : `Prescription – ${fmtDate(item.visit_date || item.created_at)}`;
  return (
    <TouchableOpacity style={s.card} onPress={() => setExpanded(e => !e)} activeOpacity={0.8}>
      <View style={s.cardRow}>
        <View style={[s.iconBox, { backgroundColor: '#e8f5e9' }]}>
          <Ionicons name="document-text" size={20} color="#2e7d32" />
        </View>
        <View style={s.cardBody}>
          <Text style={s.cardTitle} numberOfLines={2}>{title}</Text>
          <Text style={s.cardDate}>{fmtDate(item.visit_date || item.created_at)}</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="#aaa" />
      </View>
      {expanded && (
        <View style={s.expandBody}>
          {!!item.prescription_text && (
            <Text style={s.expandText}>{item.prescription_text}</Text>
          )}
          {!!item.ai_symptoms && (
            <Text style={s.expandNote}><Text style={{fontWeight:'700'}}>Symptoms: </Text>{item.ai_symptoms}</Text>
          )}
          {!!item.ai_meds && (
            <Text style={s.expandNote}><Text style={{fontWeight:'700'}}>Medications: </Text>{item.ai_meds}</Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Vitals card ─────────────────────────────────────────────────────────────
function VitalsCard({ item }: { item: Vital }) {
  const entries = [
    item.bp   ? { label: 'BP',     value: item.bp,              icon: 'heart' }        : null,
    item.hr   ? { label: 'Pulse',  value: `${item.hr} bpm`,     icon: 'pulse' }        : null,
    item.temp ? { label: 'Temp',   value: `${item.temp} °C`,    icon: 'thermometer' }   : null,
    item.spo2 ? { label: 'SpO2',   value: `${item.spo2}%`,      icon: 'water' }        : null,
    item.weight ? { label: 'Weight', value: `${item.weight} kg`, icon: 'barbell' }      : null,
    item.height ? { label: 'Height', value: `${item.height} cm`, icon: 'resize' }       : null,
  ].filter(Boolean);

  return (
    <View style={s.card}>
      <Text style={s.cardDate}>{fmtDate(item.visit_date || item.created_at)}</Text>
      <View style={s.vitalsGrid}>
        {entries.map((e: any, i) => (
          <View key={i} style={s.vitalItem}>
            <Ionicons name={e.icon} size={14} color={PURPLE} />
            <Text style={s.vitalLabel}>{e.label}</Text>
            <Text style={s.vitalValue}>{e.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ── Medical record card ──────────────────────────────────────────────────────
function RecordCard({ item }: { item: MedicalRecord }) {
  return (
    <View style={s.card}>
      <View style={s.cardRow}>
        <View style={[s.iconBox, { backgroundColor: '#e3f2fd' }]}>
          <Ionicons name="folder-open" size={20} color="#1565c0" />
        </View>
        <View style={s.cardBody}>
          <Text style={s.cardTitle}>{item.title}</Text>
          <Text style={s.cardSub}>{item.record_type}</Text>
          <Text style={s.cardDate}>{fmtDate(item.visit_date || item.created_at)}</Text>
        </View>
      </View>
      {!!item.description && <Text style={s.expandText}>{item.description}</Text>}
    </View>
  );
}

// ── Main Screen ──────────────────────────────────────────────────────────────
export default function MedicalRecordsScreen() {
  const { t } = useTranslation();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [vitals, setVitals] = useState<Vital[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const profile = await getMyProfile().catch(() => null);
      const pid = profile?.id;
      const [p, v, r] = await Promise.allSettled([
        getMyPrescriptions(pid),
        getMyVitals(pid),
        getMyMedicalRecords(pid),
      ]);
      if (p.status === 'fulfilled') setPrescriptions(p.value);
      if (v.status === 'fulfilled') setVitals(v.value);
      if (r.status === 'fulfilled') setRecords(r.value);
      setError('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const sections = [
    prescriptions.length > 0 ? {
      key: 'rx', title: t('home.prescriptions'), icon: 'document-text',
      data: prescriptions.slice(0, 10),
      renderItem: ({ item }: any) => <PrescriptionCard item={item} />,
    } : null,
    vitals.length > 0 ? {
      key: 'vt', title: t('home.vitals'), icon: 'pulse',
      data: vitals.slice(0, 5),
      renderItem: ({ item }: any) => <VitalsCard item={item} />,
    } : null,
    records.length > 0 ? {
      key: 'mr', title: t('records.title'), icon: 'folder-open',
      data: records.slice(0, 10),
      renderItem: ({ item }: any) => <RecordCard item={item} />,
    } : null,
  ].filter(Boolean) as any[];

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={PURPLE} />
        <Text style={s.loadText}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (error || sections.length === 0) {
    return (
      <View style={s.center}>
        <Ionicons name="folder-open-outline" size={56} color="#ccc" />
        <Text style={s.emptyTitle}>{t('records.noRecords')}</Text>
        <Text style={s.emptySub}>Your prescriptions, vitals and medical records will appear here</Text>
        {!!error && <Text style={s.errorText}>{error}</Text>}
        <TouchableOpacity style={s.retryBtn} onPress={() => { setLoading(true); load(); }}>
          <Text style={s.retryText}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item: any) => String(item.id)}
      renderSectionHeader={({ section }) => (
        <SectionHeader title={section.title} icon={section.icon} />
      )}
      renderItem={({ item, section }: any) => section.renderItem({ item })}
      contentContainerStyle={s.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={PURPLE} />}
    />
  );
}

const s = StyleSheet.create({
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5', padding: 24 },
  loadText:     { marginTop: 12, color: '#888' },
  emptyTitle:   { marginTop: 16, fontSize: 18, fontWeight: '700', color: '#888' },
  emptySub:     { marginTop: 8, fontSize: 13, color: '#aaa', textAlign: 'center' },
  errorText:    { marginTop: 8, color: '#c62828', fontSize: 12 },
  retryBtn:     { marginTop: 16, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8, backgroundColor: PURPLE },
  retryText:    { color: '#fff', fontWeight: '700' },
  list:         { padding: 16, paddingBottom: 40 },
  sectionHeader:{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, marginBottom: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: PURPLE, textTransform: 'uppercase', letterSpacing: 0.5 },
  card:         { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  cardRow:      { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox:      { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cardBody:     { flex: 1 },
  cardTitle:    { fontSize: 14, fontWeight: '700', color: '#222' },
  cardSub:      { fontSize: 12, color: PURPLE, marginTop: 2 },
  cardDate:     { fontSize: 11, color: '#aaa', marginTop: 2 },
  expandBody:   { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  expandText:   { fontSize: 13, color: '#444', lineHeight: 20, marginTop: 8 },
  expandNote:   { fontSize: 12, color: '#888', marginTop: 8, fontStyle: 'italic' },
  medRow:       { marginBottom: 8, padding: 8, backgroundColor: '#f9f6ff', borderRadius: 8 },
  medName:      { fontSize: 13, fontWeight: '700', color: '#333' },
  medDetail:    { fontSize: 12, color: '#666', marginTop: 2 },
  medInstr:     { fontSize: 11, color: '#888', marginTop: 2, fontStyle: 'italic' },
  vitalsGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  vitalItem:    { width: '30%', backgroundColor: '#f9f6ff', borderRadius: 8, padding: 8, alignItems: 'center' },
  vitalLabel:   { fontSize: 10, color: '#888', marginTop: 4 },
  vitalValue:   { fontSize: 12, fontWeight: '700', color: '#333', marginTop: 2, textAlign: 'center' },
});
