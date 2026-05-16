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
import { registerPatient, registerDoctor, registerHospital, registerLab, registerAmbulance, registerAsha } from '../../api/auth';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
  route: RouteProp<AuthStackParamList, 'Login'>;
};

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

export default function LoginScreen({ navigation, route }: Props) {
  const { login } = useAuth();
  const { t } = useTranslation();
  const { role = 'patient', roleLabel = 'Patient', roleColor = '#6a0dad' } = route.params ?? {};

  const isPatient  = role === 'patient';
  const isDoctor   = role === 'doctor';
  const isHospital = role === 'hospital_admin';
  const isLab      = role === 'lab';
  const isAmbulance = role === 'ambulance';
  const isAsha     = role === 'asha';
  const hasRegTab  = isPatient || isDoctor || isHospital || isLab || isAmbulance || isAsha;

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

  // ── Doctor register state ─────────────────────────────────────────────────
  const [dFirstName, setDFirstName]           = useState('');
  const [dLastName, setDLastName]             = useState('');
  const [dEmail, setDEmail]                   = useState('');
  const [dPhone, setDPhone]                   = useState('');
  const [dSpecialization, setDSpecialization] = useState('');
  const [dLicense, setDLicense]               = useState('');
  const [dHprId, setDHprId]                   = useState('');
  const [dAffiliation, setDAffiliation]       = useState('');
  const [dPassword, setDPassword]             = useState('');
  const [dConfirm, setDConfirm]               = useState('');
  const [showDPwd, setShowDPwd]               = useState(false);
  const [dRegLoading, setDRegLoading]         = useState(false);
  const [dRegError, setDRegError]             = useState('');
  const [dRegSuccess, setDRegSuccess]         = useState('');

  // ── Hospital register state ───────────────────────────────────────────────
  const [hHospName, setHHospName]     = useState('');
  const [hContact, setHContact]       = useState('');
  const [hEmail, setHEmail]           = useState('');
  const [hPhone, setHPhone]           = useState('');
  const [hRegNo, setHRegNo]           = useState('');
  const [hHfrId, setHHfrId]           = useState('');
  const [hAddress, setHAddress]       = useState('');
  const [hYears, setHYears]           = useState('');
  const [hDepts, setHDepts]           = useState('');
  const [hPassword, setHPassword]     = useState('');
  const [hConfirm, setHConfirm]       = useState('');
  const [showHPwd, setShowHPwd]       = useState(false);
  const [hRegLoading, setHRegLoading] = useState(false);
  const [hRegError, setHRegError]     = useState('');
  const [hRegSuccess, setHRegSuccess] = useState('');

  // ── Lab register state ────────────────────────────────────────────────────
  const [lLabName, setLLabName]               = useState('');
  const [lContact, setLContact]               = useState('');
  const [lEmail, setLEmail]                   = useState('');
  const [lPhone, setLPhone]                   = useState('');
  const [lLicense, setLLicense]               = useState('');
  const [lAddress, setLAddress]               = useState('');
  const [lSpecialization, setLSpecialization] = useState('');
  const [lNotes, setLNotes]                   = useState('');
  const [lPassword, setLPassword]             = useState('');
  const [lConfirm, setLConfirm]               = useState('');
  const [showLPwd, setShowLPwd]               = useState(false);
  const [lRegLoading, setLRegLoading]         = useState(false);
  const [lRegError, setLRegError]             = useState('');
  const [lRegSuccess, setLRegSuccess]         = useState('');

  // ── Ambulance register state ──────────────────────────────────────────────
  const [aFirstName, setAFirstName]       = useState('');
  const [aLastName, setALastName]         = useState('');
  const [aEmail, setAEmail]               = useState('');
  const [aPhone, setAPhone]               = useState('');
  const [aVehicleNo, setAVehicleNo]       = useState('');
  const [aDrivingLic, setADrivingLic]     = useState('');
  const [aPassword, setAPassword]         = useState('');
  const [aConfirm, setAConfirm]           = useState('');
  const [showAPwd, setShowAPwd]           = useState(false);
  const [aRegLoading, setARegLoading]     = useState(false);
  const [aRegError, setARegError]         = useState('');
  const [aRegSuccess, setARegSuccess]     = useState('');

  // ── Asha Didi register state ──────────────────────────────────────────────
  const [asFirstName, setAsFirstName]   = useState('');
  const [asLastName, setAsLastName]     = useState('');
  const [asEmail, setAsEmail]           = useState('');
  const [asPhone, setAsPhone]           = useState('');
  const [asWorkerId, setAsWorkerId]     = useState('');
  const [asVillage, setAsVillage]       = useState('');
  const [asPassword, setAsPassword]     = useState('');
  const [asConfirm, setAsConfirm]       = useState('');
  const [showAsPwd, setShowAsPwd]       = useState(false);
  const [asRegLoading, setAsRegLoading] = useState(false);
  const [asRegError, setAsRegError]     = useState('');
  const [asRegSuccess, setAsRegSuccess] = useState('');

  // ── Asha Didi register state ──────────────────────────────────────────────
  const [asFirstName, setAsFirstName]   = useState('');
  const [asLastName, setAsLastName]     = useState('');
  const [asEmail, setAsEmail]           = useState('');
  const [asPhone, setAsPhone]           = useState('');
  const [asWorkerId, setAsWorkerId]     = useState('');
  const [asVillage, setAsVillage]       = useState('');
  const [asPassword, setAsPassword]     = useState('');
  const [asConfirm, setAsConfirm]       = useState('');
  const [showAsPwd, setShowAsPwd]       = useState(false);
  const [asRegLoading, setAsRegLoading] = useState(false);
  const [asRegError, setAsRegError]     = useState('');
  const [asRegSuccess, setAsRegSuccess] = useState('');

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

  const handleDoctorRegister = async () => {
    if (!dFirstName.trim() || !dLastName.trim() || !dEmail.trim() || !dPassword.trim()) {
      setDRegError(t('reg.errorRequired'));
      return;
    }
    if (dPassword.length < 8) { setDRegError(t('reg.errorShortPwd')); return; }
    if (dPassword !== dConfirm) { setDRegError(t('reg.errorMismatch')); return; }
    setDRegError('');
    setDRegLoading(true);
    try {
      await registerDoctor({
        firstName: dFirstName.trim(), lastName: dLastName.trim(),
        email: dEmail.trim().toLowerCase(), password: dPassword,
        phone: dPhone.trim() || undefined,
        specialization: dSpecialization.trim() || undefined,
        licenseNumber: dLicense.trim() || undefined,
        hprId: dHprId.trim() || undefined,
        hospitalAffiliation: dAffiliation.trim() || undefined,
        role: 'doctor',
      });
      setDRegSuccess(t('dreg.success'));
      setDRegLoading(false);
      setTimeout(() => { setDRegSuccess(''); setEmail(dEmail.trim().toLowerCase()); setActiveTab('signin'); }, 2000);
    } catch (e: any) {
      setDRegLoading(false);
      setDRegError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.');
    }
  };

  const handleHospitalRegister = async () => {
    if (!hHospName.trim() || !hContact.trim() || !hEmail.trim() || !hPhone.trim() || !hPassword.trim()) {
      setHRegError(t('reg.errorRequired'));
      return;
    }
    if (hPassword.length < 8) { setHRegError(t('reg.errorShortPwd')); return; }
    if (hPassword !== hConfirm) { setHRegError(t('reg.errorMismatch')); return; }
    setHRegError('');
    setHRegLoading(true);
    try {
      await registerHospital({
        orgName: hHospName.trim(), contactPersonName: hContact.trim(),
        email: hEmail.trim().toLowerCase(), phone: hPhone.trim(), password: hPassword,
        hospitalRegistrationNumber: hRegNo.trim() || undefined,
        hfrId: hHfrId.trim() || undefined,
        address: hAddress.trim() || undefined,
        yearsInOperation: hYears.trim() || undefined,
        departments: hDepts.trim() || undefined,
        role: 'hospital',
      });
      setHRegSuccess(t('hreg.success'));
      setHRegLoading(false);
      setTimeout(() => { setHRegSuccess(''); setEmail(hEmail.trim().toLowerCase()); setActiveTab('signin'); }, 2000);
    } catch (e: any) {
      setHRegLoading(false);
      setHRegError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.');
    }
  };

  const handleLabRegister = async () => {
    if (!lLabName.trim() || !lContact.trim() || !lEmail.trim() || !lPhone.trim() || !lPassword.trim()) {
      setLRegError(t('reg.errorRequired'));
      return;
    }
    if (lPassword.length < 8) { setLRegError(t('reg.errorShortPwd')); return; }
    if (lPassword !== lConfirm) { setLRegError(t('reg.errorMismatch')); return; }
    setLRegError('');
    setLRegLoading(true);
    try {
      await registerLab({
        orgName: lLabName.trim(), contactPersonName: lContact.trim(),
        email: lEmail.trim().toLowerCase(), phone: lPhone.trim(), password: lPassword,
        licenseNumber: lLicense.trim() || undefined,
        address: lAddress.trim() || undefined,
        specialization: lSpecialization.trim() || undefined,
        additionalNotes: lNotes.trim() || undefined,
        role: 'lab',
      });
      setLRegSuccess(t('lreg.success'));
      setLRegLoading(false);
      setTimeout(() => { setLRegSuccess(''); setEmail(lEmail.trim().toLowerCase()); setActiveTab('signin'); }, 2000);
    } catch (e: any) {
      setLRegLoading(false);
      setLRegError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.');
    }
  };

  const handleAmbulanceRegister = async () => {
    if (!aFirstName.trim() || !aLastName.trim() || !aEmail.trim() || !aPassword.trim()) {
      setARegError(t('reg.errorRequired'));
      return;
    }
    if (aPassword.length < 8) { setARegError(t('reg.errorShortPwd')); return; }
    if (aPassword !== aConfirm) { setARegError(t('reg.errorMismatch')); return; }
    setARegError('');
    setARegLoading(true);
    try {
      await registerAmbulance({
        firstName: aFirstName.trim(), lastName: aLastName.trim(),
        email: aEmail.trim().toLowerCase(), password: aPassword,
        phone: aPhone.trim() || undefined,
        vehicleNumber: aVehicleNo.trim() || undefined,
        drivingLicense: aDrivingLic.trim() || undefined,
        role: 'ambulance',
      });
      setARegSuccess(t('areg.success'));
      setARegLoading(false);
      setTimeout(() => { setARegSuccess(''); setEmail(aEmail.trim().toLowerCase()); setActiveTab('signin'); }, 2000);
    } catch (e: any) {
      setARegLoading(false);
      setARegError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.');
    }
  };

  const handleAshaRegister = async () => {
    if (!asFirstName.trim() || !asLastName.trim() || !asEmail.trim() || !asPassword.trim()) {
      setAsRegError(t('reg.errorRequired'));
      return;
    }
    if (asPassword.length < 8) { setAsRegError(t('reg.errorShortPwd')); return; }
    if (asPassword !== asConfirm) { setAsRegError(t('reg.errorMismatch')); return; }
    setAsRegError('');
    setAsRegLoading(true);
    try {
      await registerAsha({
        firstName: asFirstName.trim(), lastName: asLastName.trim(),
        email: asEmail.trim().toLowerCase(), password: asPassword,
        phone: asPhone.trim() || undefined,
        village: asVillage.trim() || undefined,
        ashaWorkerId: asWorkerId.trim() || undefined,
        role: 'asha',
      });
      setAsRegSuccess(t('ashareg.success'));
      setAsRegLoading(false);
      setTimeout(() => { setAsRegSuccess(''); setEmail(asEmail.trim().toLowerCase()); setActiveTab('signin'); }, 2000);
    } catch (e: any) {
      setAsRegLoading(false);
      setAsRegError(e?.response?.data?.error || e?.response?.data?.message || e.message || 'Registration failed.');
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
          {hasRegTab && (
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
                  {isDoctor ? t('dreg.tab') : isHospital ? t('hreg.tab') : isLab ? t('lreg.tab') : isAmbulance ? t('areg.tab') : isAsha ? t('ashareg.tab') : t('reg.tab')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.formArea}>

            {/* â”€â”€ Sign-in form â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            {(!hasRegTab || activeTab === 'signin') && (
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

                {hasRegTab && (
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

            {/* ── Doctor register form ─────────────────────────────────── */}
            {isDoctor && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#1565c0' }]}>{t('dreg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('dreg.subtitle')}</Text>

                {!!dRegError   && <View style={styles.errorBox}><Text style={styles.errorText}>{dRegError}</Text></View>}
                {!!dRegSuccess && <View style={styles.successBox}><Text style={styles.successText}>{dRegSuccess}</Text></View>}

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.firstName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.firstName')} placeholderTextColor="#aaa" value={dFirstName} onChangeText={setDFirstName} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.lastName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.lastName')} placeholderTextColor="#aaa" value={dLastName} onChangeText={setDLastName} />
                  </View>
                </View>

                <Text style={styles.label}>{t('login.email')} *</Text>
                <TextInput style={styles.input} placeholder={t('login.emailPlaceholder')} placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={dEmail} onChangeText={setDEmail} />

                <Text style={styles.label}>{t('reg.phone')}</Text>
                <TextInput style={styles.input} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" value={dPhone} onChangeText={setDPhone} />

                <Text style={styles.label}>{t('dreg.specialization')}</Text>
                <TextInput style={styles.input} placeholder={t('dreg.specializationPlaceholder')} placeholderTextColor="#aaa" value={dSpecialization} onChangeText={setDSpecialization} />

                <Text style={styles.label}>{t('dreg.licenseNumber')}</Text>
                <TextInput style={styles.input} placeholder={t('dreg.licenseNumber')} placeholderTextColor="#aaa" value={dLicense} onChangeText={setDLicense} />

                <Text style={styles.label}>{t('dreg.hprId')}</Text>
                <TextInput style={styles.input} placeholder="HPR-XXXX-XXXX" placeholderTextColor="#aaa" value={dHprId} onChangeText={setDHprId} />
                <Text style={styles.hint}>{t('dreg.hprHint')}</Text>

                <Text style={styles.label}>{t('dreg.hospitalAffiliation')}</Text>
                <TextInput style={styles.input} placeholder={t('dreg.hospitalAffiliation')} placeholderTextColor="#aaa" value={dAffiliation} onChangeText={setDAffiliation} />

                <Text style={styles.label}>{t('reg.password')} *</Text>
                <View style={styles.pwdRow}>
                  <TextInput style={[styles.input, styles.pwdInput]} placeholder={t('reg.password')} placeholderTextColor="#aaa" secureTextEntry={!showDPwd} value={dPassword} onChangeText={setDPassword} />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowDPwd(p => !p)}>
                    <Ionicons name={showDPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                <TextInput style={styles.input} placeholder={t('reg.confirmPassword')} placeholderTextColor="#aaa" secureTextEntry value={dConfirm} onChangeText={setDConfirm} />

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#1565c0', marginTop: 6 }, dRegLoading && styles.buttonDisabled]}
                  onPress={handleDoctorRegister} disabled={dRegLoading} activeOpacity={0.85}
                >
                  {dRegLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('dreg.submit')}</Text>}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#1565c0' }]}>{t('reg.signInHere')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ── Hospital register form ───────────────────────────────── */}
            {isHospital && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#00695c' }]}>{t('hreg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('hreg.subtitle')}</Text>

                {!!hRegError   && <View style={styles.errorBox}><Text style={styles.errorText}>{hRegError}</Text></View>}
                {!!hRegSuccess && <View style={styles.successBox}><Text style={styles.successText}>{hRegSuccess}</Text></View>}

                <Text style={styles.label}>{t('hreg.hospitalName')} *</Text>
                <TextInput style={styles.input} placeholder={t('hreg.hospitalName')} placeholderTextColor="#aaa" value={hHospName} onChangeText={setHHospName} />

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('hreg.contactPerson')} *</Text>
                    <TextInput style={styles.input} placeholder={t('hreg.contactPerson')} placeholderTextColor="#aaa" value={hContact} onChangeText={setHContact} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('hreg.workEmail')} *</Text>
                    <TextInput style={styles.input} placeholder="work@hospital.com" placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={hEmail} onChangeText={setHEmail} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('hreg.phone')} *</Text>
                    <TextInput style={styles.input} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" value={hPhone} onChangeText={setHPhone} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('hreg.regNumber')}</Text>
                    <TextInput style={styles.input} placeholder="REG-XXXX" placeholderTextColor="#aaa" value={hRegNo} onChangeText={setHRegNo} />
                  </View>
                </View>

                <Text style={styles.label}>{t('hreg.hfrId')}</Text>
                <TextInput style={styles.input} placeholder="HFR-XXXX-XXXX" placeholderTextColor="#aaa" value={hHfrId} onChangeText={setHHfrId} />
                <Text style={styles.hint}>{t('hreg.hfrHint')}</Text>

                <Text style={styles.label}>{t('hreg.address')}</Text>
                <TextInput style={styles.input} placeholder={t('hreg.address')} placeholderTextColor="#aaa" value={hAddress} onChangeText={setHAddress} />

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('hreg.yearsInOp')}</Text>
                    <TextInput style={styles.input} placeholder="e.g. 10" placeholderTextColor="#aaa" keyboardType="numeric" value={hYears} onChangeText={setHYears} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('hreg.departments')}</Text>
                    <TextInput style={styles.input} placeholder={t('hreg.departmentsHint')} placeholderTextColor="#aaa" value={hDepts} onChangeText={setHDepts} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.password')} *</Text>
                    <View style={styles.pwdRow}>
                      <TextInput style={[styles.input, styles.pwdInput]} placeholder={t('reg.password')} placeholderTextColor="#aaa" secureTextEntry={!showHPwd} value={hPassword} onChangeText={setHPassword} />
                      <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowHPwd(p => !p)}>
                        <Ionicons name={showHPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.confirmPassword')} placeholderTextColor="#aaa" secureTextEntry value={hConfirm} onChangeText={setHConfirm} />
                  </View>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#00695c', marginTop: 6 }, hRegLoading && styles.buttonDisabled]}
                  onPress={handleHospitalRegister} disabled={hRegLoading} activeOpacity={0.85}
                >
                  {hRegLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('hreg.submit')}</Text>}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#00695c' }]}>{t('reg.signInHere')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ── Lab register form ────────────────────────────────────── */}
            {isLab && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#e65100' }]}>{t('lreg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('lreg.subtitle')}</Text>

                {!!lRegError   && <View style={styles.errorBox}><Text style={styles.errorText}>{lRegError}</Text></View>}
                {!!lRegSuccess && <View style={styles.successBox}><Text style={styles.successText}>{lRegSuccess}</Text></View>}

                <Text style={styles.label}>{t('lreg.labName')} *</Text>
                <TextInput style={styles.input} placeholder={t('lreg.labName')} placeholderTextColor="#aaa" value={lLabName} onChangeText={setLLabName} />

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('lreg.contactPerson')} *</Text>
                    <TextInput style={styles.input} placeholder={t('lreg.contactPerson')} placeholderTextColor="#aaa" value={lContact} onChangeText={setLContact} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('lreg.workEmail')} *</Text>
                    <TextInput style={styles.input} placeholder="work@lab.com" placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={lEmail} onChangeText={setLEmail} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('lreg.phone')} *</Text>
                    <TextInput style={styles.input} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" value={lPhone} onChangeText={setLPhone} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('lreg.licenseNumber')}</Text>
                    <TextInput style={styles.input} placeholder="LIC-XXXX" placeholderTextColor="#aaa" value={lLicense} onChangeText={setLLicense} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.password')} *</Text>
                    <View style={styles.pwdRow}>
                      <TextInput style={[styles.input, styles.pwdInput]} placeholder={t('reg.password')} placeholderTextColor="#aaa" secureTextEntry={!showLPwd} value={lPassword} onChangeText={setLPassword} />
                      <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowLPwd(p => !p)}>
                        <Ionicons name={showLPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.confirmPassword')} placeholderTextColor="#aaa" secureTextEntry value={lConfirm} onChangeText={setLConfirm} />
                  </View>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <Text style={styles.label}>{t('lreg.address')}</Text>
                <TextInput style={styles.input} placeholder={t('lreg.address')} placeholderTextColor="#aaa" value={lAddress} onChangeText={setLAddress} />

                <Text style={styles.label}>{t('lreg.specialization')}</Text>
                <TextInput style={styles.input} placeholder={t('lreg.specializationPlaceholder')} placeholderTextColor="#aaa" value={lSpecialization} onChangeText={setLSpecialization} />

                <Text style={styles.label}>{t('lreg.notes')}</Text>
                <TextInput
                  style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                  placeholder={t('lreg.notes')} placeholderTextColor="#aaa"
                  multiline numberOfLines={3} value={lNotes} onChangeText={setLNotes}
                />

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#e65100', marginTop: 6 }, lRegLoading && styles.buttonDisabled]}
                  onPress={handleLabRegister} disabled={lRegLoading} activeOpacity={0.85}
                >
                  {lRegLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('lreg.submit')}</Text>}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#e65100' }]}>{t('reg.signInHere')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ── Ambulance register form ──────────────────────────────── */}
            {isAmbulance && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#c62828' }]}>{t('areg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('areg.subtitle')}</Text>

                {!!aRegError   && <View style={styles.errorBox}><Text style={styles.errorText}>{aRegError}</Text></View>}
                {!!aRegSuccess && <View style={styles.successBox}><Text style={styles.successText}>{aRegSuccess}</Text></View>}

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.firstName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.firstName')} placeholderTextColor="#aaa" value={aFirstName} onChangeText={setAFirstName} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.lastName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.lastName')} placeholderTextColor="#aaa" value={aLastName} onChangeText={setALastName} />
                  </View>
                </View>

                <Text style={styles.label}>{t('login.email')} *</Text>
                <TextInput style={styles.input} placeholder={t('login.emailPlaceholder')} placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={aEmail} onChangeText={setAEmail} />

                <Text style={styles.label}>{t('reg.phone')}</Text>
                <TextInput style={styles.input} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" value={aPhone} onChangeText={setAPhone} />

                <Text style={styles.label}>{t('areg.vehicleNumber')}</Text>
                <TextInput style={styles.input} placeholder="MH01AB1234" placeholderTextColor="#aaa" autoCapitalize="characters" value={aVehicleNo} onChangeText={setAVehicleNo} />

                <Text style={styles.label}>{t('areg.drivingLicense')}</Text>
                <TextInput style={styles.input} placeholder="DL-XXXXXX" placeholderTextColor="#aaa" autoCapitalize="characters" value={aDrivingLic} onChangeText={setADrivingLic} />

                <Text style={styles.label}>{t('reg.password')} *</Text>
                <View style={styles.pwdRow}>
                  <TextInput style={[styles.input, styles.pwdInput]} placeholder={t('reg.password')} placeholderTextColor="#aaa" secureTextEntry={!showAPwd} value={aPassword} onChangeText={setAPassword} />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowAPwd(p => !p)}>
                    <Ionicons name={showAPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                <TextInput style={styles.input} placeholder={t('reg.confirmPassword')} placeholderTextColor="#aaa" secureTextEntry value={aConfirm} onChangeText={setAConfirm} />

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#c62828', marginTop: 6 }, aRegLoading && styles.buttonDisabled]}
                  onPress={handleAmbulanceRegister} disabled={aRegLoading} activeOpacity={0.85}
                >
                  {aRegLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('areg.submit')}</Text>}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#c62828' }]}>{t('reg.signInHere')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* ── Asha Didi register form ──────────────────────────────── */}
            {isAsha && activeTab === 'register' && (
              <>
                <Text style={[styles.regTitle, { color: '#558b2f' }]}>{t('ashareg.title')}</Text>
                <Text style={styles.regSubtitle}>{t('ashareg.subtitle')}</Text>

                {!!asRegError   && <View style={styles.errorBox}><Text style={styles.errorText}>{asRegError}</Text></View>}
                {!!asRegSuccess && <View style={styles.successBox}><Text style={styles.successText}>{asRegSuccess}</Text></View>}

                <View style={styles.row2}>
                  <View style={styles.col2}>
                    <Text style={styles.label}>{t('reg.firstName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.firstName')} placeholderTextColor="#aaa" value={asFirstName} onChangeText={setAsFirstName} />
                  </View>
                  <View style={[styles.col2, { marginLeft: 10 }]}>
                    <Text style={styles.label}>{t('reg.lastName')} *</Text>
                    <TextInput style={styles.input} placeholder={t('reg.lastName')} placeholderTextColor="#aaa" value={asLastName} onChangeText={setAsLastName} />
                  </View>
                </View>

                <Text style={styles.label}>{t('login.email')} *</Text>
                <TextInput style={styles.input} placeholder={t('login.emailPlaceholder')} placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={asEmail} onChangeText={setAsEmail} />

                <Text style={styles.label}>{t('reg.phone')}</Text>
                <TextInput style={styles.input} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" value={asPhone} onChangeText={setAsPhone} />

                <Text style={styles.label}>{t('ashareg.workerId')}</Text>
                <TextInput style={styles.input} placeholder="ASHA-XXXX" placeholderTextColor="#aaa" value={asWorkerId} onChangeText={setAsWorkerId} />

                <Text style={styles.label}>{t('ashareg.village')}</Text>
                <TextInput style={styles.input} placeholder="e.g. Rampur, District XYZ" placeholderTextColor="#aaa" value={asVillage} onChangeText={setAsVillage} />

                <Text style={styles.label}>{t('reg.password')} *</Text>
                <View style={styles.pwdRow}>
                  <TextInput style={[styles.input, styles.pwdInput]} placeholder={t('reg.password')} placeholderTextColor="#aaa" secureTextEntry={!showAsPwd} value={asPassword} onChangeText={setAsPassword} />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowAsPwd(p => !p)}>
                    <Ionicons name={showAsPwd ? 'eye-off' : 'eye'} size={20} color="#888" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.hint}>{t('reg.passwordHint')}</Text>

                <Text style={styles.label}>{t('reg.confirmPassword')} *</Text>
                <TextInput style={styles.input} placeholder={t('reg.confirmPassword')} placeholderTextColor="#aaa" secureTextEntry value={asConfirm} onChangeText={setAsConfirm} />

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#558b2f', marginTop: 6 }, asRegLoading && styles.buttonDisabled]}
                  onPress={handleAshaRegister} disabled={asRegLoading} activeOpacity={0.85}
                >
                  {asRegLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('ashareg.submit')}</Text>}
                </TouchableOpacity>

                <View style={styles.switchRow}>
                  <Text style={styles.switchTxt}>{t('reg.alreadyHave')} </Text>
                  <TouchableOpacity onPress={() => setActiveTab('signin')}>
                    <Text style={[styles.switchLink, { color: '#558b2f' }]}>{t('reg.signInHere')}</Text>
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
