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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
  route: RouteProp<AuthStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation, route }: Props) {
  const { login } = useAuth();
  const { t } = useTranslation();
  const { role = 'patient', roleLabel = 'Patient', roleColor = '#6a0dad' } = route.params ?? {};

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError(t('login.requiredFields'));
      return;
    }
    setError('');
    setLoading(true);
    const result = await login(email.trim().toLowerCase(), password, role);
    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else if (result.mfaRequired) {
      navigation.navigate('Otp');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: roleColor + '0f' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Back to role select */}
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={roleColor} />
          <Text style={[styles.backTxt, { color: roleColor }]}>{t('login.changeRole')}</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Image
            source={require('../../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          {/* Role pill */}
          <View style={[styles.rolePill, { backgroundColor: roleColor }]}>
            <Text style={styles.rolePillTxt}>{roleLabel}</Text>
          </View>
          <Text style={styles.tagline}>{t('login.signInTo', { role: roleLabel })}</Text>
        </View>

        {/* Card */}
        <View style={[styles.card, { borderTopColor: roleColor, borderTopWidth: 3 }]}>
          <Text style={[styles.title, { color: roleColor }]}>{t('login.welcomeBack')}</Text>
          <Text style={styles.subtitle}>{t('login.subtitle')}</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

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
          <TextInput
            style={styles.input}
            placeholder={t('login.passwordPlaceholder')}
            placeholderTextColor="#aaa"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[styles.button, { backgroundColor: roleColor }, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t('login.signIn')}</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Having trouble? Contact{' '}
          <Text style={[styles.footerLink, { color: roleColor }]}>info@geomedico.com</Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:      { flex: 1 },
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },

  backBtn:   { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 4 },
  backTxt:   { fontSize: 13, fontWeight: '600' },

  header:    { alignItems: 'center', marginBottom: 24 },
  logo:      { width: 150, height: 56, marginBottom: 12 },
  rolePill:  { paddingHorizontal: 16, paddingVertical: 5, borderRadius: 20, marginBottom: 8 },
  rolePillTxt: { color: '#fff', fontWeight: '800', fontSize: 13, letterSpacing: 0.3 },
  tagline:   { fontSize: 13, color: '#888' },

  card: {
    width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  title:    { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 20 },

  errorBox: {
    backgroundColor: '#fdecea', borderRadius: 8, padding: 10, marginBottom: 16,
    borderLeftWidth: 3, borderLeftColor: '#e53935',
  },
  errorText: { color: '#c62828', fontSize: 13 },

  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#1a1a2e', backgroundColor: '#fafafa',
    marginBottom: 16,
  },

  button:         { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText:     { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },

  footer:     { marginTop: 24, fontSize: 12, color: '#aaa', textAlign: 'center' },
  footerLink: { fontWeight: '600' },
});
