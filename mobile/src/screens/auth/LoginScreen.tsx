import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Image,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { registerPatient } from '../../api/auth';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
  route: RouteProp<AuthStackParamList, 'Login'>;
};

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

export default function LoginScreen({ navigation, route }: Props) {
  const { login } = useAuth();
  const { t } = useTranslation();
  const { role = 'patient', roleLabel = 'Patient', roleColor = '#6a0dad' } = route.params ?? {};

  const isPatient = role === 'patient';

  // â”€â”€ Tab â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [activeTab, setActiveTab] = useState<'signin' | 'register'>('signin');

  // â”€â”€ Sign-in state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError]     = useState('');

  // â”€â”€ Register state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [rFirstName, setRFirstName] = useState('');
  const [rLastName, setRLastName]   = useState('');
  const [rEmail, setREmail]         = useState('');
  const [rPhone, setRPhone]         = useState('');
  const [rDob, setRDob]             = useState('');
  const [rGender, setRGender]       = useState('');
  const [rPassword, setRPassword]   = useState('');
  const [rConfirm, setRConfirm]     = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError]     = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // â”€â”€ Handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setSignInError(t('login.requiredFields'));
      return;
    }
    setSignInError('');
    setSignInLoading(true);
    const result = await login(email.trim().toLowerCase(), password, role);
    setSignInLoading(false);
    if (result.error) {
      setSignInError(result.error);
    } else if (result.mfaRequired) {
      navigation.navigate('Otp');
    }
  };

  const handleRegister = async () => {
    if (!rFirstName.trim() || !rLastName.trim() || !rEmail.trim() || !rPassword.trim()) {
      setRegError(t('reg.errorRequired'));
      return;
    }
    if (rPassword.length < 8) {
      setRegError(t('reg.errorShortPwd'));
      return;
    }
    if (rPassword !== rConfirm) {
      setRegError(t('reg.errorMismatch'));
      return;
    }
    setRegError('');
    setRegLoading(true);
    try {
      let dobIso: string | undefined;
      if (rDob.trim()) {
        const parts = rDob.split('/');
        if (parts.length === 3) {
          dobIso = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
        }
      }
      await registerPatient({
        firstName:   rFirstName.trim(),
        lastName:    rLastName.trim(),
        email:       rEmail.trim().toLowerCase(),
        password:    rPassword,
        phone:       rPhone.trim() || undefined,
        dateOfBirth: dobIso,
        gender:      rGender || undefined,
        role:        'patient',
      });
      setRegSuccess(t('reg.success'));
      setRegLoading(false);
      setTimeout(() => {
        setRegSuccess('');
        setEmail(rEmail.trim().toLowerCase());
        setActiveTab('signin');
      }, 1800);
    } catch (e: any) {
      setRegLoading(false);
      const msg = e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.';
      setRegError(msg);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: '#f1f8f1' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Back */}
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#2e7d32" />
          <Text style={[styles.backTxt, { color: '#2e7d32' }]}>{t('login.changeRole')}</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <View style={[styles.rolePill, { backgroundColor: '#2e7d32' }]}>
            <Ionicons name="heart" size={12} color="#fff" style={{ marginRight: 4 }} />
            <Text style={styles.rolePillTxt}>{roleLabel}</Text>
          </View>
        </View>

        {/* Card */}
        <View style={styles.card}>

          {/* Tab bar â€” patients only */}
          {isPatient && (
            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'signin' && styles.tabActive]}
                onPress={() => { setActiveTab('signin'); setSignInError(''); }}
                activeOpacity={0.85}
              >
                <Text style={[styles.tabTxt, activeTab === 'signin' && styles.tabTxtActive]}>
                  {t('login.signIn')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'register' && styles.tabActive]}
                onPress={() => { setActiveTab('register'); setRegError(''); setRegSuccess(''); }}
                activeOpacity={0.85}
              >
                <Text style={[styles.tabTxt, activeTab === 'register' && styles.tabTxtActive]}>
                  {t('reg.tab')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.formArea}>

            {/* â”€â”€ Sign-in form â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            {(!isPatient || activeTab === 'signin') && (
              <>
                <Text style={[styles.title, { color: '#2e7d32' }]}>{t('login.welcomeBack')}</Text>
                <Text style={styles.subtitle}>{t('login.subtitle')}</Text>

                {!!signInError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{signInError}</Text>
                  </View>
                )}

                <Text style={styles.label}>{t('login.email')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('login.emailPlaceholder')}
                  placeholderTextColor="#aaa"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                />

                <Text style={styles.label}>{t('login.password')}</Text>
                <View style={styles.pwdRow}>
                  <TextInput
                    style={[styles.input, styles.pwdInput]}
                    placeholder={t('login.passwordPlaceholder')}
                    placeholderTextColor="#aaa"
                    secureTextEntry={!showPwd}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPwd(p => !p)}>
                    <Ionicons name={showPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#2e7d32' }, signInLoading && styles.buttonDisabled]}
                  onPress={handleLogin}
                  disabled={signInLoading}
                  activeOpacity={0.85}
                >
                  {signInLoading
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.buttonText}>{t('login.signIn')}</Text>
                  }
                </TouchableOpacity>

                {isPatient && (
                  <View style={styles.switchRow}>
                    <Text style={styles.switchTxt}>New here? </Text>
                    <TouchableOpacity onPress={() => setActiveTab('register')}>
                      <Text style={[styles.switchLink, { color: '#2e7d32' }]}>{t('reg.tab')} here</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            {/* â”€â”€ Register form â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            {isPatient && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#2e7d32' }]}>{t('reg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('reg.subtitle')}</Text>

                {!!regError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{regError}</Text>
                  </View>
                )}
                {!!regSuccess && (
                  <View style={styles.successBox}>
                    <Text style={styles.successText}>{regSuccess}</Text>
                  </View>
                )}

                {/* First + Last name */}
                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.firstName')} *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder={t('reg.firstName')}
                      placeholderTextColor="#aaa"
                      value={rFirstName}
                      onChangeText={setRFirstName}
                    />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.lastName')} *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder={t('reg.lastName')}
                      placeholderTextColor="#aaa"
                      value={rLastName}
                      onChangeText={setRLastName}
                    />
                  </View>
                </View>

                <Text style={styles.label}>{t('login.email')} *</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('login.emailPlaceholder')}
                  placeholderTextColor="#aaa"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={rEmail}
                  onChangeText={setREmail}
                />

                <Text style={styles.label}>{t('reg.phone')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="+91 9876543210"
                  placeholderTextColor="#aaa"
                  keyboardType="phone-pad"
                  value={rPhone}
                  onChangeText={setRPhone}
                />

                {/* DOB + Gender */}
                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.dob')}</Text>
                    <View style={styles.dobRow}>
                      <TextInput
                        style={[styles.input, styles.dobInput]}
                        placeholder="MM/DD/YYYY"
                        placeholderTextColor="#aaa"
                        value={rDob}
                        onChangeText={setRDob}
                        maxLength={10}
                        keyboardType="numeric"
                      />
                      <Ionicons name="calendar-outline" size={18} color="#888" style={styles.calIcon} />
                    </View>
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.gender')}</Text>
                    <TouchableOpacity
                      style={[styles.input, styles.genderBtn]}
                      onPress={() => setGenderOpen(true)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.genderTxt, !rGender && { color: '#aaa' }]}>
                        {rGender ? t(`gender.${rGender.toLowerCase()}` as any, rGender) : t('reg.genderPlaceholder')}
                      </Text>
                      <Ionicons name="chevron-down" size={16} color="#888" />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.label}>{t('reg.password')} *</Text>
                <View style={styles.pwdRow}>
                  <TextInput
                    style={[styles.input, styles.pwdInput]}
                    placeholder={t('reg.password')}
                    placeholderTextColor="#aaa"
                    secureTextEntry={!showRegPwd}
                    value={rPassword}
                    onChangeText={setRPassword}
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowRegPwd(p => !p)}>
                    <Ionicons name={showRegPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('reg.confirmPassword')}
                  placeholderTextColor="#aaa"
                  secureTextEntry
                  value={rConfirm}
                  onChangeText={setRConfirm}
                />

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#2e7d32', marginTop: 6 }, regLoading && styles.buttonDisabled]}
                  onPress={handleRegister}
                  disabled={regLoading}
                  activeOpacity={0.85}
                >
                  {regLoading
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.buttonText}>{t('reg.submit')}</Text>
                  }
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#2e7d32' }]}>{t('reg.signInHere')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

          </View>
        </View>

        <Text style={styles.footer}>
          Having trouble? Contact{' '}
          <Text style={[styles.footerLink, { color: '#2e7d32' }]}>info@geomedico.com</Text>
        </Text>
      </ScrollView>

      {/* Gender picker modal */}
      <Modal visible={genderOpen} transparent animationType="fade" onRequestClose={() => setGenderOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setGenderOpen(false)}>
          <View style={styles.modalBox}>
            {GENDER_OPTIONS.map(g => (
              <TouchableOpacity
                key={g}
                style={styles.modalItem}
                onPress={() => { setRGender(g); setGenderOpen(false); }}
              >
                <Text style={[styles.modalItemTxt, rGender === g && { color: '#2e7d32', fontWeight: '700' }]}>
                  {t(`gender.${g.toLowerCase()}` as any, g)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:      { flex: 1 },
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingBottom: 48 },

  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 4 },
  backTxt: { fontSize: 13, fontWeight: '600' },

  header:      { alignItems: 'center', marginBottom: 20 },
  logo:        { width: 150, height: 56, marginBottom: 12 },
  rolePill:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  rolePillTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },

  card: {
    width: '100%', backgroundColor: '#fff', borderRadius: 16,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 4, overflow: 'hidden',
  },

  tabBar:       { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e8e8e8' },
  tab:          { flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive:    { borderBottomColor: '#2e7d32' },
  tabTxt:       { fontSize: 14, fontWeight: '600', color: '#888' },
  tabTxtActive: { color: '#2e7d32' },

  formArea: { padding: 24 },

  title:       { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  subtitle:    { fontSize: 13, color: '#888', marginBottom: 20 },
  regTitle:    { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  regSubtitle: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 16 },

  errorBox:    { backgroundColor: '#fdecea', borderRadius: 8, padding: 10, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: '#e53935' },
  errorText:   { color: '#c62828', fontSize: 13 },
  successBox:  { backgroundColor: '#e8f5e9', borderRadius: 8, padding: 10, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: '#2e7d32' },
  successText: { color: '#1b5e20', fontSize: 13 },

  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 5, marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#1a1a2e', backgroundColor: '#fafafa',
    marginBottom: 14,
  },
  hint: { fontSize: 11, color: '#e57c23', marginTop: -10, marginBottom: 12 },

  pwdRow:   { position: 'relative', flexDirection: 'row', alignItems: 'center' },
  pwdInput: { flex: 1, paddingRight: 44 },
  eyeBtn:   { position: 'absolute', right: 12, top: 13 },

  row2: { flexDirection: 'row' },
  col2: { flex: 1 },

  dobRow:  { position: 'relative', flexDirection: 'row', alignItems: 'center' },
  dobInput: { flex: 1, paddingRight: 36 },
  calIcon: { position: 'absolute', right: 12, top: 13 },

  genderBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 },
  genderTxt: { fontSize: 15, color: '#1a1a2e', flex: 1 },

  button:         { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText:     { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.5 },

  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  switchTxt: { fontSize: 13, color: '#888' },
  switchLink: { fontSize: 13, fontWeight: '700' },

  footer:     { marginTop: 24, fontSize: 12, color: '#aaa', textAlign: 'center' },
  footerLink: { fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  modalBox:     { backgroundColor: '#fff', borderRadius: 14, width: 220, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10 },
  modalItem:    { paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalItemTxt: { fontSize: 15, color: '#333' },
});
