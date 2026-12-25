import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { 
  LayoutDashboard, 
  BookOpen, 
  MapPin, 
  Users, 
  DollarSign, 
  LogOut,
  Menu,
  X,
  Home,
  UserCheck,
  Plane,
  Mail,
  Download,
  Info,
  BarChart3,
  QrCode,
  Clock,
  Share2
} from 'lucide-react'
import { useState } from 'react'

const AdminLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Devotionals', path: '/admin/devotionals', icon: BookOpen },
    { name: 'Branches', path: '/admin/branches', icon: MapPin },
    { name: 'Members', path: '/admin/members', icon: Users },
    { name: 'Donations', path: '/admin/donations', icon: DollarSign },
    { name: 'Giving', path: '/admin/giving', icon: QrCode },
    { name: 'Applications', path: '/admin/applications', icon: UserCheck },
    { name: 'Visits', path: '/admin/visits', icon: Plane },
    { name: 'Visit Page', path: '/admin/visit-page', icon: Clock },
    { name: 'Site Settings', path: '/admin/site', icon: Share2 },
    { name: 'Subscriptions', path: '/admin/subscriptions', icon: Mail },
    { name: 'Home Page', path: '/admin/home', icon: Home },
    { name: 'Download Page', path: '/admin/download', icon: Download },
    { name: 'About Page', path: '/admin/about', icon: Info },
  ]

  return (
    <div className="min-h-screen bg-gradient-heaven">
      {/* Mobile Header */}
      <div className="md:hidden bg-heaven-dark/90 backdrop-blur-md border-b border-heaven-gold/20 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src="/hni-logo.png" alt="HNI Logo" className="h-8 w-8 object-contain" />
            <span className="text-white font-semibold">Admin Panel</span>
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="text-gray-300 hover:text-heaven-gold p-2"
          >
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed inset-y-0 left-0 z-50 w-64 h-screen overflow-y-auto bg-heaven-dark/95 backdrop-blur-md border-r border-heaven-gold/20
          transform transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:static md:inset-0 md:h-screen
        `}>
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="p-6 border-b border-heaven-gold/20">
              <div className="flex items-center space-x-3">
                <img src="/hni-logo.png" alt="HNI Logo" className="h-10 w-10 object-contain" />
                <div>
                  <h1 className="text-lg font-bold text-white">Admin Panel</h1>
                  <p className="text-xs text-heaven-gold">Management System</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`
                      flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300
                      ${isActive 
                        ? 'bg-gradient-gold text-heaven-dark font-semibold' 
                        : 'text-gray-300 hover:bg-white/10 hover:text-heaven-gold'
                      }
                    `}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>

            {/* User Info & Logout */}
            <div className="p-4 border-t border-heaven-gold/20">
              <div className="mb-4 px-4">
                <p className="text-sm text-gray-400">Logged in as:</p>
                <p className="text-sm text-white font-semibold">{user?.name}</p>
                <p className="text-xs text-heaven-gold">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all duration-300"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 h-screen overflow-y-auto">
          <div className="p-6 md:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
