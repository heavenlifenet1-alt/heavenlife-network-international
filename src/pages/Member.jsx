import { useState, useEffect } from 'react'
import { UserCheck, Mail, Phone, MapPin, Calendar, CheckCircle } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useTranslation } from 'react-i18next'
import { trackPageView, trackSession } from '../utils/analytics'

const Member = () => {
  const { addMemberApplication } = useData()
  const { t } = useTranslation()

  useEffect(() => {
    trackPageView('/member')
    trackSession()
  }, [])
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    birthDate: '',
    interests: []
  })

  const interests = [
    t('member.interest1'),
    t('member.interest2'),
    t('member.interest3'),
    t('member.interest4'),
    t('member.interest5'),
    t('member.interest6'),
    t('member.interest7'),
    t('member.interest8'),
    t('member.interest9'),
    t('member.interest10')
  ]

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    addMemberApplication(formData)
    alert(t('member.thankYou'))
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      birthDate: '',
      interests: []
    })
  }

  const handleChange = (e) => {
    setFormData(prev => ({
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
            <UserCheck className="h-16 w-16 text-heaven-gold" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">{t('member.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('member.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Benefits */}
          <div className="lg:col-span-1 space-y-6">
            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('member.benefits')}</h3>
              <ul className="space-y-3">
                {[
                  t('member.benefits1'),
                  t('member.benefits2'),
                  t('member.benefits3'),
                  t('member.benefits4'),
                  t('member.benefits5'),
                  t('member.benefits6'),
                  t('member.benefits7')
                ].map((benefit, index) => (
                  <li key={index} className="flex items-start space-x-3">
                    <CheckCircle className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                    <span className="text-gray-300 text-sm">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('member.expect')}</h3>
              <ul className="space-y-3 text-gray-300 text-sm">
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('member.expect1')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('member.expect2')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('member.expect3')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('member.expect4')}</span>
                </li>
              </ul>
            </div>

            <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('member.contact')}</h3>
              <div className="space-y-3 text-gray-300 text-sm">
                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-heaven-gold" />
                  <span>+255748232087</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-heaven-gold" />
                  <span>heavenlifenet1@gmail.com</span>
                </div>
                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                  <span>Chanika Daresalaam Tanzania</span>
                </div>
              </div>
            </div>
          </div>

          {/* Application Form */}
          <div className="lg:col-span-2">
            <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
              <h2 className="text-2xl font-bold text-white mb-6">{t('member.application')}</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-heaven-gold mb-4">{t('member.personalInfo')}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.firstName')} *</label>
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.lastName')} *</label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.email')} *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.phone')} *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div>
                  <h3 className="text-lg font-semibold text-heaven-gold mb-4">{t('member.address')}</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.streetAddress')}</label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.city')}</label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.state')}</label>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleChange}
                          className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.zipCode')}</label>
                        <input
                          type="text"
                          name="zipCode"
                          value={formData.zipCode}
                          onChange={handleChange}
                          className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Info */}
                <div>
                  <h3 className="text-lg font-semibold text-heaven-gold mb-4">{t('member.additionalInfo')}</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">{t('member.birthDate')}</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          type="date"
                          name="birthDate"
                          value={formData.birthDate}
                          onChange={handleChange}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Areas of Interest */}
                <div>
                  <h3 className="text-lg font-semibold text-heaven-gold mb-4">{t('member.areasOfInterest')}</h3>
                  <p className="text-gray-400 text-sm mb-4">{t('member.areasDesc')}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {interests.map((interest) => (
                      <label
                        key={interest}
                        className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-all ${
                          formData.interests.includes(interest)
                            ? 'bg-heaven-gold/20 border border-heaven-gold'
                            : 'bg-white/5 border border-heaven-gold/20 hover:bg-white/10'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.interests.includes(interest)}
                          onChange={() => handleInterestToggle(interest)}
                          className="text-heaven-gold"
                        />
                        <span className="text-gray-300 text-sm">{interest}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-gradient-gold text-heaven-dark font-bold rounded-lg hover:opacity-90 transition-all duration-300"
                >
                  {t('member.submit')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Member
