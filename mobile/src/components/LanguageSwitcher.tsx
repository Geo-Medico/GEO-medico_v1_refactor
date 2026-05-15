import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  ScrollView, Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LangCode } from '../i18n';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { LANG_STORAGE_KEY } from '../i18n';

interface Props {
  accentColor?: string;
}

export default function LanguageSwitcher({ accentColor = '#6a0dad' }: Props) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = SUPPORTED_LANGUAGES.find(l => l.code === i18n.language) ?? SUPPORTED_LANGUAGES[0];

  const handleSelect = (code: LangCode) => {
    setOpen(false);
    // Change language immediately via the hook's i18n instance,
    // then persist in the background
    i18n.changeLanguage(code);
    AsyncStorage.setItem(LANG_STORAGE_KEY, code).catch(() => {});
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.pill, { borderColor: accentColor + '44' }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
      >
        <Ionicons name="language-outline" size={14} color={accentColor} />
        <Text style={[styles.pillTxt, { color: accentColor }]}>{current.native}</Text>
        <Ionicons name="chevron-down" size={12} color={accentColor} />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Ionicons name="language" size={20} color="#1a1a2e" />
              <Text style={styles.headerTxt}>{t('lang.select')}</Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color="#888" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {SUPPORTED_LANGUAGES.map(lang => {
                const active = lang.code === i18n.language;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.row, active && styles.rowActive]}
                    onPress={() => handleSelect(lang.code)}
                    activeOpacity={0.75}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={[styles.native, active && { color: '#6a0dad' }]}>
                        {lang.native}
                      </Text>
                      <Text style={styles.english}>{lang.english}</Text>
                    </View>
                    {active && (
                      <Ionicons name="checkmark-circle" size={20} color="#6a0dad" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#fff',
  },
  pillTxt: { fontSize: 12, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 10,
  },
  headerTxt: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1a1a2e' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f7f7f7',
  },
  rowActive: { backgroundColor: '#f3e8ff' },
  rowLeft: { flex: 1 },
  native: { fontSize: 15, fontWeight: '700', color: '#1a1a2e' },
  english: { fontSize: 12, color: '#888', marginTop: 1 },
});
