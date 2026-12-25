import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { apiUrl } from '../utils/api'
import SocialIcon, { SOCIAL_PLATFORMS } from './SocialIcon'

const Footer = () => {
  const { t } = useTranslation()
  const [socialLinks, setSocialLinks] = useState([])

  useEffect(() => {
    fetch(apiUrl('/api/site/settings'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.socialLinks)) {
          setSocialLinks(data.socialLinks.filter((l) => l.enabled && l.url))
        }
      })
      .catch(() => {})
  }, [])

  const platformLabel = (platform) =>
    SOCIAL_PLATFORMS.find((p) => p.value === platform)?.label || platform

  return (
    <footer className="bg-heaven-dark border-t border-heaven-gold/20 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-3 mb-4">
              <img src="/hni-logo.png" alt="HNI Logo" className="h-12 w-12 object-contain" />
              <div>
                <h3 className="text-xl font-bold text-white">Heavenlife Network</h3>
                <p className="text-xs text-heaven-gold">International Ministry</p>
              </div>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              {t('footer.description')}
            </p>
          </div>

          <div>
            <h4 className="text-heaven-gold font-semibold mb-4">{t('footer.quickLinks')}</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/about" className="hover:text-heaven-gold transition-colors">{t('navbar.about')}</Link></li>
              <li><Link to="/give" className="hover:text-heaven-gold transition-colors">{t('navbar.give')}</Link></li>
              <li><Link to="/member" className="hover:text-heaven-gold transition-colors">{t('navbar.member')}</Link></li>
              <li><Link to="/branches" className="hover:text-heaven-gold transition-colors">{t('navbar.branches')}</Link></li>
              <li><Link to="/devotional" className="hover:text-heaven-gold transition-colors">{t('navbar.devotional')}</Link></li>
              <li><Link to="/visit" className="hover:text-heaven-gold transition-colors">{t('navbar.visit')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-heaven-gold font-semibold mb-4">{t('footer.contactUs')}</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-heaven-purple flex-shrink-0 mt-0.5" />
                <span>Chanika Daresalaam Tanzania</span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-heaven-purple flex-shrink-0" />
                <span>+255748 232 087</span>
              </li>
              <li className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-heaven-purple flex-shrink-0" />
                <span>heavenlifenet1@gmail.com</span>
              </li>
            </ul>

            {socialLinks.length > 0 && (
              <div className="flex space-x-4 mt-6">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-heaven-gold transition-colors"
                    aria-label={platformLabel(link.platform)}
                  >
                    <SocialIcon platform={link.platform} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-heaven-gold/20 mt-8 pt-8 text-center">
          <p className="text-gray-500 text-sm">
            {t('footer.copyright', { year: new Date().getFullYear() })}
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
