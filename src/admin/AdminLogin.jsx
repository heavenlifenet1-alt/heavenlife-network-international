import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Lock, Mail, Church } from 'lucide-react'

const AdminLogin = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Please fill in all fields')
      return
    }

    const success = login(email, password)
    if (success) {
      navigate('/admin/dashboard')
    } else {
      setError('Invalid credentials. Use admin@heavenlife.org / admin123')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-heaven flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <img src="/hni-logo.png" alt="HNI Logo" className="h-16 w-16 object-contain" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Admin Login</h1>
            <p className="text-gray-400 text-sm">Heavenlife Network Management System</p>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@heavenlife.org"
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-gold text-heaven-dark font-bold rounded-lg hover:opacity-90 transition-all duration-300"
            >
              Login to Admin Panel
            </button>
          </form>

          <div className="mt-6 p-4 bg-heaven-purple/20 rounded-lg border border-heaven-purple/30">
            <p className="text-gray-300 text-sm text-center">
              <span className="text-heaven-gold font-semibold">Demo Credentials:</span><br />
              Email: admin@heavenlife.org<br />
              Password: admin123
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <a href="/" className="text-gray-400 hover:text-heaven-gold text-sm transition-colors">
            ← Return to Public Website
          </a>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin
