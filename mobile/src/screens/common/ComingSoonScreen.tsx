import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';

const ROLE_META: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  doctor:        { label: 'Doctor',          color: '#1565c0', icon: 'medkit' },
  hospital_admin:{ label: 'Hospital Admin',  color: '#00695c', icon: 'business' },
  lab:           { label: 'Lab',             color: '#e65100', icon: 'flask' },
  pharmacy:      { label: 'Pharmacy',        color: '#ad1457', icon: 'medical' },
  ambulance:     { label: 'Ambulance Driver',color: '#c62828', icon: 'car-sport' },
  asha:          { label: 'Asha Didi',       color: '#558b2f', icon: 'heart' },
};

export default function ComingSoonScreen() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const role  = user?.role ?? 'unknown';
  const meta  = ROLE_META[role] ?? { label: role, color: '#6a0dad', icon: 'grid' as any };

  return (
    <View style={s.root}>
      <Image source={require('../../../assets/logo.png')} style={s.logo} resizeMode="contain" />

      <View style={[s.iconCircle, { backgroundColor: meta.color + '18' }]}>
        <Ionicons name={meta.icon} size={48} color={meta.color} />
      </View>

      <View style={[s.pill, { backgroundColor: meta.color }]}>
        <Text style={s.pillTxt}>{meta.label} Portal</Text>
      </View>

      <Text style={s.heading}>{t('comingSoon.heading')}</Text>
      <Text style={s.sub}>
        {t('comingSoon.sub', { role: meta.label })}{'\n'}
        You are logged in as <Text style={{ fontWeight: '800' }}>{user?.firstName} {user?.lastName}</Text>.
      </Text>

      <TouchableOpacity style={[s.logoutBtn, { borderColor: meta.color }]} onPress={logout} activeOpacity={0.8}>
        <Ionicons name="log-out-outline" size={17} color={meta.color} />
        <Text style={[s.logoutTxt, { color: meta.color }]}>{t('comingSoon.signOut')}</Text>
      </TouchableOpacity>

      <Text style={s.footer}>GeoMedico · Medical SaaS Solutions</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root:       { flex: 1, backgroundColor: '#f8f7fc', alignItems: 'center', justifyContent: 'center', padding: 32 },
  logo:       { width: 160, height: 60, marginBottom: 28 },
  iconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  pill:       { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 20, marginBottom: 20 },
  pillTxt:    { color: '#fff', fontWeight: '800', fontSize: 14 },
  heading:    { fontSize: 28, fontWeight: '900', color: '#1a1a2e', marginBottom: 12 },
  sub:        { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  logoutBtn:  { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12, marginBottom: 40 },
  logoutTxt:  { fontSize: 14, fontWeight: '700' },
  footer:     { color: '#bbb', fontSize: 11 },
});
