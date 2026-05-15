import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import {
  getMyProfile,
  getAbhaCardStatus,
  getAbhaCard,
  PatientProfile,
  AbhaCardStatus,
} from '../../api/patients';

const PURPLE = '#6a0dad';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/** Parse YYYY-MM-DD or ISO string without timezone conversion so the DB date is shown as-is */
function formatDate(raw: string): string {
  const datePart = raw.split('T')[0]; // '1978-07-01'
  const parts = datePart.split('-');
  if (parts.length !== 3) return raw;
  const [y, m, d] = parts.map(Number);
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`;
}

// ── Small reusable components ──────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.sectionCard}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Chip({ label, color = PURPLE }: { label: string; color?: string }) {
  return (
    <View style={[s.chip, { borderColor: color, backgroundColor: color + '18' }]}>
      <Text style={[s.chipText, { color }]}>{label}</Text>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────

export default function PatientProfileScreen() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

  const [profile, setProfile]           = useState<PatientProfile | null>(null);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [error, setError]               = useState('');

  const [abhaStatus, setAbhaStatus]     = useState<AbhaCardStatus | null>(null);
  const [abhaCardImg, setAbhaCardImg]   = useState<string | null>(null);
  const [abhaLoading, setAbhaLoading]   = useState(false);
  const [abhaError, setAbhaError]       = useState('');

  // ── Load profile + ABHA status ───────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [p, status] = await Promise.all([
        getMyProfile(),
        getAbhaCardStatus().catch(() => null),
      ]);
      setProfile(p);
      setAbhaStatus(status);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  // ── Download ABHA Card ───────────────────────────────────────────────────
  const handleDownloadAbhaCard = async () => {
    setAbhaLoading(true);
    setAbhaError('');
    try {
      const card = await getAbhaCard();
      setAbhaCardImg(card);
    } catch (e: any) {
      setAbhaError(e.message || 'Failed to fetch ABHA card');
    } finally {
      setAbhaLoading(false);
    }
  };

  // ── Logout confirm ───────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert(t('profile.signOut'), 'Are you sure you want to sign out?', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.signOut'), style: 'destructive', onPress: logout },
    ]);
  };

  // ── Loading state ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={PURPLE} />
        <Text style={s.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (error && !profile) {
    return (
      <View style={s.center}>
        <Text style={s.errorTitle}>{t('common.error')}</Text>
        <Text style={s.errorMsg}>{error}</Text>
        <TouchableOpacity style={s.retryBtn} onPress={loadData}>
          <Text style={s.retryText}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fullName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim()
    : user?.firstName ?? '';

  return (
    <ScrollView
      style={s.scroll}
      contentContainerStyle={s.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
    >
      {/* ── Avatar banner ── */}
      <View style={s.banner}>
        {profile?.avatar || profile?.avatarUrl || user?.avatarUrl ? (
          <Image
            source={{ uri: profile?.avatar ?? profile?.avatarUrl ?? (user as any)?.avatarUrl }}
            style={s.avatarImg}
          />
        ) : (
          <View style={s.avatar}>
            <Text style={s.avatarText}>
              {(profile?.firstName?.charAt(0) ?? fullName.charAt(0)).toUpperCase()}
              {profile?.lastName?.charAt(0)?.toUpperCase() ?? ''}
            </Text>
          </View>
        )}
        <Text style={s.name}>{fullName}</Text>
        <Text style={s.role}>Patient</Text>
        {profile?.bloodGroup && <Chip label={`Blood: ${profile.bloodGroup}`} color="#c62828" />}
      </View>

      {/* ── Personal info ── */}
      <SectionCard title={t('profile.personalInfo')}>
        <InfoRow label="Email"          value={profile?.email ?? user?.email} />
        <InfoRow label="Phone"          value={profile?.phone ?? user?.phone} />
        <InfoRow label="Date of Birth"  value={profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : undefined} />
        <InfoRow label="Gender"         value={profile?.gender} />
        <InfoRow label="Blood Group"    value={profile?.bloodGroup} />
      </SectionCard>

      {/* ── Address ── */}
      {(profile?.address || profile?.city) && (
        <SectionCard title="Address">
          <InfoRow label="Address" value={profile?.address} />
          <InfoRow label="City"    value={profile?.city} />
          <InfoRow label="State"   value={profile?.state} />
          <InfoRow label="Pincode" value={profile?.pincode} />
        </SectionCard>
      )}

      {/* ── Emergency contact ── */}
      {profile?.emergencyContact?.name && (
        <SectionCard title="Emergency Contact">
          <InfoRow label="Name"         value={profile?.emergencyContact?.name} />
          <InfoRow label="Relationship" value={profile?.emergencyContact?.relationship} />
          <InfoRow label="Phone"        value={profile?.emergencyContact?.phone} />
        </SectionCard>
      )}

      {/* ── ABHA Health Account ── */}
      {(abhaStatus?.abhaNumber || abhaStatus?.hasCard) && (
        <View style={s.abhaCard}>
          <View style={s.abhaHeader}>
            <Text style={s.abhaTitle}>ABHA Health Account</Text>
            <View style={s.linkedBadge}>
              <Text style={s.linkedBadgeText}>✓ Linked</Text>
            </View>
          </View>

          {abhaStatus?.abhaNumber && (
            <Text style={s.abhaNumber}>{abhaStatus.abhaNumber}</Text>
          )}
          {abhaStatus?.abhaAddress && (
            <Text style={s.abhaAddress}>{abhaStatus.abhaAddress}</Text>
          )}

          {abhaError ? (
            <Text style={s.abhaError}>{abhaError}</Text>
          ) : null}

          {abhaCardImg ? (
            <View>
              <Image
                source={{ uri: abhaCardImg }}
                style={s.abhaImage}
                resizeMode="contain"
              />
              <TouchableOpacity style={s.abhaCloseBtn} onPress={() => setAbhaCardImg(null)}>
                <Text style={s.abhaCloseBtnText}>Close Preview</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[s.abhaBtn, abhaLoading && s.abhaBtnDisabled]}
              onPress={handleDownloadAbhaCard}
              disabled={abhaLoading}
            >
              {abhaLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={s.abhaBtnText}>
                  {abhaStatus?.hasCard ? 'View & Download ABHA Card' : 'Try Download ABHA Card'}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── Language ── */}
      <View style={s.langSection}>
        <Text style={s.langLabel}>{t('nav.language')}</Text>
        <LanguageSwitcher accentColor={PURPLE} />
      </View>

      {/* ── Sign out ── */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Text style={s.logoutText}>{t('profile.signOut')}</Text>
      </TouchableOpacity>

      <Text style={s.versionText}>GeoMedico v1.0.0</Text>
    </ScrollView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  scroll:        { flex: 1, backgroundColor: '#f5f0ff' },
  scrollContent: { paddingBottom: 40 },

  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f5f0ff' },
  loadingText: { marginTop: 12, color: '#888', fontSize: 14 },
  errorTitle:  { fontSize: 18, fontWeight: '700', color: '#c62828', marginBottom: 8 },
  errorMsg:    { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16 },
  retryBtn:    { backgroundColor: PURPLE, borderRadius: 10, paddingHorizontal: 28, paddingVertical: 12 },
  retryText:   { color: '#fff', fontWeight: '700' },

  // Banner
  banner: {
    backgroundColor: PURPLE,
    paddingTop: 32, paddingBottom: 28, alignItems: 'center',
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarImg: {
    width: 80, height: 80, borderRadius: 40,
    marginBottom: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  name:  { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 3 },
  role:  { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 8 },
  chip: {
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 4, marginTop: 4,
  },
  chipText: { fontSize: 12, fontWeight: '700' },

  // Section cards
  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14,
    borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: PURPLE,
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: '#f0ebff',
  },
  infoLabel: { fontSize: 13, color: '#888', flex: 1 },
  infoValue: { fontSize: 13, color: '#1a1a2e', fontWeight: '600', flex: 2, textAlign: 'right' },

  // ABHA card
  abhaCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14,
    borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: '#4caf50',
    shadowColor: '#4caf50', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  abhaHeader:      { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  abhaTitle:       { fontSize: 14, fontWeight: '700', color: '#2e7d32', flex: 1 },
  linkedBadge:     { backgroundColor: '#e8f5e9', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  linkedBadgeText: { color: '#2e7d32', fontSize: 11, fontWeight: '700' },
  abhaNumber:      { fontSize: 16, fontWeight: '800', color: '#1a1a2e', fontFamily: 'monospace', marginBottom: 2 },
  abhaAddress:     { fontSize: 12, color: '#666', marginBottom: 12 },
  abhaError:       { color: '#c62828', fontSize: 13, marginBottom: 8 },
  abhaImage:       { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  abhaBtn: {
    backgroundColor: '#4caf50', borderRadius: 10,
    paddingVertical: 12, alignItems: 'center', marginTop: 4,
  },
  abhaBtnDisabled: { opacity: 0.6 },
  abhaBtnText:     { color: '#fff', fontWeight: '700', fontSize: 14 },
  abhaCloseBtn:    { alignItems: 'center', paddingVertical: 8 },
  abhaCloseBtnText:{ color: '#888', fontSize: 13 },

  // Language
  langSection: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16,
    borderWidth: 1, borderColor: '#e8e0f5',
  },
  langLabel: { fontSize: 14, fontWeight: '700', color: '#444' },

  // Logout
  logoutBtn: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20,
    borderRadius: 12, paddingVertical: 14, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#e53935',
  },
  logoutText: { color: '#e53935', fontWeight: '700', fontSize: 15 },

  versionText: { textAlign: 'center', color: '#ccc', fontSize: 11, marginTop: 20 },
});
