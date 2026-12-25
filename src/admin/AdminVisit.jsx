import { useState, useEffect } from 'react'
import { Save, Plus, Trash2, Clock, Phone, Mail, MapPin, Globe } from 'lucide-react'
import { apiUrl } from '../utils/api'

const emptyService = () => ({ id: `svc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, day: '', time: '' })

const AdminVisit = () => {
  const [settings, setSettings] = useState({
    serviceTimes: [],
    contact: { phone: '', email: '', address: '', intlEmail: '', intlPhone: '' }
  })
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(apiUrl('/api/visit/settings'))
        if (response.ok) {
          const data = await response.json()
          setSettings({
            serviceTimes: Array.isArray(data.serviceTimes) ? data.serviceTimes : [],
            contact: { phone: '', email: '', address: '', intlEmail: '', intlPhone: '', ...(data.contact || {}) }
          })
        }
      } catch (error) {
        console.error('Error loading visit settings:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(apiUrl('/api/visit/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      })
      if (!response.ok) throw new Error('Failed to save settings')
      const data = await response.json()
      setSettings(data)
      setSaveMessage('Visit page settings saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving visit settings:', error)
      setSaveMessage('Error saving settings. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const updateService = (index, field, value) => {
    setSettings((prev) => ({
      ...prev,
      serviceTimes: prev.serviceTimes.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    }))
  }

  const removeService = (index) => {
    setSettings((prev) => ({
      ...prev,
      serviceTimes: prev.serviceTimes.filter((_, i) => i !== index)
    }))
  }

  const updateContact = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      contact: { ...prev.contact, [field]: value }
    }))
  }

  const inputClass = 'w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold'
  const labelClass = 'block text-sm font-medium text-gray-300 mb-2'

  if (loading) {
    return <div className="text-center py-20 text-gray-300">Loading...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Visit Page</h1>
          <p className="text-gray-400 mt-1">Manage service times and contact details shown on the public Visit page</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all disabled:opacity-50"
        >
          <Save className="h-5 w-5" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {saveMessage && (
        <div className={`p-4 rounded-lg ${saveMessage.includes('Error') ? 'bg-red-500/20 text-red-300' : 'bg-green-500/20 text-green-300'}`}>
          {saveMessage}
        </div>
      )}

      {/* Service Times */}
      <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center space-x-3 mb-6">
          <Clock className="h-6 w-6 text-heaven-gold" />
          <h2 className="text-2xl font-bold text-white">Service Times</h2>
        </div>
        <p className="text-gray-400 text-sm mb-6">
          These also populate the "Service Time" dropdown in the local visit request form.
        </p>

        <div className="space-y-4">
          {settings.serviceTimes.map((service, index) => (
            <div key={service.id || index} className="flex items-center space-x-3">
              <input
                type="text"
                value={service.day}
                onChange={(e) => updateService(index, 'day', e.target.value)}
                placeholder="Day (e.g. Sunday)"
                className={`${inputClass} flex-1`}
              />
              <input
                type="text"
                value={service.time}
                onChange={(e) => updateService(index, 'time', e.target.value)}
                placeholder="Time (e.g. 09:00 AM & 04:00 PM)"
                className={`${inputClass} flex-1`}
              />
              <button
                onClick={() => removeService(index)}
                className="p-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Remove service time"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => setSettings((prev) => ({ ...prev, serviceTimes: [...prev.serviceTimes, emptyService()] }))}
          className="mt-4 flex items-center space-x-2 px-4 py-2 border border-heaven-gold/30 text-heaven-gold rounded-lg hover:bg-heaven-gold/10 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Service Time</span>
        </button>
      </div>

      {/* Contact Details */}
      <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center space-x-3 mb-6">
          <Phone className="h-6 w-6 text-heaven-gold" />
          <h2 className="text-2xl font-bold text-white">Contact Us</h2>
        </div>
        <p className="text-gray-400 text-sm mb-6">
          Shown in the "Contact Us" cards on the Visit page — local visitors see the first three fields, international visitors see the last two.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={labelClass}>
              <Phone className="h-4 w-4 inline mr-2" />Phone Number
            </label>
            <input
              type="text"
              value={settings.contact.phone}
              onChange={(e) => updateContact('phone', e.target.value)}
              placeholder="+255748 232 087"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              <Mail className="h-4 w-4 inline mr-2" />Email Address
            </label>
            <input
              type="email"
              value={settings.contact.email}
              onChange={(e) => updateContact('email', e.target.value)}
              placeholder="visit@heavenlife.org"
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>
              <MapPin className="h-4 w-4 inline mr-2" />Address / Location
            </label>
            <input
              type="text"
              value={settings.contact.address}
              onChange={(e) => updateContact('address', e.target.value)}
              placeholder="Chanika Daresalaam Tanzania"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              <Globe className="h-4 w-4 inline mr-2" />International Email
            </label>
            <input
              type="email"
              value={settings.contact.intlEmail}
              onChange={(e) => updateContact('intlEmail', e.target.value)}
              placeholder="international@heavenlife.org"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              <Phone className="h-4 w-4 inline mr-2" />International Phone
            </label>
            <input
              type="text"
              value={settings.contact.intlPhone}
              onChange={(e) => updateContact('intlPhone', e.target.value)}
              placeholder="+255748 232 087"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminVisit
