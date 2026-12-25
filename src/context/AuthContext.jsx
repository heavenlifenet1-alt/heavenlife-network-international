import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const getStoredAuth = () => {
  try {
    const storedAuth = localStorage.getItem('adminAuth')
    if (storedAuth) {
      const parsed = JSON.parse(storedAuth)
      return { isAuthenticated: !!parsed.isAuthenticated, user: parsed.user || null }
    }
  } catch (error) {
    console.error('Error reading stored auth:', error)
  }
  return { isAuthenticated: false, user: null }
}

export const AuthProvider = ({ children }) => {
  const [auth] = useState(getStoredAuth)
  const [isAuthenticated, setIsAuthenticated] = useState(auth.isAuthenticated)
  const [user, setUser] = useState(auth.user)

  const login = (email, password) => {
    // Demo authentication - in production, this would call an API
    if (email === 'admin@heavenlife.org' && password === 'admin123') {
      const userData = {
        email: email,
        name: 'Administrator',
        role: 'admin'
      }
      setIsAuthenticated(true)
      setUser(userData)
      localStorage.setItem('adminAuth', JSON.stringify({
        isAuthenticated: true,
        user: userData
      }))
      return true
    }
    return false
  }

  const logout = () => {
    setIsAuthenticated(false)
    setUser(null)
    localStorage.removeItem('adminAuth')
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
