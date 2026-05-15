import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, StatusBar, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import LanguageSwitcher from '../../components/LanguageSwitcher';

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'RoleSelect'> };

const { width } = Dimensions.get('window');
const TILE_W = (width - 48) / 2;   // 2-column grid with padding

interface Role {
  key: string;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
}

const ROLES: Role[] = [
  {
    key: 'patient',
    label: 'Patient',
    subtitle: 'Book appointments, view records',
    icon: 'person',
    color: '#6a0dad',
    bg: '#f3e8ff',
  },
  {
    key: 'doctor',
    label: 'Doctor',
    subtitle: 'Manage consultations & prescriptions',
    icon: 'medkit',
    color: '#1565c0',
    bg: '#e3f2fd',
  },
  {
    key: 'hospital_admin',
    label: 'Hospital Admin',
    subtitle: 'Manage hospital & departments',
    icon: 'business',
    color: '#00695c',
    bg: '#e0f2f1',
  },
  {
    key: 'lab',
    label: 'Lab',
    subtitle: 'Process lab tests & reports',
    icon: 'flask',
    color: '#e65100',
    bg: '#fff3e0',
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy',
    subtitle: 'Dispense medicines & manage stock',
    icon: 'medical',
    color: '#ad1457',
    bg: '#fce4ec',
  },
  {
    key: 'ambulance',
    label: 'Ambulance Driver',
    subtitle: 'Track & manage emergency trips',
    icon: 'car-sport',
    color: '#c62828',
    bg: '#ffebee',
  },
  {
    key: 'asha',
    label: 'Asha Didi',
    subtitle: 'Community health worker portal',
    icon: 'heart',
    color: '#558b2f',
    bg: '#f1f8e9',
  },
];

export default function RoleSelectScreen({ navigation }: Props) {
  const { t } = useTranslation();

  const handleSelect = (role: Role) => {
    // Use translated label for the login screen pill
    const translatedLabel = t(`role.${role.key === 'hospital_admin' ? 'hospital' : role.key}.label` as any, role.label);
    navigation.navigate('Login', { role: role.key, roleLabel: translatedLabel, roleColor: role.color });
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />

      {/* Header */}
      <View style={s.header}>
        <Image
          source={require('../../../assets/logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <Text style={s.tagline}>{t('role.select.title')}</Text>
        <Text style={s.sub}>{t('role.select.sub')}</Text>
        <View style={s.langRow}>
          <LanguageSwitcher accentColor="#a78bfa" />
        </View>
      </View>

      {/* Role tiles */}
      <ScrollView
        contentContainerStyle={s.grid}
        showsVerticalScrollIndicator={false}
      >
        {ROLES.map((role) => (
          <TouchableOpacity
            key={role.key}
            style={[s.tile, { backgroundColor: role.bg, borderColor: role.color + '44' }]}
            activeOpacity={0.82}
            onPress={() => handleSelect(role)}
          >
            <View style={[s.iconCircle, { backgroundColor: role.color + '18' }]}>
              <Ionicons name={role.icon} size={30} color={role.color} />
            </View>
            <Text style={[s.tileLabel, { color: role.color }]}>
              {t(`role.${role.key === 'hospital_admin' ? 'hospital' : role.key}.label` as any, role.label)}
            </Text>
            <Text style={s.tileSub} numberOfLines={2}>
              {t(`role.${role.key === 'hospital_admin' ? 'hospital' : role.key}.sub` as any, role.subtitle)}
            </Text>
            <View style={[s.tileArrow, { backgroundColor: role.color }]}>
              <Ionicons name="arrow-forward" size={13} color="#fff" />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={s.footer}>GeoMedico · Medical SaaS Solutions</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root:       { flex: 1, backgroundColor: '#f8f7fc' },
  header:     { backgroundColor: '#1a1a2e', paddingTop: 54, paddingBottom: 28, alignItems: 'center', paddingHorizontal: 24 },
  logo:       { width: 160, height: 60, marginBottom: 12 },
  tagline:    { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 0.3 },
  sub:        { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 4 },
  langRow:    { marginTop: 14 },
  grid:       { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 12, justifyContent: 'center', paddingBottom: 24 },
  tile:       { width: TILE_W, borderRadius: 16, padding: 16, borderWidth: 1.5, elevation: 2, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  iconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  tileLabel:  { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  tileSub:    { fontSize: 11, color: '#777', lineHeight: 15, marginBottom: 10 },
  tileArrow:  { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  footer:     { textAlign: 'center', color: '#bbb', fontSize: 11, paddingBottom: 20 },
});
