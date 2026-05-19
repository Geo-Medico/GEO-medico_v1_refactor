import React, { useRef, useState } from 'react';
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
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Otp'> };

const OTP_LENGTH = 6;

export default function OtpScreen({ navigation }: Props) {
  const { confirmOtp, maskedPhone } = useAuth();
  const { t } = useTranslation();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const inputs = useRef<(TextInput | null)[]>([]);

  const handleChange = (val: string, idx: number) => {
    const cleaned = val.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[idx] = cleaned;
    setDigits(next);
    if (cleaned && idx < OTP_LENGTH - 1) {
      inputs.current[idx + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, idx: number) => {
    if (key === 'Backspace' && !digits[idx] && idx > 0) {
      const next = [...digits];
      next[idx - 1] = '';
      setDigits(next);
      inputs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otp = digits.join('');
    if (otp.length < OTP_LENGTH) {
      setError(t('otp.allDigits', { n: OTP_LENGTH }));
      return;
    }
    setError('');
    setLoading(true);
    const result = await confirmOtp(otp);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputs.current[0]?.focus();
    }
    // On success, AuthContext sets user → AppNavigator switches automatically
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>✉</Text>
          </View>
          <Text style={styles.title}>{t('otp.title')}</Text>
          <Text style={styles.subtitle}>
            {t('otp.subtitle')}{'\n'}
            <Text style={styles.phone}>{maskedPhone ?? t('otp.phone')}</Text>
          </Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* OTP Digit Boxes */}
          <View style={styles.otpRow}>
            {digits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r) => { inputs.current[i] = r; }}
                style={[styles.digitBox, d ? styles.digitBoxFilled : null]}
                value={d}
                onChangeText={(v) => handleChange(v, i)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
                selectTextOnFocus
              />
            ))}
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t('otp.verify')}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← {t('login.changeRole')}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const PURPLE = '#6a0dad';

const styles = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: '#f5f0ff' },
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },

  header:     { alignItems: 'center', marginBottom: 28 },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', marginBottom: 14,
    shadowColor: PURPLE, shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  iconText: { fontSize: 30 },
  title:    { fontSize: 22, fontWeight: '800', color: '#1a1a2e', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22 },
  phone:    { fontWeight: '700', color: PURPLE },

  card: {
    width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 4, alignItems: 'center',
  },

  errorBox: {
    backgroundColor: '#fdecea', borderRadius: 8, padding: 10, marginBottom: 16,
    borderLeftWidth: 3, borderLeftColor: '#e53935', width: '100%',
  },
  errorText: { color: '#c62828', fontSize: 13 },

  otpRow:        { flexDirection: 'row', gap: 10, marginBottom: 28 },
  digitBox:      {
    width: 44, height: 54, borderWidth: 1.5, borderColor: '#ddd',
    borderRadius: 10, fontSize: 22, fontWeight: '700', color: '#1a1a2e',
    backgroundColor: '#fafafa',
  },
  digitBoxFilled: { borderColor: PURPLE, backgroundColor: '#f5f0ff' },

  button: {
    backgroundColor: PURPLE, borderRadius: 10, paddingVertical: 14,
    alignItems: 'center', width: '100%',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText:     { color: '#fff', fontSize: 16, fontWeight: '700' },

  backBtn:  { marginTop: 16 },
  backText: { color: PURPLE, fontSize: 14, fontWeight: '600' },
});
