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
import { getHospitalProfile, updateHospitalProfile, HospitalProfile } from '../../api/hospitals';

const TEAL = '#00695c';

const HOSPITAL_TYPES = ['Government', 'Private', 'Trust / NGO', 'Clinic', 'Nursing Home', 'Diagnostic Centre'];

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

export default function HospitalProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { t } = useTranslation();

  const [profile, setProfile]       = useState<HospitalProfile | null>(null);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState('');

  // Edit mode
  const [editMode, setEditMode]         = useState(false);
  const [saving, setSaving]             = useState(false);
  const [saveError, setSaveError]       = useState('');
  const [eHospName, setEHospName]       = useState('');
  const [eEmail, setEEmail]             = useState('');
  const [ePhone, setEPhone]             = useState('');
  const [eAddress, setEAddress]         = useState('');
  const [eCity, setECity]               = useState('');
  const [eState, setEState]             = useState('');
  const [ePincode, setEPincode]         = useState('');
  const [eWebsite, setEWebsite]         = useState('');
  const [eRegNo, setERegNo]             = useState('');
  const [eType, setEType]               = useState('');
  const [eFacilities, setEFacilities]   = useState('');
  const [eAbout, setEAbout]             = useState('');

  const loadData = useCallback(async () => {
    try {
      const p = await getHospitalProfile();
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
    setEHospName(profile.hospitalName ?? profile.name ?? '');
    setEEmail(profile.email ?? user?.email ?? '');
    setEPhone(profile.phone ?? user?.phone ?? '');
    setEAddress(profile.address ?? '');
    setECity(profile.city ?? '');
    setEState(profile.state ?? '');
    setEPincode(profile.pincode ?? '');
    setEWebsite(profile.website ?? '');
    setERegNo(profile.registrationNumber ?? '');
    setEType(profile.type ?? '');
    setEFacilities(profile.facilities ?? '');
    setEAbout(profile.about ?? '');
    setSaveError('');
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!eHospName.trim()) { setSaveError('Hospital name is required.'); return; }
    setSaving(true); setSaveError('');
    try {
      const updated = await updateHospitalProfile({
        hospitalName: eHospName.trim(),
        email: eEmail.trim() || undefined,
        phone: ePhone.trim() || undefined,
        address: eAddress.trim() || undefined,
        city: eCity.trim() || undefined,
        state: eState.trim() || undefined,
        pincode: ePincode.trim() || undefined,
        website: eWebsite.trim() || undefined,
        registrationNumber: eRegNo.trim() || undefined,
        type: eType.trim() || undefined,
        facilities: eFacilities.trim() || undefined,
        about: eAbout.trim() || undefined,
      });
      setProfile(updated);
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
      <ActivityIndicator size="large" color={TEAL} />
      <Text style={s.loadingText}>{t('common.loading')}</Text>
    </View>
  );

  if (error && !profile) return (
    <View style={s.center}>
      <Text style={s.errorTitle}>{t('common.error')}</Text>
      <Text style={s.errorMsg}>{error}</Text>
      <TouchableOpacity style={[s.retryBtn, { backgroundColor: TEAL }]} onPress={loadData}>
        <Text style={s.retryText}>{t('common.retry')}</Text>
      </TouchableOpacity>
    </View>
  );

  const displayName = profile?.hospitalName ?? profile?.name ?? 'Hospital';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={s.scroll} contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TEAL} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner */}
        <View style={[s.banner, { backgroundColor: TEAL }]}>
          <View style={s.avatar}>
            <Ionicons name="business" size={36} color="#fff" />
          </View>
          <Text style={s.name}>{displayName}</Text>
          {profile?.type && <Text style={s.roleText}>{profile.type}</Text>}
          {profile?.city && <Text style={s.roleText}>{profile.city}{profile.state ? `, ${profile.state}` : ''}</Text>}
          {!editMode ? (
            <TouchableOpacity style={s.editBannerBtn} onPress={enterEdit}>
              <Ionicons name="pencil" size={15} color={TEAL} />
              <Text style={[s.editBannerTxt, { color: TEAL }]}>{t('edit.editProfile')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={s.editBannerRow}>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color={TEAL} /> : <Text style={[s.saveBtnTxt, { color: TEAL }]}>{t('edit.save')}</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.cancelBtn} onPress={() => { setEditMode(false); setSaveError(''); }} disabled={saving}>
                <Text style={s.cancelBtnTxt}>{t('common.cancel')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {!!saveError && <View style={s.errBox}><Text style={s.errTxt}>{saveError}</Text></View>}

        {/* Hospital details */}
        {!editMode ? (
          <SectionCard title={t('hprofile.details')}>
            <InfoRow label={t('hprofile.hospitalName')} value={profile?.hospitalName ?? profile?.name} />
            <InfoRow label={t('hprofile.type')}         value={profile?.type} />
            <InfoRow label={t('hprofile.regNo')}        value={profile?.registrationNumber} />
            {profile?.about ? (
              <View style={{ marginTop: 8 }}>
                <Text style={[s.infoLabel, { marginBottom: 4 }]}>{t('hprofile.about')}</Text>
                <Text style={s.aboutText}>{profile.about}</Text>
              </View>
            ) : null}
          </SectionCard>
        ) : (
          <SectionCard title={t('hprofile.details')}>
            <EditField label={`${t('hprofile.hospitalName')} *`} value={eHospName} onChangeText={setEHospName} />
            <View style={s.row2}>
              {HOSPITAL_TYPES.map((ht) => (
                <TouchableOpacity
                  key={ht}
                  style={[s.typeChip, eType === ht && { backgroundColor: TEAL, borderColor: TEAL }]}
                  onPress={() => setEType(ht)}
                >
                  <Text style={[s.typeChipTxt, eType === ht && { color: '#fff' }]}>{ht}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <EditField label={t('hprofile.regNo')} value={eRegNo} onChangeText={setERegNo} />
            <EditField label={t('hprofile.about')} value={eAbout} onChangeText={setEAbout} multiline placeholder="Brief description of the hospital..." />
          </SectionCard>
        )}

        {/* Contact */}
        {!editMode ? (
          <SectionCard title={t('hprofile.contact')}>
            <InfoRow label="Email"   value={profile?.email} />
            <InfoRow label="Phone"   value={profile?.phone} />
            <InfoRow label="Website" value={profile?.website} />
            <InfoRow label="Address" value={profile?.address} />
            <InfoRow label="City"    value={profile?.city} />
            <InfoRow label="State"   value={profile?.state} />
            <InfoRow label="Pincode" value={profile?.pincode} />
          </SectionCard>
        ) : (
          <SectionCard title={t('hprofile.contact')}>
            <EditField label="Email"   value={eEmail}   onChangeText={setEEmail}   keyboardType="email-address" />
            <EditField label="Phone"   value={ePhone}   onChangeText={setEPhone}   keyboardType="phone-pad" />
            <EditField label="Website" value={eWebsite} onChangeText={setEWebsite} keyboardType="url" placeholder="https://" />
            <EditField label="Address" value={eAddress} onChangeText={setEAddress} />
            <View style={s.row2}>
              <View style={{ flex: 1 }}><EditField label="City"  value={eCity}    onChangeText={setECity} /></View>
              <View style={{ flex: 1, marginLeft: 8 }}><EditField label="State" value={eState} onChangeText={setEState} /></View>
            </View>
            <EditField label="Pincode" value={ePincode} onChangeText={setEPincode} keyboardType="numeric" />
          </SectionCard>
        )}

        {/* Facilities */}
        {!editMode ? (
          profile?.facilities ? (
            <SectionCard title={t('hprofile.facilities')}>
              <Text style={s.aboutText}>{profile.facilities}</Text>
            </SectionCard>
          ) : null
        ) : (
          <SectionCard title={t('hprofile.facilities')}>
            <EditField
              label={t('hprofile.facilities')}
              value={eFacilities} onChangeText={setEFacilities} multiline
              placeholder="e.g. ICU, Operation Theatre, Blood Bank, X-Ray, MRI..."
            />
          </SectionCard>
        )}

        {/* Language */}
        <View style={s.langSection}>
          <Text style={s.langLabel}>{t('nav.language')}</Text>
          <LanguageSwitcher accentColor={TEAL} />
        </View>

        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={s.logoutText}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
        <Text style={s.versionText}>GeoMedico v1.0.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll:        { flex: 1, backgroundColor: '#f0faf8' },
  scrollContent: { paddingBottom: 40 },
  center:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f0faf8' },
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
  name:        { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 3, textAlign: 'center', paddingHorizontal: 16 },
  roleText:    { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 4 },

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
  row2:   { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },

  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: TEAL, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12 },
  infoRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: '#e0f2f1' },
  infoLabel:{ fontSize: 13, color: '#888', flex: 1 },
  infoValue:{ fontSize: 13, color: '#1a1a2e', fontWeight: '600', flex: 2, textAlign: 'right' },
  aboutText:{ fontSize: 13, color: '#444', lineHeight: 20 },

  typeChip: {
    borderWidth: 1, borderColor: '#b2dfdb', borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  typeChipTxt: { fontSize: 12, color: TEAL, fontWeight: '600' },

  editFieldWrap: { marginBottom: 10 },
  editLabel:     { fontSize: 12, color: '#888', marginBottom: 4, fontWeight: '600' },
  editInput: {
    borderWidth: 1, borderColor: '#b2dfdb', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: '#1a1a2e', backgroundColor: '#f5fffe',
  },

  langSection: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#b2dfdb',
  },
  langLabel:   { fontSize: 14, fontWeight: '700', color: '#444' },
  logoutBtn: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#e53935',
  },
  logoutText:  { color: '#e53935', fontWeight: '700', fontSize: 15 },
  versionText: { textAlign: 'center', color: '#ccc', fontSize: 11, marginTop: 20 },
});
