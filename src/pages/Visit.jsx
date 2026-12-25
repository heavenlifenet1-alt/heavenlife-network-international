import { useState, useEffect } from 'react'
import { Plane, MapPin, Calendar, Phone, Mail, User, Globe, Building, Clock } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useTranslation } from 'react-i18next'
import { trackPageView, trackSession } from '../utils/analytics'
import { apiUrl } from '../utils/api'

const DEFAULT_VISIT_SETTINGS = {
  serviceTimes: [
    { id: 'svc-1', day: 'Sunday', time: '09:00 AM & 04:00 PM' },
    { id: 'svc-2', day: 'Thursday', time: '03:00 PM' }
  ],
  contact: {
    phone: '+255748 232 087',
    email: 'visit@heavenlife.org',
    address: 'Chanika Daresalaam Tanzania',
    intlEmail: 'international@heavenlife.org',
    intlPhone: '+255748 232 087'
  }
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

const Visit = () => {
  const { addVisitRequest } = useData()
  const { t } = useTranslation()
  const [visitSettings, setVisitSettings] = useState(DEFAULT_VISIT_SETTINGS)

  // Admin-entered day names are stored in English; translate known weekdays,
  // leave custom text (e.g. "Every Sunday", "Youth Night") as entered.
  const translateDay = (day) => {
    const key = WEEKDAYS.find((d) => d === String(day || '').trim().toLowerCase())
    return key ? t(`visit.days.${key}`) : day
  }

  useEffect(() => {
    trackPageView('/visit')
    trackSession()
    fetch(apiUrl('/api/visit/settings'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setVisitSettings({
            serviceTimes: Array.isArray(data.serviceTimes) ? data.serviceTimes : [],
            contact: { ...DEFAULT_VISIT_SETTINGS.contact, ...(data.contact || {}) }
          })
        }
      })
      .catch(() => {})
  }, [])
  const [visitType, setVisitType] = useState('local')
  const [localFormData, setLocalFormData] = useState({
    name: '',
    email: '',
    phone: '',
    visitDate: '',
    serviceTime: '',
    numberOfGuests: '',
    message: ''
  })
  const [internationalFormData, setInternationalFormData] = useState({
    name: '',
    email: '',
    phone: '',
    country: '',
    visitDate: '',
    purpose: '',
    duration: '',
    numberOfGuests: '',
    message: ''
  })

  const handleLocalSubmit = (e) => {
    e.preventDefault()
    addVisitRequest({
      ...localFormData,
      type: 'local'
    })
    alert(t('visit.localSuccess'))
    setLocalFormData({
      name: '',
      email: '',
      phone: '',
      visitDate: '',
      serviceTime: '',
      numberOfGuests: '',
      message: ''
    })
  }

  const handleInternationalSubmit = (e) => {
    e.preventDefault()
    addVisitRequest({
      ...internationalFormData,
      type: 'international'
    })
    alert(t('visit.internationalSuccess'))
    setInternationalFormData({
      name: '',
      email: '',
      phone: '',
      country: '',
      visitDate: '',
      purpose: '',
      duration: '',
      numberOfGuests: '',
      message: ''
    })
  }

  const handleLocalChange = (e) => {
    setLocalFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleInternationalChange = (e) => {
    setInternationalFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <MapPin className="h-16 w-16 text-heaven-gold" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">{t('visit.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('visit.subtitle')}
          </p>
        </div>

        {/* Visit Type Toggle */}
        <div className="flex justify-center mb-12">
          <div className="card-gradient p-2 rounded-xl border border-heaven-gold/20">
            <button
              onClick={() => setVisitType('local')}
              className={`px-8 py-3 rounded-lg font-semibold transition-all ${
                visitType === 'local'
                  ? 'bg-gradient-gold text-heaven-dark'
                  : 'text-gray-300 hover:text-heaven-gold'
              }`}
            >
              <MapPin className="h-5 w-5 inline mr-2" />
              {t('visit.localVisit')}
            </button>
            <button
              onClick={() => setVisitType('international')}
              className={`px-8 py-3 rounded-lg font-semibold transition-all ${
                visitType === 'international'
                  ? 'bg-gradient-gold text-heaven-dark'
                  : 'text-gray-300 hover:text-heaven-gold'
              }`}
            >
              <Plane className="h-5 w-5 inline mr-2" />
              {t('visit.internationalVisit')}
            </button>
          </div>
        </div>

        {/* Local Visit Form */}
        {visitType === 'local' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Info Section */}
            <div className="lg:col-span-1 space-y-6">
              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.serviceTimes')}</h3>
                <div className="space-y-3 text-gray-300">
                  {visitSettings.serviceTimes.length === 0 ? (
                    <p className="text-sm">{t('visit.sunday9am')} & 04:00 PM</p>
                  ) : (
                    visitSettings.serviceTimes.map((service) => (
                      <div key={service.id} className="flex items-start space-x-3">
                        <Clock className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">{translateDay(service.day)}</p>
                          <p className="text-sm">{service.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.whatToExpect')}</h3>
                <ul className="space-y-3 text-gray-300 text-sm">
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.expect1')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.expect2')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.expect3')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.expect4')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.expect5')}</span>
                  </li>
                </ul>
              </div>

              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.contact')}</h3>
                <div className="space-y-3 text-gray-300 text-sm">
                  <div className="flex items-center space-x-3">
                    <Phone className="h-5 w-5 text-heaven-gold" />
                    <span>{visitSettings.contact.phone}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Mail className="h-5 w-5 text-heaven-gold" />
                    <span>{visitSettings.contact.email}</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Building className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                    <span>{visitSettings.contact.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-2">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
                <h2 className="text-2xl font-bold text-white mb-6">{t('visit.scheduleLocal')}</h2>
                
                <form onSubmit={handleLocalSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.fullName')} *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="text"
                          name="name"
                          value={localFormData.name}
                          onChange={handleLocalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.email')} *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="email"
                          name="email"
                          value={localFormData.email}
                          onChange={handleLocalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.phone')} *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="tel"
                          name="phone"
                          value={localFormData.phone}
                          onChange={handleLocalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.numberOfGuests')} *</label>
                      <input
                        type="number"
                        name="numberOfGuests"
                        value={localFormData.numberOfGuests}
                        onChange={handleLocalChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        min="1"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.preferredDate')} *</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="date"
                          name="visitDate"
                          value={localFormData.visitDate}
                          onChange={handleLocalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.serviceTime')} *</label>
                      <select
                        name="serviceTime"
                        value={localFormData.serviceTime}
                        onChange={handleLocalChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                        required
                      >
                        <option value="" className="bg-heaven-dark">{t('visit.selectService')}</option>
                        {visitSettings.serviceTimes
                          .filter((s) => s.day || s.time)
                          .map((service) => (
                            <option key={service.id} value={`${service.day}: ${service.time}`} className="bg-heaven-dark">
                              {translateDay(service.day)} — {service.time}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.message')}</label>
                    <textarea
                      name="message"
                      value={localFormData.message}
                      onChange={handleLocalChange}
                      rows={4}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      placeholder={t('visit.messagePlaceholder')}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-gradient-gold text-heaven-dark font-bold rounded-lg hover:opacity-90 transition-all duration-300"
                  >
                    {t('visit.scheduleVisit')}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* International Visit Form */}
        {visitType === 'international' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Info Section */}
            <div className="lg:col-span-1 space-y-6">
              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.internationalVisitors')}</h3>
                <p className="text-gray-300 text-sm mb-4">
                  {t('visit.internationalDesc')}
                </p>
                <ul className="space-y-3 text-gray-300 text-sm">
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.intOpportunity1')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.intOpportunity2')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.intOpportunity3')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.intOpportunity4')}</span>
                  </li>
                </ul>
              </div>

              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.requirements')}</h3>
                <ul className="space-y-3 text-gray-300 text-sm">
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.req1')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.req2')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.req3')}</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                    <span>{t('visit.req4')}</span>
                  </li>
                </ul>
              </div>

              <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
                <h3 className="text-xl font-bold text-white mb-4">{t('visit.contact')}</h3>
                <div className="space-y-3 text-gray-300 text-sm">
                  <div className="flex items-center space-x-3">
                    <Globe className="h-5 w-5 text-heaven-gold" />
                    <span>{visitSettings.contact.intlEmail}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Phone className="h-5 w-5 text-heaven-gold" />
                    <span>{visitSettings.contact.intlPhone}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-2">
              <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
                <h2 className="text-2xl font-bold text-white mb-6">{t('visit.internationalRequest')}</h2>
                
                <form onSubmit={handleInternationalSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.fullName')} *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="text"
                          name="name"
                          value={internationalFormData.name}
                          onChange={handleInternationalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.email')} *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="email"
                          name="email"
                          value={internationalFormData.email}
                          onChange={handleInternationalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.phone')} *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="tel"
                          name="phone"
                          value={internationalFormData.phone}
                          onChange={handleInternationalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.country')} *</label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="text"
                          name="country"
                          value={internationalFormData.country}
                          onChange={handleInternationalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.preferredDate')} *</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="date"
                          name="visitDate"
                          value={internationalFormData.visitDate}
                          onChange={handleInternationalChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.duration')} *</label>
                      <select
                        name="duration"
                        value={internationalFormData.duration}
                        onChange={handleInternationalChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                        required
                      >
                        <option value="" className="bg-heaven-dark">{t('visit.selectDuration')}</option>
                        <option value="1-3 days" className="bg-heaven-dark">1-3 days</option>
                        <option value="1 week" className="bg-heaven-dark">1 week</option>
                        <option value="2 weeks" className="bg-heaven-dark">2 weeks</option>
                        <option value="1 month" className="bg-heaven-dark">1 month</option>
                        <option value="other" className="bg-heaven-dark">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.purpose')} *</label>
                      <select
                        name="purpose"
                        value={internationalFormData.purpose}
                        onChange={handleInternationalChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                        required
                      >
                        <option value="" className="bg-heaven-dark">{t('visit.selectPurpose')}</option>
                        <option value="ministry-tour" className="bg-heaven-dark">{t('visit.purposeTour')}</option>
                        <option value="leadership-training" className="bg-heaven-dark">{t('visit.purposeTraining')}</option>
                        <option value="conference" className="bg-heaven-dark">{t('visit.purposeConference')}</option>
                        <option value="cultural-exchange" className="bg-heaven-dark">{t('visit.purposeExchange')}</option>
                        <option value="partnership" className="bg-heaven-dark">{t('visit.purposePartnership')}</option>
                        <option value="other" className="bg-heaven-dark">{t('visit.purposeOther')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.numberOfGuests')} *</label>
                      <input
                        type="number"
                        name="numberOfGuests"
                        value={internationalFormData.numberOfGuests}
                        onChange={handleInternationalChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        min="1"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">{t('visit.additionalInfo')}</label>
                    <textarea
                      name="message"
                      value={internationalFormData.message}
                      onChange={handleInternationalChange}
                      rows={4}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      placeholder={t('visit.additionalPlaceholder')}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-gradient-gold text-heaven-dark font-bold rounded-lg hover:opacity-90 transition-all duration-300"
                  >
                    {t('visit.submitRequest')}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Visit