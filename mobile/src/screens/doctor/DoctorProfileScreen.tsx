import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import { getDoctorProfile, updateDoctorProfile, DoctorProfile } from '../../api/doctors';

const BLUE = '#1565c0';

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

function EditField({
  label, value, onChangeText, placeholder, keyboardType, multiline,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  placeholder?: string; keyboardType?: any; multiline?: boolean;
}) {
  return (
    <View style={s.editFieldWrap}>
      <Text style={s.editLabel}>{label}</Text>
      <TextInput
        style={[s.editInput, multiline && { height: 90, textAlignVertical: 'top' }]}
        value={value} onChangeText={onChangeText}
        placeholder={placeholder ?? label} placeholderTextColor="#bbb"
        keyboardType={keyboardType ?? 'default'} multiline={multiline} autoCorrect={false}
      />
    </View>
  );
}

export default function DoctorProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { t } = useTranslation();

  const [profile, setProfile]       = useState<DoctorProfile | null>(null);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState('');

  // Edit mode
  const [editMode, setEditMode]           = useState(false);
  const [saving, setSaving]               = useState(false);
  const [saveError, setSaveError]         = useState('');
  const [eFirstName, setEFirstName]       = useState('');
  const [eLastName, setELastName]         = useState('');
  const [eEmail, setEEmail]               = useState('');
  const [ePhone, setEPhone]               = useState('');
  const [eSpecialization, setESpec]       = useState('');
  const [eExperience, setEExp]            = useState('');
  const [eQualification, setEQual]        = useState('');
  const [eRegNo, setERegNo]               = useState('');
  const [eClinic, setEClinic]             = useState('');
  const [eAbout, setEAbout]               = useState('');

  const loadData = useCallback(async () => {
    try {
      const p = await getDoctorProfile();
      setProfile(p);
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

  const enterEdit = () => {
    if (!profile) return;
    setEFirstName(profile.firstName ?? '');
    setELastName(profile.lastName ?? '');
    setEEmail(profile.email ?? user?.email ?? '');
    setEPhone(profile.phone ?? user?.phone ?? '');
    setESpec(profile.specialization ?? '');
    setEExp(profile.experience != null ? String(profile.experience) : '');
    setEQual(profile.qualification ?? '');
    setERegNo(profile.registrationNumber ?? '');
    setEClinic(profile.clinicAddress ?? '');
    setEAbout(profile.about ?? '');
    setSaveError('');
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!eFirstName.trim() || !eLastName.trim()) {
      setSaveError('First name and last name are required.'); return;
    }
    setSaving(true); setSaveError('');
    try {
      const updated = await updateDoctorProfile({
        firstName: eFirstName.trim(), lastName: eLastName.trim(),
        email: eEmail.trim() || undefined,
        phone: ePhone.trim() || undefined,
        specialization: eSpecialization.trim() || undefined,
        experience: eExperience.trim() ? Number(eExperience.trim()) : undefined,
        qualification: eQualification.trim() || undefined,
        registrationNumber: eRegNo.trim() || undefined,
        clinicAddress: eClinic.trim() || undefined,
        about: eAbout.trim() || undefined,
      });
      setProfile(updated);
      updateUser({ ...user!, firstName: updated.firstName, lastName: updated.lastName,
        email: updated.email ?? user?.email ?? '', phone: updated.phone ?? user?.phone });
      setEditMode(false);
    } catch (e: any) {
      setSaveError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('profile.signOut'), 'Are you sure you want to sign out?', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.signOut'), style: 'destructive', onPress: logout },
    ]);
  };

  if (loading) return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={BLUE} />
      <Text style={s.loadingText}>{t('common.loading')}</Text>
    </View>
  );

  if (error && !profile) return (
    <View style={s.center}>
      <Text style={s.errorTitle}>{t('common.error')}</Text>
      <Text style={s.errorMsg}>{error}</Text>
      <TouchableOpacity style={[s.retryBtn, { backgroundColor: BLUE }]} onPress={loadData}>
        <Text style={s.retryText}>{t('common.retry')}</Text>
      </TouchableOpacity>
    </View>
  );

  const fullName = profile
    ? `Dr. ${profile.firstName || ''} ${profile.lastName || ''}`.trim()
    : `Dr. ${user?.firstName ?? ''}`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={s.scroll} contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={BLUE} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner */}
        <View style={[s.banner, { backgroundColor: BLUE }]}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>
              {profile?.firstName?.charAt(0)?.toUpperCase() ?? 'D'}
              {profile?.lastName?.charAt(0)?.toUpperCase() ?? ''}
            </Text>
          </View>
          <Text style={s.name}>{fullName}</Text>
          {profile?.specialization && <Text style={s.roleText}>{profile.specialization}</Text>}
          {profile?.department && !profile?.specialization && <Text style={s.roleText}>{profile.department}</Text>}
          {!editMode ? (
            <TouchableOpacity style={s.editBannerBtn} onPress={enterEdit}>
              <Ionicons name="pencil" size={15} color={BLUE} />
              <Text style={[s.editBannerTxt, { color: BLUE }]}>{t('edit.editProfile')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={s.editBannerRow}>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color={BLUE} /> : <Text style={[s.saveBtnTxt, { color: BLUE }]}>{t('edit.save')}</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.cancelBtn} onPress={() => { setEditMode(false); setSaveError(''); }} disabled={saving}>
                <Text style={s.cancelBtnTxt}>{t('common.cancel')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {!!saveError && <View style={s.errBox}><Text style={s.errTxt}>{saveError}</Text></View>}

        {/* Personal info */}
        {!editMode ? (
          <SectionCard title={t('profile.personalInfo')}>
            <InfoRow label="Email"  value={profile?.email ?? user?.email} />
            <InfoRow label="Phone"  value={profile?.phone ?? user?.phone} />
          </SectionCard>
        ) : (
          <SectionCard title={t('profile.personalInfo')}>
            <View style={s.row2}>
              <View style={{ flex: 1 }}><EditField label="First Name *" value={eFirstName} onChangeText={setEFirstName} /></View>
              <View style={{ flex: 1, marginLeft: 8 }}><EditField label="Last Name *" value={eLastName} onChangeText={setELastName} /></View>
            </View>
            <EditField label="Email" value={eEmail} onChangeText={setEEmail} keyboardType="email-address" />
            <EditField label="Phone" value={ePhone} onChangeText={setEPhone} keyboardType="phone-pad" />
          </SectionCard>
        )}

        {/* Professional details */}
        {!editMode ? (
          <SectionCard title={t('drprofile.professional')}>
            <InfoRow label={t('drprofile.specialization')} value={profile?.specialization} />
            <InfoRow label={t('drprofile.experience')}     value={profile?.experience != null ? `${profile.experience} years` : undefined} />
            <InfoRow label={t('drprofile.qualification')}  value={profile?.qualification} />
            <InfoRow label={t('drprofile.regNo')}          value={profile?.registrationNumber} />
            <InfoRow label={t('drprofile.clinic')}         value={profile?.clinicAddress} />
            {profile?.about ? (
              <View style={{ marginTop: 8 }}>
                <Text style={[s.infoLabel, { marginBottom: 4 }]}>{t('drprofile.about')}</Text>
                <Text style={s.aboutText}>{profile.about}</Text>
              </View>
            ) : null}
          </SectionCard>
        ) : (
          <SectionCard title={t('drprofile.professional')}>
            <EditField label={t('drprofile.specialization')} value={eSpecialization} onChangeText={setESpec} placeholder="e.g. Cardiology" />
            <EditField label={t('drprofile.experience')} value={eExperience} onChangeText={setEExp} keyboardType="numeric" placeholder="Years of experience" />
            <EditField label={t('drprofile.qualification')} value={eQualification} onChangeText={setEQual} placeholder="e.g. MBBS, MD" />
            <EditField label={t('drprofile.regNo')} value={eRegNo} onChangeText={setERegNo} placeholder="Medical Council Registration No." />
            <EditField label={t('drprofile.clinic')} value={eClinic} onChangeText={setEClinic} />
            <EditField label={t('drprofile.about')} value={eAbout} onChangeText={setEAbout} multiline placeholder="Brief professional bio..." />
          </SectionCard>
        )}

        {/* Language */}
        <View style={s.langSection}>
          <Text style={s.langLabel}>{t('nav.language')}</Text>
          <LanguageSwitcher accentColor={BLUE} />
        </View>

        <TouchableOpacity style={[s.logoutBtn, { borderColor: '#e53935' }]} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={s.logoutText}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
        <Text style={s.versionText}>GeoMedico v1.0.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll:        { flex: 1, backgroundColor: '#f0f4ff' },
  scrollContent: { paddingBottom: 40 },
  center:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f0f4ff' },
  loadingText: { marginTop: 12, color: '#888', fontSize: 14 },
  errorTitle:  { fontSize: 18, fontWeight: '700', color: '#c62828', marginBottom: 8 },
  errorMsg:    { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16 },
  retryBtn:    { borderRadius: 10, paddingHorizontal: 28, paddingVertical: 12 },
  retryText:   { color: '#fff', fontWeight: '700' },

  banner: { paddingTop: 32, paddingBottom: 28, alignItems: 'center' },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText:  { color: '#fff', fontSize: 28, fontWeight: '800' },
  name:        { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 3 },
  roleText:    { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 8 },

  editBannerBtn: {
    flexDirection: 'row', alignItems: 'center', marginTop: 12,
    backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7, gap: 5,
  },
  editBannerTxt: { fontWeight: '700', fontSize: 13 },
  editBannerRow: { flexDirection: 'row', marginTop: 12, gap: 10 },
  saveBtn: { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8, minWidth: 120, alignItems: 'center' },
  saveBtnTxt:   { fontWeight: '800', fontSize: 13 },
  cancelBtn:    { backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  cancelBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },

  errBox: { backgroundColor: '#ffebee', marginHorizontal: 16, marginTop: 10, borderRadius: 10, padding: 12 },
  errTxt: { color: '#c62828', fontSize: 13 },
  row2:   { flexDirection: 'row' },

  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: BLUE, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12 },
  infoRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: '#e8eeff' },
  infoLabel:{ fontSize: 13, color: '#888', flex: 1 },
  infoValue:{ fontSize: 13, color: '#1a1a2e', fontWeight: '600', flex: 2, textAlign: 'right' },
  aboutText:{ fontSize: 13, color: '#444', lineHeight: 20 },

  editFieldWrap: { marginBottom: 10 },
  editLabel:     { fontSize: 12, color: '#888', marginBottom: 4, fontWeight: '600' },
  editInput: {
    borderWidth: 1, borderColor: '#c5d5f5', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: '#1a1a2e', backgroundColor: '#f5f8ff',
  },

  langSection: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#dde8ff',
  },
  langLabel:   { fontSize: 14, fontWeight: '700', color: '#444' },
  logoutBtn: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1.5,
  },
  logoutText:  { color: '#e53935', fontWeight: '700', fontSize: 15 },
  versionText: { textAlign: 'center', color: '#ccc', fontSize: 11, marginTop: 20 },
});
