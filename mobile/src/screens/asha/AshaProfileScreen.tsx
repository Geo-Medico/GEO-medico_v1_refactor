import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getAshaProfile, updateAshaProfile, AshaProfile, UpdateProfileInput } from '../../api/asha';

const GREEN = '#2e7d32';

// ── Sub-components ─────────────────────────────────────────────────────────────

function InfoRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={20} color={GREEN} style={{ marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function Field({
  label, value, onChangeText, keyboardType, placeholder, flex,
}: {
  label: string; value: string; onChangeText: (v: string) => void;
  keyboardType?: any; placeholder?: string; flex?: boolean;
}) {
  return (
    <View style={[styles.fieldWrap, flex ? { flex: 1 } : undefined]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType || 'default'}
        placeholder={placeholder || ''}
        placeholderTextColor="#bbb"
        autoCorrect={false}
      />
    </View>
  );
}

// ── Main screen ────────────────────────────────────────────────────────────────

export default function AshaProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { t } = useTranslation();
  const [profile, setProfile]     = useState<AshaProfile | null>(null);
  const [loading, setLoading]     = useState(true);
  const [editMode, setEditMode]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [loadErr, setLoadErr]     = useState('');

  // Edit state
  const [editName,       setEditName]       = useState('');
  const [editPhone,      setEditPhone]      = useState('');
  const [editVillage,    setEditVillage]    = useState('');
  const [editBlock,      setEditBlock]      = useState('');
  const [editDistrict,   setEditDistrict]   = useState('');
  const [editState,      setEditState]      = useState('');
  const [editPopulation, setEditPopulation] = useState('');
  const [editAvatar,     setEditAvatar]     = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    setLoadErr('');
    try {
      const p = await getAshaProfile(String(user.id));
      setProfile(p);
    } catch {
      setLoadErr(t('asha.profile.loadError'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const enterEditMode = () => {
    setEditName(profile?.name || user?.firstName || '');
    setEditPhone(profile?.phone || '');
    setEditVillage(profile?.village || '');
    setEditBlock(profile?.block || '');
    setEditDistrict(profile?.district || '');
    setEditState(profile?.state || '');
    setEditPopulation(profile?.population != null ? String(profile.population) : '');
    setEditAvatar(profile?.avatar);
    setEditMode(true);
  };

  const cancelEdit = () => setEditMode(false);

  const pickImage = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('asha.profile.permTitle'), t('asha.profile.permMsg'));
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.35,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]?.base64) {
      setEditAvatar(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      const payload: UpdateProfileInput = {};
      if (editName.trim())       payload.name       = editName.trim();
      if (editPhone.trim())      payload.phone      = editPhone.trim();
      if (editVillage.trim())    payload.village    = editVillage.trim();
      if (editBlock.trim())      payload.block      = editBlock.trim();
      if (editDistrict.trim())   payload.district   = editDistrict.trim();
      if (editState.trim())      payload.state      = editState.trim();
      if (editPopulation.trim()) payload.population = Number(editPopulation);
      if (editAvatar !== profile?.avatar) payload.avatar = editAvatar;

      const updated = await updateAshaProfile(String(user.id), payload);
      setProfile(updated);
      updateUser({ ...user, firstName: updated.name || user.firstName });
      setEditMode(false);
    } catch (e: any) {
      Alert.alert(t('asha.profile.saveFailed'), e?.response?.data?.error || t('asha.profile.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () =>
    Alert.alert(t('asha.profile.signOutTitle'), t('asha.profile.signOutMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.signOut'), style: 'destructive', onPress: logout },
    ]);

  // Derived display values
  const displayName   = profile?.name  || user?.firstName || 'Asha Worker';
  const displayEmail  = profile?.email || user?.email      || '—';
  const displayAvatar = editMode ? editAvatar : profile?.avatar;
  const isImageUri    = !!(displayAvatar?.startsWith('http') || displayAvatar?.startsWith('data:'));
  const initials      = displayName.replace(/\s+/g, ' ').split(' ')
                          .map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const roleLabel     = user?.role === 'asha_admin' ? t('asha.profile.roleAdmin') : t('asha.profile.roleAsha');

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

      {/* ── Green header ── */}
      <View style={styles.header}>
        {/* Edit / Cancel button top-right */}
        <View style={styles.headerActions}>
          {editMode ? (
            <TouchableOpacity onPress={cancelEdit} style={styles.headerBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={enterEditMode} style={styles.headerBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="pencil" size={19} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {/* Avatar */}
        <TouchableOpacity
          onPress={editMode ? pickImage : undefined}
          style={styles.avatarWrap}
          activeOpacity={editMode ? 0.7 : 1}
        >
          {isImageUri ? (
            <Image source={{ uri: displayAvatar! }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
          {editMode && (
            <View style={styles.cameraOverlay}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        {/* Name */}
        {editMode ? (
          <TextInput
            value={editName}
            onChangeText={setEditName}
            style={styles.nameInput}
            placeholder={t('asha.profile.fullName')}
            placeholderTextColor="rgba(255,255,255,0.55)"
            autoCorrect={false}
          />
        ) : (
          <Text style={styles.name}>{displayName}</Text>
        )}

        <Text style={styles.sub}>{roleLabel}</Text>
        {!editMode && profile?.district && profile?.state && (
          <Text style={styles.location}>{profile.district}, {profile.state}</Text>
        )}
        {editMode && (
          <Text style={styles.editHint}>{t('asha.profile.editHint')}</Text>
        )}
      </View>

      {/* ── Load error banner ── */}
      {!!loadErr && (
        <View style={styles.errBanner}>
          <Ionicons name="alert-circle-outline" size={16} color="#c62828" />
          <Text style={styles.errText}>{loadErr}</Text>
        </View>
      )}

      {/* ── Training badge (view mode) ── */}
      {!editMode && profile?.training?.phase != null && (
        <View style={styles.trainingCard}>
          <Ionicons name="school-outline" size={18} color={GREEN} />
          <Text style={styles.trainingText}>
            {t('asha.profile.trainingPhase', { n: profile.training.phase })}
            {profile.training.completed ? `  ${t('asha.profile.trainingDone')}` : ` ${t('asha.profile.trainingWip')}`}
          </Text>
        </View>
      )}

      {/* ── Edit form ── */}
      {editMode && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('asha.profile.contact')}</Text>
          <Field label={t('asha.profile.phone')} value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" placeholder="+91 xxxxxxxxxx" />

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>{t('asha.profile.location')}</Text>
          <View style={styles.row2}>
            <Field label={t('asha.profile.village')} value={editVillage} onChangeText={setEditVillage} placeholder={t('asha.profile.village')} flex />
            <Field label={t('asha.profile.block')}   value={editBlock}   onChangeText={setEditBlock}   placeholder={t('asha.profile.block')}   flex />
          </View>
          <View style={styles.row2}>
            <Field label={t('asha.profile.district')} value={editDistrict} onChangeText={setEditDistrict} placeholder={t('asha.profile.district')} flex />
            <Field label={t('asha.profile.state')}    value={editState}    onChangeText={setEditState}    placeholder={t('asha.profile.state')}    flex />
          </View>
          <Field label={t('asha.profile.populationCovered')} value={editPopulation} onChangeText={setEditPopulation} keyboardType="numeric" placeholder="0" />
        </View>
      )}

      {/* ── Info rows (view mode) ── */}
      {!editMode && (
        <View style={styles.section}>
          <InfoRow icon="person-outline"         label={t('asha.profile.fullName')}   value={displayName} />
          <InfoRow icon="mail-outline"            label={t('login.email')}             value={displayEmail} />
          {profile?.phone       && <InfoRow icon="call-outline"         label={t('asha.profile.phone')}    value={profile.phone} />}
          {profile?.village     && <InfoRow icon="home-outline"         label={t('asha.profile.village')}  value={profile.village} />}
          {profile?.block       && <InfoRow icon="business-outline"     label={t('asha.profile.block')}    value={profile.block} />}
          {profile?.district    && <InfoRow icon="location-outline"     label={t('asha.profile.district')} value={profile.district} />}
          {profile?.state       && <InfoRow icon="map-outline"          label={t('asha.profile.state')}    value={profile.state} />}
          {profile?.population  && <InfoRow icon="people-outline"       label={t('asha.profile.population')} value={String(profile.population)} />}
          {profile?.ashaDiaryId && <InfoRow icon="document-text-outline" label={t('asha.profile.diaryId')} value={profile.ashaDiaryId} />}
          {profile?.abhaId      && <InfoRow icon="card-outline"         label={t('asha.profile.abhaId')}   value={profile.abhaId} />}
          {profile?.joinDate    && (
            <InfoRow icon="calendar-outline" label={t('asha.profile.joined')}
              value={new Date(profile.joinDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
          )}
        </View>
      )}

      {/* ── Save / Cancel (edit mode) ── */}
      {editMode && (
        <View style={styles.footerBtns}>
          <TouchableOpacity style={styles.cancelBtn} onPress={cancelEdit} disabled={saving}>
            <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={handleSave} disabled={saving}>
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.saveBtnText}>{t('asha.profile.saveChanges')}</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* ── Sign out (view mode) ── */}
      {!editMode && (
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#c62828" />
          <Text style={styles.logoutText}>{t('common.signOut')}</Text>
        </TouchableOpacity>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#f1f8e9' },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f8e9' },

  // header
  header:         { backgroundColor: GREEN, alignItems: 'center', paddingTop: 52, paddingBottom: 28, paddingHorizontal: 20 },
  headerActions:  { position: 'absolute', top: 16, right: 16 },
  headerBtn:      { padding: 9, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 22 },

  // avatar
  avatarWrap:     { marginBottom: 14, position: 'relative' },
  avatarImage:    { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: 'rgba(255,255,255,0.65)' },
  avatarCircle:   { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.22)', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.65)' },
  avatarInitials: { color: '#fff', fontSize: 32, fontWeight: '700' },
  cameraOverlay:  { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#1b5e20', borderRadius: 14, padding: 6, borderWidth: 2, borderColor: '#fff' },

  // header text
  name:           { color: '#fff', fontSize: 22, fontWeight: '800' },
  nameInput:      { color: '#fff', fontSize: 20, fontWeight: '700', borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.6)', paddingBottom: 4, textAlign: 'center', minWidth: 200 },
  sub:            { color: '#c8e6c9', fontSize: 13, marginTop: 4 },
  location:       { color: '#a5d6a7', fontSize: 12, marginTop: 3 },
  editHint:       { color: 'rgba(255,255,255,0.55)', fontSize: 11, marginTop: 6 },

  // banners
  errBanner:      { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffebee', borderRadius: 10, marginHorizontal: 16, marginTop: 12, padding: 12 },
  errText:        { color: '#c62828', fontSize: 13, flex: 1 },
  trainingCard:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#e8f5e9', borderRadius: 10, marginHorizontal: 16, marginTop: 16, padding: 12 },
  trainingText:   { color: GREEN, fontWeight: '600', fontSize: 13 },

  // section card
  section:        { backgroundColor: '#fff', borderRadius: 14, margin: 16, marginTop: 14, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6 },
  sectionTitle:   { fontSize: 11, fontWeight: '800', color: '#999', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12 },

  // info rows
  infoRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  rowLabel:       { fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5 },
  rowValue:       { fontSize: 15, color: '#222', marginTop: 2, fontWeight: '500' },

  // edit form
  row2:           { flexDirection: 'row', gap: 12, marginBottom: 4 },
  fieldWrap:      { marginBottom: 12 },
  fieldLabel:     { fontSize: 12, fontWeight: '600', color: '#555', marginBottom: 6 },
  input:          { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#222', backgroundColor: '#fafafa' },

  // footer buttons
  footerBtns:     { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 4 },
  cancelBtn:      { flex: 1, paddingVertical: 13, borderRadius: 10, borderWidth: 1, borderColor: '#ccc', alignItems: 'center', backgroundColor: '#fff' },
  cancelBtnText:  { fontSize: 15, fontWeight: '600', color: '#555' },
  saveBtn:        { flex: 2, paddingVertical: 13, borderRadius: 10, backgroundColor: GREEN, alignItems: 'center' },
  saveBtnText:    { fontSize: 15, fontWeight: '700', color: '#fff' },

  // logout
  logoutBtn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, marginTop: 8, backgroundColor: '#ffebee', borderRadius: 12, padding: 14, gap: 8 },
  logoutText:     { color: '#c62828', fontWeight: '700', fontSize: 15 },
});
