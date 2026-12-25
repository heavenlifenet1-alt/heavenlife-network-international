import { useEffect, useState } from 'react'
import { Monitor, Smartphone, Apple, Download, Sparkles, Heart, BookOpen, Users, Zap, Shield, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { apiUrl } from '../utils/api'
import { trackPageView, trackSession } from '../utils/analytics'

const AppDownload = () => {
  const { t, i18n } = useTranslation()

  useEffect(() => {
    trackPageView('/download')
    trackSession()
  }, [])
  const [downloadSettings, setDownloadSettings] = useState({
    appLogo: '',
    heroTitle: t('download.title'),
    heroSubtitle: t('download.subtitle'),
    availableBadge: t('download.availableOnAllPlatforms'),
    choosePlatformTitle: t('download.choosePlatform'),
    choosePlatformDesc: t('download.choosePlatformDesc'),
    whyDownloadTitle: t('download.whyDownload'),
    whyDownloadDesc: t('download.whyDownloadDesc'),
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: t('download.startJourney'),
    ctaDesc: t('download.startJourneyDesc'),
    ctaButton: t('download.backToDownloads')
  })
  const [platforms, setPlatforms] = useState([])
  const [features, setFeatures] = useState([])
  const [heroMedia, setHeroMedia] = useState([])
  const [activeMedia, setActiveMedia] = useState(0)
  const [loading, setLoading] = useState(true)

  const getCurrentLocale = () => {
    const selectedLanguage = i18n.resolvedLanguage || i18n.language || 'en'
    return selectedLanguage.split('-')[0]
  }

  const getLocalizedValue = (item, field, fallback) => {
    const locale = getCurrentLocale()
    const translations = item?.translations || {}
    return translations[locale]?.[field] || translations.en?.[field] || fallback
  }

  useEffect(() => {
    const loadDownloadData = async () => {
      try {
        const [settingsRes, platformsRes, featuresRes] = await Promise.all([
          fetch(apiUrl('/api/download/settings')),
          fetch(apiUrl('/api/download/platforms')),
          fetch(apiUrl('/api/download/features'))
        ])

        if (settingsRes.ok) {
          const settingsData = await settingsRes.json()
          if (Array.isArray(settingsData.heroMedia)) {
            setHeroMedia(settingsData.heroMedia.filter((m) => m && m.src))
          }
          const locale = getCurrentLocale()
          const translations = settingsData.translations || {}
          const localizedSettings = translations[locale] || translations.en || {}
          setDownloadSettings({
            appLogo: settingsData.appLogo || '',
            heroTitle: localizedSettings.heroTitle || settingsData.heroTitle || t('download.title'),
            heroSubtitle: localizedSettings.heroSubtitle || settingsData.heroSubtitle || t('download.subtitle'),
            availableBadge: localizedSettings.availableBadge || settingsData.availableBadge || t('download.availableOnAllPlatforms'),
            choosePlatformTitle: localizedSettings.choosePlatformTitle || settingsData.choosePlatformTitle || t('download.choosePlatform'),
            choosePlatformDesc: localizedSettings.choosePlatformDesc || settingsData.choosePlatformDesc || t('download.choosePlatformDesc'),
            whyDownloadTitle: localizedSettings.whyDownloadTitle || settingsData.whyDownloadTitle || t('download.whyDownload'),
            whyDownloadDesc: localizedSettings.whyDownloadDesc || settingsData.whyDownloadDesc || t('download.whyDownloadDesc'),
            stats: localizedSettings.stats || settingsData.stats || {
              activeUsers: '50K+',
              appRating: '4.9',
              support: '24/7'
            },
            ctaTitle: localizedSettings.ctaTitle || settingsData.ctaTitle || t('download.startJourney'),
            ctaDesc: localizedSettings.ctaDesc || settingsData.ctaDesc || t('download.startJourneyDesc'),
            ctaButton: localizedSettings.ctaButton || settingsData.ctaButton || t('download.backToDownloads')
          })
        }

        if (platformsRes.ok) {
          const platformsData = await platformsRes.json()
          setPlatforms(platformsData.filter((platform) => platform.enabled !== false))
        }

        if (featuresRes.ok) {
          const featuresData = await featuresRes.json()
          setFeatures(featuresData.filter((feature) => feature.enabled !== false))
        }
      } catch (error) {
        console.error('Error fetching download page data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadDownloadData()
  }, [i18n.language, t])

  useEffect(() => {
    if (heroMedia.length <= 1) return
    const interval = setInterval(() => {
      setActiveMedia((prev) => (prev + 1) % heroMedia.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [heroMedia.length])

  const platformIcons = {
    Windows: Monitor,
    Mac: Apple,
    Android: Smartphone,
    iPhone: Apple
  }

  const platformColors = {
    Windows: 'from-blue-500 to-blue-700',
    Mac: 'from-gray-600 to-gray-800',
    Android: 'from-green-500 to-green-700',
    iPhone: 'from-purple-500 to-purple-700'
  }

  const featureIcons = {
    'Daily Devotionals': Heart,
    'Community Connection': Users,
    'Sermon Library': BookOpen,
    'Event Notifications': Sparkles,
    'Fast & Reliable': Zap,
    'Secure & Private': Shield,
    'Real-time Updates': Clock
  }

  const featureColors = {
    'Daily Devotionals': 'from-red-500 to-pink-600',
    'Community Connection': 'from-blue-500 to-cyan-600',
    'Sermon Library': 'from-amber-500 to-orange-600',
    'Event Notifications': 'from-purple-500 to-violet-600',
    'Fast & Reliable': 'from-yellow-500 to-amber-600',
    'Secure & Private': 'from-emerald-500 to-teal-600',
    'Real-time Updates': 'from-indigo-500 to-blue-600'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading download page...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/50 via-purple-900/50 to-slate-900"></div>
        {heroMedia.length > 0 && (
          <div className="absolute inset-0 overflow-hidden">
            {heroMedia.map((media, index) =>
              media.type === 'image' ? (
                <img
                  key={`${media.src}-${index}`}
                  src={media.src.startsWith('data:') ? media.src : apiUrl(media.src)}
                  alt=""
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                    index === activeMedia ? 'opacity-40' : 'opacity-0'
                  }`}
                />
              ) : null
            )}
            {heroMedia[activeMedia]?.type === 'video' && (
              <video
                key={heroMedia[activeMedia].src}
                src={apiUrl(heroMedia[activeMedia].src)}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 w-full h-full object-cover opacity-40 hero-fade-in"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/60 via-transparent to-slate-900/80"></div>
          </div>
        )}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="text-center">
            <div className="relative inline-flex flex-col items-center mb-14">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-2xl shadow-blue-500/30 flex items-center justify-center overflow-hidden">
                {downloadSettings.appLogo ? (
                  <img
                    src={downloadSettings.appLogo.startsWith('data:') ? downloadSettings.appLogo : apiUrl(downloadSettings.appLogo)}
                    alt="Lifehub"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Download className="h-16 w-16 text-white" />
                )}
              </div>
              <div
                className="absolute left-1/2 -translate-x-1/2 top-full -mt-5 w-64 px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg shadow-blue-500/30"
                style={{
                  maskImage: 'linear-gradient(to right, transparent, black 18%, black 82%, transparent)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent, black 18%, black 82%, transparent)'
                }}
              >
                <span className="block text-center text-white text-xs font-bold tracking-wide uppercase whitespace-nowrap">
                  {downloadSettings.availableBadge}
                </span>
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight">
              {downloadSettings.heroTitle}
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed">
              {downloadSettings.heroSubtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Download Platforms Section */}
      <section className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">{downloadSettings.choosePlatformTitle}</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              {downloadSettings.choosePlatformDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {platforms.map((platform) => {
              const Icon = platformIcons[platform.name] || Monitor
              const colorClass = platformColors[platform.name] || 'from-blue-500 to-blue-700'
              const localizedName = getLocalizedValue(platform, 'name', platform.name)
              const localizedDescription = getLocalizedValue(platform, 'description', platform.description)
              return (
                <div key={platform.id || platform.name} className="group relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative bg-slate-800/50 backdrop-blur-sm p-8 rounded-2xl border border-slate-700/50 hover:border-blue-500/50 transition-all duration-300 hover:transform hover:-translate-y-1 h-full flex flex-col">
                    <div className={`w-16 h-16 bg-gradient-to-r ${colorClass} rounded-xl flex items-center justify-center mb-6 mx-auto shadow-lg`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-bold text-white">{localizedName}</h3>
                      <span className="px-2 py-1 text-xs font-semibold rounded bg-slate-700 text-gray-300">{platform.badge}</span>
                    </div>
                    <p className="text-gray-400 text-sm mb-6 flex-grow">{localizedDescription}</p>
                    <button
                      className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-300 ${
                        platform.comingSoon || (!platform.downloadUrl && !platform.localFile)
                          ? 'bg-slate-700 text-gray-400 cursor-not-allowed'
                          : `bg-gradient-to-r ${colorClass} text-white hover:shadow-lg`
                      }`}
                      disabled={platform.comingSoon || (!platform.downloadUrl && !platform.localFile)}
                      onClick={() => {
                        if (!platform.comingSoon) {
                          const downloadLink = platform.downloadUrl || (platform.localFile ? `/downloads/${platform.localFile}` : null)
                          if (downloadLink) {
                            // Check if it's a local file (starts with /downloads/)
                            if (downloadLink.startsWith('/downloads/')) {
                              // Direct download - create a link and click it
                              const link = document.createElement('a')
                              link.href = downloadLink
                              link.download = downloadLink.split('/').pop()
                              document.body.appendChild(link)
                              link.click()
                              document.body.removeChild(link)
                            } else {
                              // External link - open in new tab
                              window.open(downloadLink, '_blank', 'noopener,noreferrer')
                            }
                          }
                        }
                      }}
                    >
                      {platform.comingSoon ? t('download.comingSoon') : ((!platform.downloadUrl && !platform.localFile) ? 'Coming Soon' : t('download.downloadNow'))}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">{downloadSettings.whyDownloadTitle}</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              {downloadSettings.whyDownloadDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = featureIcons[feature.title] || Heart
              const colorClass = featureColors[feature.title] || 'from-red-500 to-pink-600'
              const localizedTitle = getLocalizedValue(feature, 'title', feature.title)
              const localizedDescription = getLocalizedValue(feature, 'description', feature.description)
              return (
                <div key={feature.id || feature.title} className="group relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative bg-slate-800/50 backdrop-blur-sm p-8 rounded-2xl border border-slate-700/50 hover:border-blue-500/30 transition-all duration-300">
                    <div className={`w-14 h-14 bg-gradient-to-r ${colorClass} rounded-xl flex items-center justify-center mb-6 shadow-lg`}>
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3">{localizedTitle}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{localizedDescription}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 backdrop-blur-sm rounded-3xl p-12 border border-slate-700/50">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">{downloadSettings.stats?.activeUsers || '50K+'}</div>
                <div className="text-gray-400">{t('download.activeUsers')}</div>
              </div>
              <div>
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">{downloadSettings.stats?.appRating || '4.9'}</div>
                <div className="text-gray-400">{t('download.appRating')}</div>
              </div>
              <div>
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">{downloadSettings.stats?.support || '24/7'}</div>
                <div className="text-gray-400">{t('download.support')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-4xl font-bold text-white mb-4">{downloadSettings.ctaTitle}</h2>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
              {downloadSettings.ctaDesc}
            </p>
            <button
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition-all duration-300"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              {downloadSettings.ctaButton}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AppDownload
