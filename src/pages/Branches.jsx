import { useState, useEffect } from 'react'
import { MapPin, Phone, Mail, Clock, Navigation, Search, X, Heart, Users, Star } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useTranslation } from 'react-i18next'
import { trackPageView, trackSession, trackSearchTerm } from '../utils/analytics'

const Branches = () => {
  const { branches } = useData()
  const { t } = useTranslation()

  useEffect(() => {
    trackPageView('/branches')
    trackSession()
  }, [])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Report internal branch searches (debounced) as search-term analytics
  useEffect(() => {
    const term = searchTerm.trim()
    if (term.length < 2) return undefined
    const timer = setTimeout(() => trackSearchTerm(term, '/branches', 'site-search'), 1200)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const regions = ['all', 'North America', 'Europe', 'Africa', 'Asia', 'Oceania']

  const filteredBranches = branches.filter(branch => {
    const term = searchTerm.toLowerCase()
    const matchesSearch = (branch.name || '').toLowerCase().includes(term) ||
                         (branch.city || '').toLowerCase().includes(term) ||
                         (branch.country || '').toLowerCase().includes(term)
    const matchesRegion = selectedRegion === 'all' || branch.region === selectedRegion
    return matchesSearch && matchesRegion
  })

  if (branches.length === 0) {
    return (
      <div className="min-h-screen py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <MapPin className="h-16 w-16 text-heaven-gold mx-auto mb-6" />
            <h1 className="text-3xl font-bold text-white mb-4">{t('branches.noBranches')}</h1>
            <p className="text-gray-400 mb-8">
              {t('branches.noBranchesDesc')}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <MapPin className="h-16 w-16 text-heaven-gold" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">{t('branches.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('branches.subtitle')}
          </p>
        </div>

        {/* Search and Filter */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20 mb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder={t('branches.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
              />
            </div>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
            >
              {regions.map(region => (
                <option key={region} value={region} className="bg-heaven-dark">
                  {region === 'all' ? t('branches.allRegions') : region}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Branches Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBranches.map((branch) => (
            <div key={branch.id} className="card-gradient p-6 rounded-2xl border border-heaven-gold/20 hover:border-heaven-gold/50 transition-all duration-300">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">{branch.name}</h3>
                  <span className="text-heaven-gold text-sm">{branch.country}</span>
                </div>
                <span className="px-3 py-1 bg-heaven-purple/20 text-white text-xs rounded-full">
                  {branch.region}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300 text-sm">{branch.address}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-heaven-gold flex-shrink-0" />
                  <span className="text-gray-300 text-sm">{branch.phone}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-heaven-gold flex-shrink-0" />
                  <span className="text-gray-300 text-sm">{branch.email}</span>
                </div>
                <div className="flex items-start space-x-3">
                  <Clock className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300 text-sm whitespace-pre-line">{branch.serviceTimes}</span>
                </div>
                {branch.directions && (
                  <div className="flex items-start space-x-3">
                    <Navigation className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="text-heaven-gold text-xs font-semibold uppercase tracking-wider">{t('branches.directions')}</span>
                      <p className="text-gray-300 text-sm whitespace-pre-line">{branch.directions}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-heaven-gold/20">
                <p className="text-gray-400 text-sm mb-3">
                  <span className="text-heaven-gold">{t('branches.pastor')}:</span> {branch.pastor}
                </p>
                <button 
                  onClick={() => {
                    const url = branch.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${branch.name} ${branch.address} ${branch.country}`)}`
                    window.open(url, '_blank')
                  }}
                  className="w-full py-2 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300 flex items-center justify-center space-x-2"
                >
                  <Navigation className="h-4 w-4" />
                  <span>{t('branches.getDirections')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredBranches.length === 0 && (
          <div className="text-center py-12">
            <MapPin className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">{t('branches.noResults')}</p>
          </div>
        )}

        {/* Start a Branch Section */}
        <div className="mt-16 card-gradient p-8 rounded-2xl border border-heaven-gold/20 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">{t('branches.noBranchNear')}</h2>
          <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
            {t('branches.noBranchDesc')}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-8 py-4 bg-gradient-purple text-white font-semibold rounded-lg hover:opacity-90 transition-all duration-300"
          >
            {t('branches.startBranch')}
          </button>
        </div>

        {/* Modal for Starting a Branch */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="card-gradient rounded-2xl border border-heaven-gold/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">{t('branches.modalTitle')}</h2>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-white/5 p-6 rounded-xl border border-heaven-gold/20">
                  <div className="flex items-center space-x-3 mb-3">
                    <Heart className="h-6 w-6 text-heaven-gold" />
                    <h3 className="text-xl font-bold text-white">{t('branches.vision')}</h3>
                  </div>
                  <p className="text-gray-300">
                    {t('branches.visionDesc')}
                  </p>
                </div>

                <div className="bg-white/5 p-6 rounded-xl border border-heaven-gold/20">
                  <div className="flex items-center space-x-3 mb-3">
                    <Users className="h-6 w-6 text-heaven-gold" />
                    <h3 className="text-xl font-bold text-white">{t('branches.requirements')}</h3>
                  </div>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start space-x-2">
                      <Star className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                      <span>{t('branches.req1')}</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Star className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                      <span>{t('branches.req2')}</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Star className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                      <span>{t('branches.req3')}</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Star className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                      <span>{t('branches.req4')}</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white/5 p-6 rounded-xl border border-heaven-gold/20">
                  <div className="flex items-center space-x-3 mb-3">
                    <Star className="h-6 w-6 text-heaven-gold" />
                    <h3 className="text-xl font-bold text-white">{t('branches.nextSteps')}</h3>
                  </div>
                  <ol className="space-y-2 text-gray-300 list-decimal list-inside">
                    <li>{t('branches.step1')}</li>
                    <li>{t('branches.step2')}</li>
                    <li>{t('branches.step3')}</li>
                    <li>{t('branches.step4')}</li>
                    <li>{t('branches.step5')}</li>
                  </ol>
                </div>

                <div className="pt-6 border-t border-heaven-gold/20">
                  <p className="text-center text-gray-300 mb-4">
                    {t('branches.ready')}
                  </p>
                  <div className="flex justify-center">
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      className="px-8 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300"
                    >
                      {t('branches.gotIt')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Branches