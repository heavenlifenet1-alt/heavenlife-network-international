import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'
import { SUPPORTED_LANGUAGES } from '../utils/constants'

const LanguageSwitcher = () => {
  const { i18n } = useTranslation()

  const currentLanguage = SUPPORTED_LANGUAGES.find(lang => lang.code === i18n.language) || SUPPORTED_LANGUAGES[0]

  const handleLanguageChange = (langCode) => {
    i18n.changeLanguage(langCode)
    document.documentElement.dir = langCode === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = langCode
  }

  return (
    <div className="relative group">
      <button className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-300 hover:text-heaven-gold transition-colors">
        <Globe className="h-4 w-4" />
        <span>{currentLanguage.flag}</span>
        <span className="hidden sm:inline">{currentLanguage.name}</span>
      </button>
      
      <div className="absolute right-0 mt-2 w-48 bg-heaven-dark/95 backdrop-blur-md border border-heaven-gold/20 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
        <div className="py-2">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center space-x-3 ${
                i18n.language === lang.code
                  ? 'bg-heaven-gold/20 text-heaven-gold'
                  : 'text-gray-300 hover:bg-white/10 hover:text-heaven-gold'
              }`}
            >
              <span>{lang.flag}</span>
              <span>{lang.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default LanguageSwitcher
