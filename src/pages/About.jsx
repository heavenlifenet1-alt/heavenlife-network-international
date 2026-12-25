import { Target, Eye, HeartHandshake, Award, Globe, Users, ChevronLeft, ChevronRight, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useState, useEffect } from 'react'
import { apiUrl } from '../utils/api'
import { trackPageView, trackSession } from '../utils/analytics'

const About = () => {
  const { t, i18n } = useTranslation()
  const [activeCard, setActiveCard] = useState('story')
  const [aboutSettings, setAboutSettings] = useState({
    founderImage: '/founder-image.jpg',
    translations: {},
    updatedAt: null
  })

  useEffect(() => {
    trackPageView('/about')
    trackSession()
  }, [])

  const getCurrentLocale = () => {
    const selectedLanguage = i18n.resolvedLanguage || i18n.language || 'en'
    return selectedLanguage.split('-')[0]
  }

  const getLocalizedFounderValue = (field, fallback) => {
    const locale = getCurrentLocale()
    const translations = aboutSettings.translations || {}
    return translations[locale]?.[field] || translations.en?.[field] || fallback
  }

  const applyAboutSettings = (data) => {
    setAboutSettings((prevSettings) => ({
      founderImage: data?.founderImage || prevSettings.founderImage || '/founder-image.jpg',
      translations: data?.translations || prevSettings.translations || {},
      updatedAt: data?.updatedAt || prevSettings.updatedAt || null
    }))
  }

  useEffect(() => {
    let isMounted = true

    const fetchAboutSettings = async () => {
      try {
        const response = await fetch(apiUrl('/api/about/settings'))
        if (response.ok) {
          const data = await response.json()
          if (isMounted) {
            applyAboutSettings(data)
          }
        }
      } catch (error) {
        console.error('Error fetching about settings:', error)
      }
    }

    fetchAboutSettings()

    const pollInterval = window.setInterval(fetchAboutSettings, 5000)
    const handleStorageChange = (event) => {
      if (event.key === 'about-settings-updated') {
        fetchAboutSettings()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('focus', fetchAboutSettings)

    return () => {
      isMounted = false
      window.clearInterval(pollInterval)
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('focus', fetchAboutSettings)
    }
  }, [i18n])
  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-white mb-4">{t('about.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('about.subtitle')}
          </p>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
                <Target className="h-6 w-6 text-heaven-dark" />
              </div>
              <h2 className="text-2xl font-bold text-white">{t('about.ourMission')}</h2>
            </div>
            <p className="text-gray-300 leading-relaxed">
              {t('about.ourMissionDesc')}
            </p>
          </div>

          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
                <Eye className="h-6 w-6 text-heaven-dark" />
              </div>
              <h2 className="text-2xl font-bold text-white">{t('about.ourVision')}</h2>
            </div>
            <p className="text-gray-300 leading-relaxed">
              {t('about.ourVisionDesc')}
            </p>
          </div>
        </div>

        {/* Core Values */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-white text-center mb-12">{t('about.coreValues')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <HeartHandshake className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.loveCompassion')}</h3>
              <p className="text-gray-400 text-sm">{t('about.loveCompassionDesc')}</p>
            </div>

            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <Users className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.community')}</h3>
              <p className="text-gray-400 text-sm">{t('about.communityDesc')}</p>
            </div>

            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <Award className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.excellence')}</h3>
              <p className="text-gray-400 text-sm">{t('about.excellenceDesc')}</p>
            </div>

            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <Globe className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.globalImpact')}</h3>
              <p className="text-gray-400 text-sm">{t('about.globalImpactDesc')}</p>
            </div>

            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <Target className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.integrity')}</h3>
              <p className="text-gray-400 text-sm">{t('about.integrityDesc')}</p>
            </div>

            <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 text-center">
              <HeartHandshake className="h-12 w-12 text-heaven-gold mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{t('about.service')}</h3>
              <p className="text-gray-400 text-sm">{t('about.serviceDesc')}</p>
            </div>
          </div>
        </div>

        {/* Our Story / About Founders Carousel */}
        <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl font-bold text-white">
              {activeCard === 'story' ? t('about.ourStory') : t('about.aboutFounders')}
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setActiveCard('story')}
                className={`px-4 py-2 rounded-lg transition-all duration-300 ${
                  activeCard === 'story'
                    ? 'bg-gradient-gold text-heaven-dark font-semibold'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                {t('about.ourStory')}
              </button>
              <button
                onClick={() => setActiveCard('founders')}
                className={`px-4 py-2 rounded-lg transition-all duration-300 ${
                  activeCard === 'founders'
                    ? 'bg-gradient-gold text-heaven-dark font-semibold'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                {t('about.aboutFounders')}
              </button>
            </div>
          </div>

          <div className="relative">
            {/* Swipe Navigation Buttons */}
            <button
              onClick={() => setActiveCard(activeCard === 'story' ? 'founders' : 'story')}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-gradient-gold rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-300"
              aria-label="Swipe right"
            >
              <ChevronRight className="h-5 w-5 text-heaven-dark" />
            </button>

            <div className="overflow-hidden">
              <div
                className={`flex transition-transform duration-500 ease-in-out ${
                  activeCard === 'founders' ? '-translate-x-full' : 'translate-x-0'
                }`}
              >
                {/* Our Story Card */}
                <div className="w-full flex-shrink-0 pr-12">
                  <div className="space-y-4 text-gray-300 leading-relaxed">
                    <p>{t('about.ourStoryDesc1')}</p>
                    <p>{t('about.ourStoryDesc2')}</p>
                    <p>{t('about.ourStoryDesc3')}</p>
                  </div>
                </div>

                {/* About Founders Card */}
                <div className="w-full flex-shrink-0">
                  <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                    {/* Founder Image with Beautiful Blending - Left Side */}
                    <div className="w-full md:w-[32%] lg:w-[28%] flex-shrink-0">
                      <div className="relative rounded-2xl overflow-hidden h-full max-h-[360px] bg-heaven-dark/40">
                        <div className="absolute inset-0 bg-gradient-to-br from-heaven-purple/30 via-heaven-gold/20 to-heaven-purple/30 z-0"></div>
                        <img
                          src={aboutSettings.founderImage}
                          alt={getLocalizedFounderValue('founderName', 'Founder')}
                          className="relative z-10 w-full h-full object-contain object-center min-h-[240px] max-h-[360px] bg-heaven-dark/40"
                          onError={(e) => {
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%231a1a2e" width="400" height="300"/%3E%3Ccircle cx="200" cy="120" r="50" fill="%23d4af37"/%3E%3Crect x="150" y="180" width="100" height="80" rx="10" fill="%23d4af37"/%3E%3Ctext x="200" y="280" text-anchor="middle" fill="%23d4af37" font-size="14"%3EFounder Image%3C/text%3E%3C/svg%3E'
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-heaven-dark/80 via-transparent to-transparent z-20"></div>
                      </div>
                    </div>

                    {/* Founder Text - Right Side */}
                    <div className={`w-full md:w-2/3 space-y-4 text-gray-300 leading-relaxed ${getCurrentLocale() === 'ar' ? 'text-right' : 'text-left'}`}>
                      <h3 className="text-2xl font-bold text-white flex items-center">
                        {getCurrentLocale() === 'ar' ? (
                          <>
                            {getLocalizedFounderValue('founderName', t('about.founderName'))}
                            <User className="h-6 w-6 text-heaven-gold ml-3" />
                          </>
                        ) : (
                          <>
                            <User className="h-6 w-6 text-heaven-gold mr-3" />
                            {getLocalizedFounderValue('founderName', t('about.founderName'))}
                          </>
                        )}
                      </h3>
                      <p className="text-heaven-gold font-semibold">{getLocalizedFounderValue('founderTitle', t('about.founderTitle'))}</p>
                      <p>{getLocalizedFounderValue('founderBio1', t('about.founderBio1'))}</p>
                      <p>{getLocalizedFounderValue('founderBio2', t('about.founderBio2'))}</p>
                      <p>{getLocalizedFounderValue('founderBio3', t('about.founderBio3'))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default About
