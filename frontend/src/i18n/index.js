import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enTranslation from '../locales/en/translation.json';
import teTranslation from '../locales/te/translation.json';
import hiTranslation from '../locales/hi/translation.json';

export const UI_LANGUAGE_STORAGE_KEY = 'coderecall_ui_language';
export const CHAT_LANGUAGE_STORAGE_KEY = 'coderecall_chat_language';
export const TOUR_COMPLETED_STORAGE_KEY = 'coderecall_tour_completed';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'te', label: 'తెలుగు (Telugu)', short: 'TE' },
  { code: 'hi', label: 'हिन्दी (Hindi)', short: 'HI' },
];

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

export const getStoredLanguage = (key, fallback = 'en') => {
  try {
    const val = localStorage.getItem(key);
    if (val && SUPPORTED_CODES.has(val)) return val;
  } catch {
    // ignore storage errors
  }
  return fallback;
};

export const saveStoredLanguage = (key, code) => {
  if (!SUPPORTED_CODES.has(code)) return;
  try {
    localStorage.setItem(key, code);
  } catch {
    // ignore storage errors
  }
};

export const applyDocumentLanguage = (lang) => {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = SUPPORTED_CODES.has(lang) ? lang : 'en';
  }
};

const initialUiLang = getStoredLanguage(UI_LANGUAGE_STORAGE_KEY, 'en');

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: enTranslation },
    te: { translation: teTranslation },
    hi: { translation: hiTranslation },
  },
  lng: initialUiLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false, // React already escapes output
  },
});

applyDocumentLanguage(initialUiLang);

i18n.on('languageChanged', (lng) => {
  const safe = SUPPORTED_CODES.has(lng) ? lng : 'en';
  saveStoredLanguage(UI_LANGUAGE_STORAGE_KEY, safe);
  applyDocumentLanguage(safe);
});

export default i18n;
