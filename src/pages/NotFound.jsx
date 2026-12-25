import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const NotFound = () => {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <Compass className="h-16 w-16 text-heaven-gold mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-white mb-4">{t('notFound.title')}</h1>
          <p className="text-gray-400 mb-8">{t('notFound.description')}</p>
          <Link
            to="/"
            className="inline-block px-8 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300"
          >
            {t('notFound.backHome')}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound
