import { useState, useEffect } from 'react'
import { Mail, Calendar, Search, X, Eye, RefreshCw, Send, Languages } from 'lucide-react'
import { useData } from '../context/DataContext'
import { apiUrl } from '../utils/api'

const AdminSubscriptions = () => {
  const { subscriptions, setSubscriptionsFromBackend, deleteSubscription } = useData()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSubscription, setSelectedSubscription] = useState(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [testingEmail, setTestingEmail] = useState(null)
  const [savingLanguage, setSavingLanguage] = useState(null)

  const LANGUAGE_OPTIONS = [
    { code: 'en', label: 'English' },
    { code: 'sw', label: 'Swahili' },
    { code: 'es', label: 'Spanish' },
    { code: 'ar', label: 'Arabic' },
    { code: 'fr', label: 'French' }
  ]

  const handleLanguageChange = async (subscription, language) => {
    setSavingLanguage(subscription.id)
    try {
      const response = await fetch(apiUrl(`/api/subscriptions/${subscription.id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language })
      })
      if (response.ok) {
        const updated = await response.json()
        setSubscriptionsFromBackend(subscriptions.map(s => s.id === updated.id ? updated : s))
        if (selectedSubscription?.id === updated.id) setSelectedSubscription(updated)
      } else {
        alert('Failed to update language preference.')
      }
    } catch (error) {
      console.error('Language update error:', error)
      alert('Failed to update language preference.')
    } finally {
      setSavingLanguage(null)
    }
  }

  // Sync subscriptions from backend on load
  useEffect(() => {
    syncSubscriptionsFromBackend()
  }, [])

  const syncSubscriptionsFromBackend = async () => {
    setIsSyncing(true)
    try {
      const response = await fetch(apiUrl('/api/subscriptions'))
      if (response.ok) {
        const backendSubscriptions = await response.json()
        // Replace all frontend subscriptions with backend subscriptions
        setSubscriptionsFromBackend(backendSubscriptions)
      }
    } catch (error) {
      console.error('Error syncing subscriptions:', error)
    } finally {
      setIsSyncing(false)
    }
  }

  const filteredSubscriptions = subscriptions.filter(sub => {
    return sub.email?.toLowerCase().includes(searchTerm.toLowerCase())
  })

  const handleDelete = async (id) => {
    if (confirm('Are you sure you want to delete this subscription?')) {
      const subscription = subscriptions.find(sub => sub.id === id)
      if (subscription) {
        // Delete from backend first
        try {
          const response = await fetch(apiUrl(`/api/subscriptions/${id}`), {
            method: 'DELETE'
          })
          if (response.ok) {
            deleteSubscription(id)
          } else {
            alert('Failed to delete subscription from server.')
          }
        } catch (error) {
          console.error('Delete error:', error)
          alert('Failed to delete subscription.')
        }
      }
    }
  }

  const handleTestEmail = async (email) => {
    setTestingEmail(email)
    try {
      const response = await fetch(apiUrl('/api/subscriptions/test-email'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      })
      const result = await response.json()
      if (response.ok) {
        alert(result.message)
      } else {
        alert(`Test email failed: ${result?.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Test email error:', error)
      alert('Test email failed: server unreachable. Is the server running?')
    } finally {
      setTestingEmail(null)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Devotional Subscriptions</h1>
          <p className="text-gray-400">Manage email subscriptions for daily devotionals</p>
        </div>
        <button
          onClick={syncSubscriptionsFromBackend}
          disabled={isSyncing}
          className="flex items-center space-x-2 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {/* Search */}
      <div className="card-gradient p-4 rounded-xl border border-heaven-gold/20 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search subscriptions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
          />
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="card-gradient rounded-xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Subscribed Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Language</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                    No subscriptions found
                  </td>
                </tr>
              ) : (
                filteredSubscriptions.map((subscription) => (
                  <tr key={subscription.id} className="hover:bg-white/5">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Mail className="h-5 w-5 text-heaven-gold mr-3" />
                        <div className="text-sm font-medium text-white">{subscription.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        {subscription.subscribedDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Languages className="h-4 w-4 mr-2 text-gray-400" />
                        <select
                          value={subscription.language || 'en'}
                          disabled={savingLanguage === subscription.id}
                          onChange={(e) => handleLanguageChange(subscription, e.target.value)}
                          className="bg-white/10 border border-heaven-gold/30 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-heaven-gold disabled:opacity-50"
                        >
                          {LANGUAGE_OPTIONS.map((l) => (
                            <option key={l.code} value={l.code} className="bg-heaven-dark">{l.label}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        subscription.status === 'active'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-gray-500/20 text-gray-400'
                      }`}>
                        {subscription.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setSelectedSubscription(subscription)}
                          className="p-2 text-gray-400 hover:text-heaven-gold transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleTestEmail(subscription.email)}
                          disabled={testingEmail === subscription.email}
                          className="p-2 text-gray-400 hover:text-heaven-gold transition-colors disabled:opacity-40"
                          title="Send test email to verify delivery"
                        >
                          <Send className={`h-4 w-4 ${testingEmail === subscription.email ? 'animate-pulse' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleDelete(subscription.id)}
                          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                          title="Delete"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subscription Details Modal */}
      {selectedSubscription && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Subscription Details</h2>
              <button
                onClick={() => setSelectedSubscription(null)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-400">Email</label>
                <p className="text-white">{selectedSubscription.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Subscribed Date</label>
                <p className="text-white">{selectedSubscription.subscribedDate}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Email Language</label>
                <select
                  value={selectedSubscription.language || 'en'}
                  onChange={(e) => handleLanguageChange(selectedSubscription, e.target.value)}
                  className="mt-1 w-full bg-white/10 border border-heaven-gold/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-heaven-gold"
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code} className="bg-heaven-dark">{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Status</label>
                <p className="text-white">{selectedSubscription.status}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminSubscriptions
