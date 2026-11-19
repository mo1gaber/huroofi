import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import arTranslations from './locales/ar.json';
import zhTranslations from './locales/zh.json';
import enTranslations from './locales/en.json';

const resources = {
  ar: { translation: arTranslations },
  zh: { translation: zhTranslations },
  en: { translation: enTranslations },
};

/** Apply RTL + Arabic font to <html> whenever language changes */
function applyDirection(lang: string) {
  const isRTL = lang === 'ar';
  document.documentElement.dir  = isRTL ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  if (isRTL) {
    document.documentElement.setAttribute('data-arabic', 'true');
  } else {
    document.documentElement.removeAttribute('data-arabic');
  }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'zh',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'aq-language', // dedicated key
    },
  });

// Apply on startup
applyDirection(i18n.language);

// Apply whenever user switches language
i18n.on('languageChanged', applyDirection);

export default i18n;
