import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher'

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false)
  const { t } = useTranslation()

  const navLinks = [
    { name: t('navbar.home'), path: '/' },
    { name: t('navbar.about'), path: '/about' },
    { name: t('navbar.give'), path: '/give' },
    { name: t('navbar.member'), path: '/member' },
    { name: t('navbar.branches'), path: '/branches' },
    { name: t('navbar.devotional'), path: '/devotional' },
    { name: t('navbar.visit'), path: '/visit' },
  ]

  return (
    <nav className="bg-heaven-dark/90 backdrop-blur-md sticky top-0 z-50 border-b border-heaven-gold/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center space-x-3">
            <img src="/hni-logo.png" alt="HNI Logo" className="h-12 w-12 object-contain" />
            <div>
              <h1 className="text-xl font-bold text-white">Heavenlife Network</h1>
              <p className="text-xs text-heaven-gold">International Ministry</p>
            </div>
          </Link>

          <div className="hidden md:flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-heaven-gold hover:bg-white/5 rounded-lg transition-all duration-300"
                >
                  {link.name}
                </Link>
              ))}
            </div>
            <LanguageSwitcher />
          </div>

          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-300 hover:text-heaven-gold p-2"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden bg-heaven-dark/95 backdrop-blur-md border-t border-heaven-gold/20">
          <div className="px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className="block px-4 py-3 text-sm font-medium text-gray-300 hover:text-heaven-gold hover:bg-white/5 rounded-lg transition-all duration-300"
              >
                {link.name}
              </Link>
            ))}
            <div className="pt-4 border-t border-heaven-gold/20">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
