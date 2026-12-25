import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import enTranslations from './locales/en.json'
import swTranslations from './locales/sw.json'
import esTranslations from './locales/es.json'
import arTranslations from './locales/ar.json'
import frTranslations from './locales/fr.json'

const resources = {
  en: { translation: enTranslations },
  sw: { translation: swTranslations },
  es: { translation: esTranslations },
  ar: { translation: arTranslations },
  fr: { translation: frTranslations }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    lng: 'en',
    supportedLngs: ['en', 'sw', 'es', 'ar', 'fr'],
    nonExplicitSupportedLngs: true,
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  })

// Keep <html lang/dir> in sync so Arabic renders RTL even on first load
const applyDocumentDirection = (lng) => {
  const code = (lng || 'en').split('-')[0]
  document.documentElement.lang = code
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr'
}

applyDocumentDirection(i18n.language)
i18n.on('languageChanged', applyDocumentDirection)

export default i18n
