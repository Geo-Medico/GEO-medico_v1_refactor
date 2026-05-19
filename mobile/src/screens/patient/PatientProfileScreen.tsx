import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Image, Alert, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import {
  getMyProfile, updateMyProfile, getAbhaCardStatus, getAbhaCard,
  initiateAadhaarOtp, verifyAadhaarOtp,
  PatientProfile, AbhaCardStatus,
} from '../../api/patients';

const PURPLE = '#6a0dad';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDate(raw: string): string {
  const parts = raw.split('T')[0].split('-');
  if (parts.length !== 3) return raw;
  const [y, m, d] = parts.map(Number);
  return `${String(d).padStart(2,'0')} ${MONTHS[m-1]} ${y}`;
}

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
        style={[s.editInput, multiline && { height: 80, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor="#bbb"
        keyboardType={keyboardType ?? 'default'}
        multiline={multiline}
        autoCorrect={false}
      />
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

export default function PatientProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { t } = useTranslation();

  const [profile, setProfile]       = useState<PatientProfile | null>(null);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState('');

  // Edit mode
  const [editMode, setEditMode]     = useState(false);
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState('');
  const [eFirstName, setEFirstName] = useState('');
  const [eLastName, setELastName]   = useState('');
  const [eEmail, setEEmail]         = useState('');
  const [ePhone, setEPhone]         = useState('');
  const [eAddress, setEAddress]     = useState('');
  const [eCity, setECity]           = useState('');
  const [eState, setEState]         = useState('');
  const [ePincode, setEPincode]     = useState('');
  const [eEcName, setEEcName]       = useState('');
  const [eEcRel, setEEcRel]         = useState('');
  const [eEcPhone, setEEcPhone]     = useState('');

  // ABHA state
  const [abhaStatus, setAbhaStatus]   = useState<AbhaCardStatus | null>(null);
  const [abhaCardImg, setAbhaCardImg] = useState<string | null>(null);
  const [abhaLoading, setAbhaLoading] = useState(false);
  const [abhaError, setAbhaError]     = useState('');

  type AbhaStep = 'idle' | 'aadhaar' | 'otp' | 'success';
  const [abhaStep, setAbhaStep]         = useState<AbhaStep>('idle');
  const [aadhaarNum, setAadhaarNum]     = useState('');
  const [abhaTxnId, setAbhaTxnId]       = useState('');
  const [abhaOtp, setAbhaOtp]           = useState('');
  const [abhaOtpLoading, setAbhaOtpLoading] = useState(false);
  const [abhaLinkMsg, setAbhaLinkMsg]   = useState('');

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

  const enterEdit = () => {
    if (!profile) return;
    setEFirstName(profile.firstName ?? '');
    setELastName(profile.lastName ?? '');
    setEEmail(profile.email ?? user?.email ?? '');
    setEPhone(profile.phone ?? profile.phoneNumber ?? user?.phone ?? '');
    setEAddress(profile.address ?? '');
    setECity(profile.city ?? '');
    setEState(profile.state ?? '');
    setEPincode(profile.pincode ?? '');
    setEEcName(profile.emergencyContact?.name ?? '');
    setEEcRel(profile.emergencyContact?.relationship ?? '');
    setEEcPhone(profile.emergencyContact?.phone ?? '');
    setSaveError('');
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!eFirstName.trim() || !eLastName.trim()) {
      setSaveError('First name and last name are required.'); return;
    }
    setSaving(true); setSaveError('');
    try {
      const updated = await updateMyProfile({
        firstName: eFirstName.trim(), lastName: eLastName.trim(),
        email: eEmail.trim() || undefined,
        phone: ePhone.trim() || undefined,
        address: eAddress.trim() || undefined,
        city: eCity.trim() || undefined,
        state: eState.trim() || undefined,
        pincode: ePincode.trim() || undefined,
        emergencyContact: (eEcName.trim() || eEcPhone.trim()) ? {
          name: eEcName.trim() || undefined,
          relationship: eEcRel.trim() || undefined,
          phone: eEcPhone.trim() || undefined,
        } : undefined,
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

  const handleDownloadAbhaCard = async () => {
    setAbhaLoading(true); setAbhaError('');
    try {
      setAbhaCardImg(await getAbhaCard());
    } catch (e: any) {
      setAbhaError(e.message || 'Failed to fetch ABHA card');
    } finally {
      setAbhaLoading(false);
    }
  };

  const handleSendAadhaarOtp = async () => {
    const num = aadhaarNum.replace(/\s/g, '');
    if (!/^\d{12}$/.test(num)) { setAbhaLinkMsg('Please enter a valid 12-digit Aadhaar number.'); return; }
    setAbhaOtpLoading(true); setAbhaLinkMsg('');
    try {
      const res = await initiateAadhaarOtp(num);
      setAbhaTxnId(res.txnId);
      setAbhaStep('otp');
      setAbhaLinkMsg(res.message || 'OTP sent to your Aadhaar-linked mobile.');
    } catch (e: any) {
      setAbhaLinkMsg(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Failed to send OTP.');
    } finally {
      setAbhaOtpLoading(false);
    }
  };

  const handleVerifyAbhaOtp = async () => {
    if (!/^\d{6}$/.test(abhaOtp.trim())) { setAbhaLinkMsg('Please enter the 6-digit OTP.'); return; }
    setAbhaOtpLoading(true); setAbhaLinkMsg('');
    try {
      const res = await verifyAadhaarOtp(abhaTxnId, abhaOtp.trim());
      setAbhaStep('success');
      setAbhaLinkMsg(res.message || t('abha.linkSuccess'));
      await loadData();
    } catch (e: any) {
      setAbhaLinkMsg(e?.response?.data?.error || e?.response?.data?.message || e.message || 'OTP verification failed.');
    } finally {
      setAbhaOtpLoading(false);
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
      <ActivityIndicator size="large" color={PURPLE} />
      <Text style={s.loadingText}>{t('common.loading')}</Text>
    </View>
  );

  if (error && !profile) return (
    <View style={s.center}>
      <Text style={s.errorTitle}>{t('common.error')}</Text>
      <Text style={s.errorMsg}>{error}</Text>
      <TouchableOpacity style={s.retryBtn} onPress={loadData}>
        <Text style={s.retryText}>{t('common.retry')}</Text>
      </TouchableOpacity>
    </View>
  );

  const fullName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim()
    : user?.firstName ?? '';
  const isAbhaLinked = !!(abhaStatus?.abhaNumber || abhaStatus?.hasCard);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={s.scroll} contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner */}
        <View style={s.banner}>
          {profile?.avatar || profile?.avatarUrl || (user as any)?.avatarUrl ? (
            <Image source={{ uri: profile?.avatar ?? profile?.avatarUrl ?? (user as any)?.avatarUrl }} style={s.avatarImg} />
          ) : (
            <View style={s.avatar}>
              <Text style={s.avatarText}>
                {(profile?.firstName?.charAt(0) ?? fullName.charAt(0)).toUpperCase()}
                {profile?.lastName?.charAt(0)?.toUpperCase() ?? ''}
              </Text>
            </View>
          )}
          <Text style={s.name}>{fullName}</Text>
          <Text style={s.roleText}>Patient</Text>
          {profile?.bloodGroup && <Chip label={`Blood: ${profile.bloodGroup}`} color="#c62828" />}
          {!editMode ? (
            <TouchableOpacity style={s.editBannerBtn} onPress={enterEdit}>
              <Ionicons name="pencil" size={15} color={PURPLE} />
              <Text style={s.editBannerTxt}>{t('edit.editProfile')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={s.editBannerRow}>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color={PURPLE} /> : <Text style={s.saveBtnTxt}>{t('edit.save')}</Text>}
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
            <InfoRow label="Email"         value={profile?.email ?? user?.email} />
            <InfoRow label="Phone"         value={profile?.phone ?? profile?.phoneNumber ?? user?.phone} />
            <InfoRow label="Date of Birth" value={profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : undefined} />
            <InfoRow label="Gender"        value={profile?.gender} />
            <InfoRow label="Blood Group"   value={profile?.bloodGroup} />
          </SectionCard>
        ) : (
          <SectionCard title={t('profile.personalInfo')}>
            <View style={s.row2}>
              <View style={{ flex: 1 }}><EditField label="First Name *" value={eFirstName} onChangeText={setEFirstName} /></View>
              <View style={{ flex: 1, marginLeft: 8 }}><EditField label="Last Name *" value={eLastName} onChangeText={setELastName} /></View>
            </View>
            <EditField label="Email" value={eEmail} onChangeText={setEEmail} keyboardType="email-address" />
            <EditField label="Phone" value={ePhone} onChangeText={setEPhone} keyboardType="phone-pad" />
            <InfoRow label="Date of Birth" value={profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : undefined} />
            <InfoRow label="Gender"        value={profile?.gender} />
            <InfoRow label="Blood Group"   value={profile?.bloodGroup} />
          </SectionCard>
        )}

        {/* Address */}
        {!editMode ? (
          (profile?.address || profile?.city) ? (
            <SectionCard title="Address">
              <InfoRow label="Address" value={profile?.address} />
              <InfoRow label="City"    value={profile?.city} />
              <InfoRow label="State"   value={profile?.state} />
              <InfoRow label="Pincode" value={profile?.pincode} />
            </SectionCard>
          ) : null
        ) : (
          <SectionCard title="Address">
            <EditField label="Street / Address" value={eAddress} onChangeText={setEAddress} />
            <View style={s.row2}>
              <View style={{ flex: 1 }}><EditField label="City" value={eCity} onChangeText={setECity} /></View>
              <View style={{ flex: 1, marginLeft: 8 }}><EditField label="State" value={eState} onChangeText={setEState} /></View>
            </View>
            <EditField label="Pincode" value={ePincode} onChangeText={setEPincode} keyboardType="numeric" />
          </SectionCard>
        )}

        {/* Emergency contact */}
        {!editMode ? (
          profile?.emergencyContact?.name ? (
            <SectionCard title="Emergency Contact">
              <InfoRow label="Name"         value={profile.emergencyContact.name} />
              <InfoRow label="Relationship" value={profile.emergencyContact.relationship} />
              <InfoRow label="Phone"        value={profile.emergencyContact.phone} />
            </SectionCard>
          ) : null
        ) : (
          <SectionCard title="Emergency Contact">
            <EditField label="Name"         value={eEcName}  onChangeText={setEEcName} />
            <EditField label="Relationship" value={eEcRel}   onChangeText={setEEcRel} placeholder="e.g. Spouse, Parent" />
            <EditField label="Phone"        value={eEcPhone} onChangeText={setEEcPhone} keyboardType="phone-pad" />
          </SectionCard>
        )}

        {/* ABHA Health Account */}
        {isAbhaLinked ? (
          <View style={s.abhaCard}>
            <View style={s.abhaHeader}>
              <Text style={s.abhaTitle}>{t('abha.section')}</Text>
              <View style={s.linkedBadge}><Text style={s.linkedBadgeText}>✓ Linked</Text></View>
            </View>
            {abhaStatus?.abhaNumber && <Text style={s.abhaNumber}>{abhaStatus.abhaNumber}</Text>}
            {abhaStatus?.abhaAddress && <Text style={s.abhaAddress}>{abhaStatus.abhaAddress}</Text>}
            {!!abhaError && <Text style={s.abhaError}>{abhaError}</Text>}
            {abhaCardImg ? (
              <View>
                <Image source={{ uri: abhaCardImg }} style={s.abhaImage} resizeMode="contain" />
                <TouchableOpacity style={s.abhaCloseBtn} onPress={() => setAbhaCardImg(null)}>
                  <Text style={s.abhaCloseBtnText}>Close Preview</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={[s.abhaBtn, abhaLoading && s.abhaBtnDisabled]} onPress={handleDownloadAbhaCard} disabled={abhaLoading}>
                {abhaLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.abhaBtnText}>{t('abha.generateCard')}</Text>}
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={[s.abhaCard, { borderColor: '#ff9800' }]}>
            <View style={s.abhaHeader}>
              <Text style={[s.abhaTitle, { color: '#e65100' }]}>{t('abha.section')}</Text>
              <View style={[s.linkedBadge, { backgroundColor: '#fff3e0' }]}>
                <Text style={[s.linkedBadgeText, { color: '#e65100' }]}>{t('abha.notLinked')}</Text>
              </View>
            </View>

            {abhaStep === 'idle' && (
              <TouchableOpacity style={[s.abhaBtn, { backgroundColor: '#e65100', flexDirection: 'row', gap: 6 }]}
                onPress={() => { setAbhaStep('aadhaar'); setAbhaLinkMsg(''); }}>
                <Ionicons name="link" size={16} color="#fff" />
                <Text style={s.abhaBtnText}>{t('abha.linkAbha')}</Text>
              </TouchableOpacity>
            )}

            {abhaStep === 'aadhaar' && (
              <View>
                <Text style={s.abhaFieldLabel}>{t('abha.aadhaarLabel')} *</Text>
                <TextInput style={s.abhaInput} placeholder={t('abha.aadhaarHint')} placeholderTextColor="#aaa"
                  value={aadhaarNum} onChangeText={(v) => setAadhaarNum(v.replace(/\D/g,'').slice(0,12))}
                  keyboardType="numeric" maxLength={12} />
                {!!abhaLinkMsg && <Text style={[s.abhaError, { color: abhaLinkMsg.includes('sent') ? '#2e7d32' : '#c62828' }]}>{abhaLinkMsg}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TouchableOpacity style={[s.abhaBtn, { flex: 1, backgroundColor: '#e65100' }, abhaOtpLoading && s.abhaBtnDisabled]}
                    onPress={handleSendAadhaarOtp} disabled={abhaOtpLoading}>
                    {abhaOtpLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.abhaBtnText}>{t('abha.sendOtp')}</Text>}
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.abhaBtn, { backgroundColor: '#888' }]}
                    onPress={() => { setAbhaStep('idle'); setAbhaLinkMsg(''); setAadhaarNum(''); }}>
                    <Text style={s.abhaBtnText}>{t('common.cancel')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {abhaStep === 'otp' && (
              <View>
                <Text style={s.abhaFieldLabel}>{t('abha.otpLabel')} *</Text>
                <TextInput style={s.abhaInput} placeholder={t('abha.otpHint')} placeholderTextColor="#aaa"
                  value={abhaOtp} onChangeText={(v) => setAbhaOtp(v.replace(/\D/g,'').slice(0,6))}
                  keyboardType="numeric" maxLength={6} />
                {!!abhaLinkMsg && <Text style={[s.abhaError, { color: abhaLinkMsg.includes('sent') ? '#2e7d32' : '#c62828' }]}>{abhaLinkMsg}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TouchableOpacity style={[s.abhaBtn, { flex: 1, backgroundColor: '#4caf50' }, abhaOtpLoading && s.abhaBtnDisabled]}
                    onPress={handleVerifyAbhaOtp} disabled={abhaOtpLoading}>
                    {abhaOtpLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.abhaBtnText}>{t('abha.verify')}</Text>}
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.abhaBtn, { backgroundColor: '#888' }]}
                    onPress={() => { setAbhaStep('aadhaar'); setAbhaOtp(''); setAbhaLinkMsg(''); }}>
                    <Text style={s.abhaBtnText}>Back</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {abhaStep === 'success' && (
              <View style={s.abhaSuccessBox}>
                <Ionicons name="checkmark-circle" size={36} color="#4caf50" />
                <Text style={s.abhaSuccessText}>{abhaLinkMsg || t('abha.linkSuccess')}</Text>
              </View>
            )}
          </View>
        )}

        {/* Language switcher */}
        <View style={s.langSection}>
          <Text style={s.langLabel}>{t('nav.language')}</Text>
          <LanguageSwitcher accentColor={PURPLE} />
        </View>

        {/* Sign out */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={s.logoutText}>{t('profile.signOut')}</Text>
        </TouchableOpacity>

        <Text style={s.versionText}>GeoMedico v1.0.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll:        { flex: 1, backgroundColor: '#f5f0ff' },
  scrollContent: { paddingBottom: 40 },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f5f0ff' },
  loadingText: { marginTop: 12, color: '#888', fontSize: 14 },
  errorTitle:  { fontSize: 18, fontWeight: '700', color: '#c62828', marginBottom: 8 },
  errorMsg:    { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16 },
  retryBtn:    { backgroundColor: PURPLE, borderRadius: 10, paddingHorizontal: 28, paddingVertical: 12 },
  retryText:   { color: '#fff', fontWeight: '700' },

  banner: { backgroundColor: PURPLE, paddingTop: 32, paddingBottom: 28, alignItems: 'center' },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarImg: { width: 80, height: 80, borderRadius: 40, marginBottom: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  avatarText:  { color: '#fff', fontSize: 28, fontWeight: '800' },
  name:        { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 3 },
  roleText:    { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginBottom: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginTop: 4 },
  chipText: { fontSize: 12, fontWeight: '700' },

  editBannerBtn: {
    flexDirection: 'row', alignItems: 'center', marginTop: 12,
    backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7, gap: 5,
  },
  editBannerTxt: { color: PURPLE, fontWeight: '700', fontSize: 13 },
  editBannerRow: { flexDirection: 'row', marginTop: 12, gap: 10 },
  saveBtn: { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8, minWidth: 120, alignItems: 'center' },
  saveBtnTxt:   { color: PURPLE, fontWeight: '800', fontSize: 13 },
  cancelBtn:    { backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  cancelBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },

  errBox: { backgroundColor: '#ffebee', marginHorizontal: 16, marginTop: 10, borderRadius: 10, padding: 12 },
  errTxt: { color: '#c62828', fontSize: 13 },
  row2:   { flexDirection: 'row' },

  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: PURPLE, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12 },
  infoRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: '#f0ebff' },
  infoLabel:{ fontSize: 13, color: '#888', flex: 1 },
  infoValue:{ fontSize: 13, color: '#1a1a2e', fontWeight: '600', flex: 2, textAlign: 'right' },

  editFieldWrap: { marginBottom: 10 },
  editLabel:     { fontSize: 12, color: '#888', marginBottom: 4, fontWeight: '600' },
  editInput: {
    borderWidth: 1, borderColor: '#d4c4f5', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: '#1a1a2e', backgroundColor: '#faf8ff',
  },

  abhaCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: '#4caf50',
    shadowColor: '#4caf50', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  abhaHeader:      { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  abhaTitle:       { fontSize: 14, fontWeight: '700', color: '#2e7d32', flex: 1 },
  linkedBadge:     { backgroundColor: '#e8f5e9', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  linkedBadgeText: { color: '#2e7d32', fontSize: 11, fontWeight: '700' },
  abhaNumber:      { fontSize: 16, fontWeight: '800', color: '#1a1a2e', fontFamily: 'monospace', marginBottom: 2 },
  abhaAddress:     { fontSize: 12, color: '#666', marginBottom: 12 },
  abhaError:       { color: '#c62828', fontSize: 13, marginVertical: 6 },
  abhaImage:       { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  abhaBtn: {
    flexDirection: 'row', backgroundColor: '#4caf50', borderRadius: 10,
    paddingVertical: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4,
  },
  abhaBtnDisabled: { opacity: 0.6 },
  abhaBtnText:     { color: '#fff', fontWeight: '700', fontSize: 14 },
  abhaCloseBtn:    { alignItems: 'center', paddingVertical: 8 },
  abhaCloseBtnText:{ color: '#888', fontSize: 13 },
  abhaFieldLabel:  { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 5 },
  abhaInput: {
    borderWidth: 1, borderColor: '#ffd180', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#1a1a2e',
    backgroundColor: '#fffde7', letterSpacing: 2,
  },
  abhaSuccessBox:  { alignItems: 'center', paddingVertical: 16, gap: 8 },
  abhaSuccessText: { color: '#2e7d32', fontSize: 15, fontWeight: '700', textAlign: 'center' },

  langSection: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#e8e0f5',
  },
  langLabel:   { fontSize: 14, fontWeight: '700', color: '#444' },
  logoutBtn: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#e53935',
  },
  logoutText:  { color: '#e53935', fontWeight: '700', fontSize: 15 },
  versionText: { textAlign: 'center', color: '#ccc', fontSize: 11, marginTop: 20 },
});
