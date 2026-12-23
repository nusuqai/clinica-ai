import AsyncStorage from '@react-native-async-storage/async-storage';
import DefaultI18n, { LanguageDetectorAsyncModule } from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import dayjs from 'dayjs';
import 'dayjs/locale/ar'; // Import Arabic locale
import { I18nManager, Platform } from 'react-native';
import en from './en.json';
import ar from './ar.json';
import { TranslationKeyEnum } from '@/@types/TranslationKeyEnum';
import dayjsArabicLocalization from '@/constants/dayjsArabicLocalization';
import reloadApp from '@/utils/reloadApp';

export const locales = {
  en: {
    translation: en,
  },
  ar: {
    translation: ar,
  },
};

/** The clinic staff app is Arabic-first; English is the second language. */
export const DEFAULT_LOCALE = 'ar';

const systemLocales = Localization.getLocales();

const defaultLang = systemLocales[0]?.languageCode === 'en' ? 'en' : DEFAULT_LOCALE;

export const currentLanguage = I18nManager.isRTL ? 'ar' : 'en';

/**
 * Applies the layout direction. React Native only picks up a direction
 * change after a reload, so reload once when the running direction is wrong.
 */
const setRTL = (isRTL: boolean) => {
  I18nManager.allowRTL(isRTL);
  I18nManager.forceRTL(isRTL);
  if (Platform.OS !== 'web' && I18nManager.isRTL !== isRTL) {
    reloadApp();
  }
};

const applyLanguage = (lang: string) => {
  if (lang === 'ar') {
    dayjs.locale('ar', dayjsArabicLocalization);
    setRTL(true);
  } else {
    dayjs.locale('en');
    setRTL(false);
  }
};

/** Web static rendering runs in Node, where AsyncStorage (window.localStorage) doesn't exist. */
const isStaticRender = Platform.OS === 'web' && typeof window === 'undefined';

const useLanguageStorage: LanguageDetectorAsyncModule = {
  type: 'languageDetector',
  async: true,
  detect: (callback) => {
    if (isStaticRender) return callback(DEFAULT_LOCALE);
    AsyncStorage.getItem('lang').then((savedLang) => {
      // First launch: Arabic unless the device is set to English
      const lang = savedLang || defaultLang;
      if (!savedLang) AsyncStorage.setItem('lang', lang);
      applyLanguage(lang);
      return callback(lang);
    });
  },
  init: () => null,
  cacheUserLanguage: (language: string) => {
    if (isStaticRender) return;
    AsyncStorage.setItem('lang', language);
    applyLanguage(language);
  },
};

/* eslint-disable react-hooks/rules-of-hooks */
DefaultI18n.use(useLanguageStorage)
  .use(initReactI18next)
  .init({
    fallbackLng: DEFAULT_LOCALE,
    resources: locales,
    // React Native renders text, not HTML: escaping would show names like "A & B" as entities.
    interpolation: { escapeValue: false },
    react: {
      useSuspense: false,
    },
  });

const i18n = {
  ...DefaultI18n,
  t: (key: TranslationKeyEnum) => DefaultI18n.t(key),
};

export default i18n;
