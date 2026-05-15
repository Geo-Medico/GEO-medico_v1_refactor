import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resources, LangCode } from './translations';

export const LANG_STORAGE_KEY = '@geomedico_lang';

const SUPPORTED: LangCode[] = ['en', 'hi', 'or', 'ml', 'mr', 'te', 'ta', 'kn', 'bn'];

export async function getStoredLang(): Promise<LangCode> {
  try {
    const stored = await AsyncStorage.getItem(LANG_STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored as LangCode)) return stored as LangCode;
  } catch {}
  // Fallback: use device locale
  const deviceLocale = (Localization.getLocales()[0]?.languageCode ?? 'en').split('-')[0];
  return SUPPORTED.includes(deviceLocale as LangCode) ? (deviceLocale as LangCode) : 'en';
}

export async function setStoredLang(lang: LangCode): Promise<void> {
  await AsyncStorage.setItem(LANG_STORAGE_KEY, lang);
  await i18n.changeLanguage(lang);
}

export async function initI18n(): Promise<void> {
  const lang = await getStoredLang();

  if (!i18n.isInitialized) {
    await i18n
      .use(initReactI18next)
      .init({
        resources,
        lng: lang,
        fallbackLng: 'en',
        interpolation: { escapeValue: false },
        compatibilityJSON: 'v4',
        keySeparator: false,
        nsSeparator: false,
      });
  } else {
    await i18n.changeLanguage(lang);
  }
}

export default i18n;
export type { LangCode };
