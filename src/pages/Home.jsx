import { Link } from 'react-router-dom'
import { ArrowRight, Heart, Users, BookOpen, Sparkles, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { trackPageView, trackSession } from '../utils/analytics'
import { apiUrl } from '../utils/api'

const Home = () => {
  const { t } = useTranslation()
  const [heroImages, setHeroImages] = useState([])
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    trackPageView('/home')
    trackSession()

    fetch(apiUrl('/api/home/settings'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.heroImages)) {
          setHeroImages(data.heroImages.filter(Boolean))
        }
      })
      .catch((error) => console.error('Error loading home settings:', error))
  }, [])

  useEffect(() => {
    if (heroImages.length <= 1) return
    const interval = setInterval(() => {
      setActiveImage((prev) => (prev + 1) % heroImages.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [heroImages.length])

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-heaven-dark via-heaven-blue to-heaven-purple opacity-90"></div>
        {heroImages.length > 0 && (
          <div className="absolute inset-0 overflow-hidden">
            {heroImages.map((src, index) => (
              <img
                key={index}
                src={src.startsWith('data:') ? src : apiUrl(src)}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                  index === activeImage ? 'opacity-40' : 'opacity-0'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-b from-heaven-dark/60 via-transparent to-heaven-dark/80"></div>
          </div>
        )}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d4af37' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 md:py-48">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <img src="/hni-logo.png" alt="HNI Logo" className="h-36 w-36 object-contain animate-pulse" />
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
              {t('home.welcome')}
              <span className="block text-gold-shine mt-2">Heavenlife Network</span>
            </h1>
            <p className="text-lg md:text-xl text-heaven-gold italic uppercase tracking-widest -mt-3 mb-5">
              {t('home.tagline')}
            </p>
            <div className="flex justify-center items-center space-x-3 mb-8">
              <Star className="h-4 w-4 text-heaven-gold fill-current" />
              <Star className="h-6 w-6 text-heaven-gold fill-current" />
              <Star className="h-4 w-4 text-heaven-gold fill-current" />
            </div>
            <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-3xl mx-auto">
              {t('home.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/about"
                className="px-8 py-4 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300 flex items-center justify-center space-x-2"
              >
                <span>{t('home.learnMore')}</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/member"
                className="px-8 py-4 border-2 border-heaven-gold text-heaven-gold font-semibold rounded-lg hover:bg-heaven-gold hover:text-heaven-dark transition-all duration-300"
              >
                {t('home.joinCommunity')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-heaven-dark/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">{t('home.whatWeOffer')}</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              {t('home.whatWeOfferDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Link to="/about" className="group">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 hover:border-heaven-gold/50 transition-all duration-300 hover:transform hover:scale-105">
                <div className="w-14 h-14 bg-gradient-gold rounded-xl flex items-center justify-center mb-6 group-hover:animate-pulse">
                  <Heart className="h-7 w-7 text-heaven-dark" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{t('home.aboutUs')}</h3>
                <p className="text-gray-400 text-sm">{t('home.aboutUsDesc')}</p>
              </div>
            </Link>

            <Link to="/give" className="group">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 hover:border-heaven-gold/50 transition-all duration-300 hover:transform hover:scale-105">
                <div className="w-14 h-14 bg-gradient-gold rounded-xl flex items-center justify-center mb-6 group-hover:animate-pulse">
                  <Sparkles className="h-7 w-7 text-heaven-dark" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{t('home.give')}</h3>
                <p className="text-gray-400 text-sm">{t('home.giveDesc')}</p>
              </div>
            </Link>

            <Link to="/member" className="group">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 hover:border-heaven-gold/50 transition-all duration-300 hover:transform hover:scale-105">
                <div className="w-14 h-14 bg-gradient-gold rounded-xl flex items-center justify-center mb-6 group-hover:animate-pulse">
                  <Users className="h-7 w-7 text-heaven-dark" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{t('home.becomeMember')}</h3>
                <p className="text-gray-400 text-sm">{t('home.becomeMemberDesc')}</p>
              </div>
            </Link>

            <Link to="/devotional" className="group">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 hover:border-heaven-gold/50 transition-all duration-300 hover:transform hover:scale-105">
                <div className="w-14 h-14 bg-gradient-gold rounded-xl flex items-center justify-center mb-6 group-hover:animate-pulse">
                  <BookOpen className="h-7 w-7 text-heaven-dark" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{t('home.lifeLeafDevotional')}</h3>
                <p className="text-gray-400 text-sm">{t('home.lifeLeafDevotionalDesc')}</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card-gradient rounded-3xl p-12 border border-heaven-gold/30 text-center">
            <h2 className="text-4xl font-bold text-white mb-4">{t('home.readyToBegin')}</h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
              {t('home.readyToBeginDesc')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/branches"
                className="px-8 py-4 bg-gradient-purple text-white font-semibold rounded-lg hover:opacity-90 transition-all duration-300"
              >
                {t('home.findBranch')}
              </Link>
              <Link
                to="/devotional"
                className="px-8 py-4 border-2 border-heaven-purple text-heaven-purple font-semibold rounded-lg hover:bg-heaven-purple hover:text-white transition-all duration-300"
              >
                {t('home.startDevotionals')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
