import { useState, useEffect } from 'react'
import { BookOpen, Calendar, Heart, ArrowLeft, ArrowRight, Share2, Bookmark, Sparkles, Target } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useTranslation } from 'react-i18next'
import { apiUrl } from '../utils/api'
import { trackPageView, trackSession } from '../utils/analytics'

const Devotional = () => {
  const { devotionals, addSubscription, readingPlan } = useData()
  const { t, i18n } = useTranslation()

  useEffect(() => {
    trackPageView('/devotional')
    trackSession()
  }, [])
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [bookmarked, setBookmarked] = useState(() => {
    const savedBookmarks = localStorage.getItem('heavenlife_bookmarked_devotionals')
    return savedBookmarks ? JSON.parse(savedBookmarks) : []
  })
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [subscriptionEmail, setSubscriptionEmail] = useState('')

  const getCurrentLocale = () => {
    const selectedLanguage = i18n.resolvedLanguage || i18n.language || 'en'
    return selectedLanguage.split('-')[0]
  }

  const getLocalizedValue = (devotional, field, fallback) => {
    const locale = getCurrentLocale()
    const translations = devotional?.translations || {}
    return translations[locale]?.[field] || translations.en?.[field] || fallback
  }

  const getLocalizedReadings = (devotional) => {
    const locale = getCurrentLocale()
    const translations = devotional?.translations || {}
    const localized = translations[locale]?.furtherReadings || translations.en?.furtherReadings
    if (Array.isArray(localized) && localized.length > 0) return localized
    return Array.isArray(devotional?.furtherReadings) ? devotional.furtherReadings : []
  }

  // Find devotional for selected date, or show the first one if none matches
  const formatDateKey = (date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  const currentDevotional = devotionals.find(d => d.date === formatDateKey(selectedDate)) || devotionals[0]

  // Check if current devotional is bookmarked
  const isCurrentBookmarked = currentDevotional ? bookmarked.includes(currentDevotional.id) : false

  // Save bookmarks to localStorage
  useEffect(() => {
    localStorage.setItem('heavenlife_bookmarked_devotionals', JSON.stringify(bookmarked))
  }, [bookmarked])

  const handleBookmark = () => {
    if (!currentDevotional) return
    if (isCurrentBookmarked) {
      setBookmarked(bookmarked.filter(id => id !== currentDevotional.id))
    } else {
      setBookmarked([...bookmarked, currentDevotional.id])
    }
  }

  const handleShare = async () => {
    if (!currentDevotional) return
    const shareData = {
      title: currentDevotional.title,
      text: `${currentDevotional.scripture}: "${currentDevotional.scriptureText}"`,
      url: window.location.href
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch (err) {
        console.log('Share failed:', err)
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`)
      alert(t('devotional.linkCopied'))
    }
  }

  if (!currentDevotional) {
    return (
      <div className="min-h-screen py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <BookOpen className="h-16 w-16 text-heaven-gold mx-auto mb-6" />
            <h1 className="text-3xl font-bold text-white mb-4">{t('devotional.noDevotionals')}</h1>
            <p className="text-gray-400 mb-8">
              {t('devotional.noDevotionalsDesc')}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const handlePreviousDay = () => {
    const prevDay = new Date(selectedDate)
    prevDay.setDate(prevDay.getDate() - 1)
    setSelectedDate(prevDay)
  }

  const handleNextDay = () => {
    const nextDay = new Date(selectedDate)
    nextDay.setDate(nextDay.getDate() + 1)
    setSelectedDate(nextDay)
  }

  const handleDateSelect = (day) => {
    const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
    setSelectedDate(newDate)
  }

  const handlePreviousMonth = () => {
    const prevMonth = new Date(currentMonth)
    prevMonth.setMonth(prevMonth.getMonth() - 1)
    setCurrentMonth(prevMonth)
  }

  const handleNextMonth = () => {
    const nextMonth = new Date(currentMonth)
    nextMonth.setMonth(nextMonth.getMonth() + 1)
    setCurrentMonth(nextMonth)
  }

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const handleSubscription = async (e) => {
    e.preventDefault()
    try {
      const response = await fetch(apiUrl('/api/subscriptions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: subscriptionEmail, language: getCurrentLocale() })
      })

      const result = await response.json()

      if (response.ok) {
        if (!result.alreadySubscribed) {
          addSubscription(result)
        }
        alert(result.alreadySubscribed ? t('devotional.alreadySubscribed') : t('devotional.subscribed'))
        setSubscriptionEmail('')
      } else {
        alert(result?.error || t('devotional.subscribeFailed'))
      }
    } catch (error) {
      console.error('Subscription error:', error)
      alert(t('devotional.subscribeFailed'))
    }
  }

  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <BookOpen className="h-16 w-16 text-heaven-gold" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">{t('devotional.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('devotional.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Devotional */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
              {/* Date and Actions */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-heaven-gold" />
                  <span className="text-gray-300">{currentDevotional.date}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleBookmark}
                    className={`p-2 rounded-lg transition-all ${
                      isCurrentBookmarked ? 'bg-heaven-gold text-heaven-dark' : 'bg-white/10 text-gray-300 hover:bg-white/20'
                    }`}
                    title={isCurrentBookmarked ? t('devotional.removeBookmark') : t('devotional.addBookmark')}
                  >
                    <Bookmark className={`h-5 w-5 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 bg-white/10 text-gray-300 rounded-lg hover:bg-white/20 transition-all"
                    title={t('devotional.share')}
                  >
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Title */}
              <h2 className="text-3xl font-bold text-white mb-6">{getLocalizedValue(currentDevotional, 'title', currentDevotional.title)}</h2>

              {/* Image */}
              {currentDevotional.image && (
                <div className="relative mb-6 overflow-hidden rounded-xl border border-heaven-gold/20 border-b-0">
                  <img
                    src={currentDevotional.image}
                    alt={getLocalizedValue(currentDevotional, 'title', currentDevotional.title)}
                    className="w-full h-64 sm:h-80 object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0a1628] to-transparent pointer-events-none" />
                </div>
              )}

              {/* Scripture */}
              <div className="bg-heaven-purple/20 p-6 rounded-xl border border-heaven-purple/30 mb-6">
                <div className="flex items-center space-x-2 mb-3">
                  <Sparkles className="h-5 w-5 text-gray-400" />
                  <span className="text-gray-400 font-semibold">{getLocalizedValue(currentDevotional, 'scripture', currentDevotional.scripture)}</span>
                </div>
                <p className="text-gray-200 italic leading-relaxed">
                  "{getLocalizedValue(currentDevotional, 'scriptureText', currentDevotional.scriptureText)}"
                </p>
              </div>

              {/* Reflection */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-heaven-gold mb-3">{t('devotional.reflection')}</h3>
                <p className="text-gray-300 leading-relaxed">{getLocalizedValue(currentDevotional, 'reflection', currentDevotional.reflection)}</p>
              </div>

              {/* Prayer */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-heaven-gold mb-3">{t('devotional.prayer')}</h3>
                <p className="text-gray-300 leading-relaxed italic">{getLocalizedValue(currentDevotional, 'prayer', currentDevotional.prayer)}</p>
              </div>

              {/* Action */}
              <div className="bg-gradient-gold/20 p-6 rounded-xl border border-heaven-gold/30">
                <div className="flex items-center space-x-2 mb-2">
                  <Heart className="h-5 w-5 text-heaven-gold" />
                  <span className="text-heaven-gold font-semibold">{t('devotional.todaysAction')}</span>
                </div>
                <p className="text-gray-200">{getLocalizedValue(currentDevotional, 'action', currentDevotional.action)}</p>
              </div>

              {/* Further Readings */}
              {getLocalizedReadings(currentDevotional).length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-heaven-gold mb-3 flex items-center">
                    <BookOpen className="h-5 w-5 mr-2" />
                    {t('devotional.furtherReadings')}
                  </h3>
                  <ul className="space-y-2">
                    {getLocalizedReadings(currentDevotional).map((reading, index) => (
                      <li key={index} className="flex items-start space-x-2 text-gray-300">
                        <span className="text-heaven-gold mt-1">•</span>
                        {reading.url ? (
                          <a
                            href={reading.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-heaven-gold hover:underline"
                          >
                            {reading.title || reading.url}
                          </a>
                        ) : (
                          <span>{reading.title}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Author */}
              <div className="mt-6 pt-6 border-t border-heaven-gold/20">
                <p className="text-gray-400 text-sm">
                  {t('devotional.writtenBy')} <span className="text-heaven-gold">{getLocalizedValue(currentDevotional, 'author', currentDevotional.author)}</span>
                </p>
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-heaven-gold/20">
                <button 
                  onClick={handlePreviousDay}
                  className="flex items-center space-x-2 text-gray-400 hover:text-heaven-gold transition-colors"
                >
                  <ArrowLeft className="h-5 w-5" />
                  <span>{t('devotional.previousDay')}</span>
                </button>
                <button 
                  onClick={handleNextDay}
                  className="flex items-center space-x-2 text-gray-400 hover:text-heaven-gold transition-colors"
                >
                  <span>{t('devotional.nextDay')}</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Recent Devotionals */}
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('devotional.recent')}</h3>
              <div className="space-y-3">
                {devotionals.slice(1).map((devotional) => (
                  <div
                    key={devotional.id}
                    onClick={() => setSelectedDate(new Date(devotional.date))}
                    className="p-4 bg-white/5 rounded-lg border border-heaven-gold/10 hover:border-heaven-gold/30 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-400 text-sm">{devotional.date}</span>
                      <span className="text-heaven-gold text-xs">{devotional.scripture}</span>
                    </div>
                    <h4 className="text-white font-semibold">{getLocalizedValue(devotional, 'title', devotional.title)}</h4>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Calendar Widget */}
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">{t('devotional.selectDate')}</h3>
                <button
                  onClick={() => setSelectedDate(new Date())}
                  className="text-sm text-heaven-gold hover:text-white transition-colors"
                >
                  {t('devotional.today')}
                </button>
              </div>
              <div className="bg-white/5 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={handlePreviousMonth}
                    className="text-gray-400 hover:text-heaven-gold"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <span className="text-white font-semibold">
                    {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    onClick={handleNextMonth}
                    className="text-gray-400 hover:text-heaven-gold"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-2 text-center text-sm">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day) => (
                    <div key={day} className="text-gray-400 font-medium">{day}</div>
                  ))}
                  {Array.from({ length: getFirstDayOfMonth(currentMonth) }).map((_, index) => (
                    <div key={`empty-${currentMonth.getFullYear()}-${currentMonth.getMonth()}-${index}`} />
                  ))}
                  {Array.from({ length: getDaysInMonth(currentMonth) }).map((_, index) => {
                    const day = index + 1
                    const dateKey = formatDateKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))
                    const hasDevotional = devotionals.some(d => d.date === dateKey)
                    const isBookmarked = devotionals.find(d => d.date === dateKey && bookmarked.includes(d.id))
                    const isSelected = formatDateKey(selectedDate) === dateKey

                    return (
                      <button
                        key={`${currentMonth.getFullYear()}-${currentMonth.getMonth()}-${day}`}
                        onClick={() => handleDateSelect(day)}
                        className={`p-2 rounded-lg transition-all relative ${
                          isSelected
                            ? 'bg-gradient-gold text-heaven-dark font-bold'
                            : hasDevotional
                            ? 'text-heaven-gold hover:bg-white/10 cursor-pointer'
                            : 'text-gray-200 hover:bg-white/10'
                        }`}
                      >
                        {day}
                        {isBookmarked && (
                          <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-heaven-purple rounded-full" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Subscribe */}
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('devotional.dailyEmail')}</h3>
              <p className="text-gray-400 text-sm mb-4">
                {t('devotional.dailyEmailDesc')}
              </p>
              <form onSubmit={handleSubscription}>
                <input
                  type="email"
                  placeholder={t('devotional.enterEmail')}
                  value={subscriptionEmail}
                  onChange={(e) => setSubscriptionEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold mb-3"
                  required
                />
                <button type="submit" className="w-full py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300">
                  {t('devotional.subscribe')}
                </button>
              </form>
            </div>

            {/* Reading Plan */}
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('devotional.bibleMarathon')}</h3>
              <div className="space-y-4">
                <p className="text-gray-300 font-semibold">{readingPlan.title}</p>
                <p className="text-gray-400 text-sm">{readingPlan.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">
                    {readingPlan.startDate} - {readingPlan.endDate}
                  </span>
                  {readingPlan.devotionals.length > 0 && (
                    <span className="text-heaven-gold text-sm">
                      {readingPlan.devotionals.length} devotionals
                    </span>
                  )}
                </div>
                
                {/* Progress Tracker */}
                <div className="bg-white/5 p-3 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Target className="h-4 w-4 text-heaven-gold" />
                      <span className="text-gray-300 text-sm font-medium">{t('devotional.progress')}</span>
                    </div>
                    <span className="text-heaven-gold font-semibold text-sm">
                      {(() => {
                        const start = new Date(readingPlan.startDate);
                        const end = new Date(readingPlan.endDate);
                        const today = new Date();
                        
                        if (today < start) return t('devotional.notStarted');
                        if (today > end) return t('devotional.completed');
                        
                        const total = end - start;
                        const elapsed = today - start;
                        const percent = Math.round((elapsed / total) * 100);
                        return t('devotional.complete', { percent });
                      })()}
                    </span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-heaven-gold to-heaven-purple h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${(() => {
                          const start = new Date(readingPlan.startDate);
                          const end = new Date(readingPlan.endDate);
                          const today = new Date();
                          
                          if (today < start) return 0;
                          if (today > end) return 100;
                          
                          const total = end - start;
                          const elapsed = today - start;
                          return Math.round((elapsed / total) * 100);
                        })()}%` 
                      }}
                    />
                  </div>
                </div>
                
                {readingPlan.devotionals.length > 0 && (
                  <div className="space-y-2 mt-2">
                    <p className="text-gray-400 text-sm font-medium">{t('devotional.planDevotionals')}:</p>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {readingPlan.devotionals.map((devotionalId, index) => {
                        const devotional = devotionals.find(d => d.id === devotionalId);
                        if (!devotional) return null;
                        
                        const isCurrentDevotional = currentDevotional && currentDevotional.id === devotional.id;
                        
                        return (
                          <div
                            key={devotional.id}
                            onClick={() => setSelectedDate(new Date(devotional.date))}
                            className={`p-3 rounded-lg border transition-all cursor-pointer ${
                              isCurrentDevotional 
                                ? 'bg-heaven-gold/20 border-heaven-gold' 
                                : 'bg-white/5 border-heaven-gold/10 hover:border-heaven-gold/30'
                            }`}
                          >
                            <div className="flex items-center space-x-2 mb-1">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                isCurrentDevotional 
                                  ? 'bg-heaven-gold text-heaven-dark' 
                                  : 'bg-white/10 text-gray-300'
                              }`}>
                                {t('devotional.day', { number: index + 1 })}
                              </span>
                              {isCurrentDevotional && (
                                <span className="text-heaven-gold text-xs">{t('devotional.today')}</span>
                              )}
                            </div>
                            <p className={`text-sm font-medium ${
                              isCurrentDevotional ? 'text-heaven-gold' : 'text-white'
                            }`}>{getLocalizedValue(devotional, 'title', devotional.title)}</p>
                            <p className="text-gray-400 text-xs">{devotional.date}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bookmarked Devotionals */}
            {bookmarked.length > 0 && (
              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('devotional.bookmarked')}</h3>
                <div className="space-y-3">
                  {devotionals.filter(d => bookmarked.includes(d.id)).map((devotional) => (
                    <div
                      key={devotional.id}
                      onClick={() => setSelectedDate(new Date(devotional.date))}
                      className="p-4 bg-white/5 rounded-lg border border-heaven-gold/10 hover:border-heaven-gold/30 transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">{devotional.date}</span>
                        <Bookmark className="h-4 w-4 text-heaven-purple fill-current" />
                      </div>
                      <h4 className="text-white font-semibold text-sm">{getLocalizedValue(devotional, 'title', devotional.title)}</h4>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Links */}
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('devotional.quickLinks')}</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setSelectedDate(new Date())}
                  className="block text-gray-300 hover:text-heaven-gold transition-colors text-sm text-left w-full"
                >
                  → {t('devotional.todaysDevotional')}
                </button>
                <button
                  onClick={() => {
                    const firstDevotional = devotionals[0]
                    if (firstDevotional) setSelectedDate(new Date(firstDevotional.date))
                  }}
                  className="block text-gray-300 hover:text-heaven-gold transition-colors text-sm text-left w-full"
                >
                  → {t('devotional.latestDevotional')}
                </button>
                <a
                  href="/member"
                  className="block text-gray-300 hover:text-heaven-gold transition-colors text-sm"
                >
                  → {t('devotional.shareTestimony')}
                </a>
                <a
                  href="/visit"
                  className="block text-gray-300 hover:text-heaven-gold transition-colors text-sm"
                >
                  → {t('devotional.requestPrayer')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Devotional