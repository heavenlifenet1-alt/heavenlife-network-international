import { useState, useEffect } from 'react'
import { Save, Plus, Trash2, Share2 } from 'lucide-react'
import { apiUrl } from '../utils/api'
import SocialIcon, { SOCIAL_PLATFORMS } from '../components/SocialIcon'

const AdminSite = () => {
  const [settings, setSettings] = useState({ socialLinks: [] })
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(apiUrl('/api/site/settings'))
        if (response.ok) {
          const data = await response.json()
          setSettings({
            socialLinks: Array.isArray(data.socialLinks) ? data.socialLinks : []
          })
        }
      } catch (error) {
        console.error('Error loading site settings:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(apiUrl('/api/site/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      })
      if (!response.ok) throw new Error('Failed to save settings')
      const data = await response.json()
      setSettings(data)
      setSaveMessage('Site settings saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving site settings:', error)
      setSaveMessage('Error saving settings. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const addLink = () => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: [...prev.socialLinks, {
        id: `social-${Date.now()}`,
        platform: 'facebook',
        url: '',
        enabled: true
      }]
    }))
  }

  const updateLink = (index, field, value) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.map((l, i) => (i === index ? { ...l, [field]: value } : l))
    }))
  }

  const removeLink = (index) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.filter((_, i) => i !== index)
    }))
  }

  const inputClass = 'w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold'

  if (loading) {
    return <div className="text-center py-20 text-gray-300">Loading...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Site Settings</h1>
          <p className="text-gray-400 mt-1">Manage social media links shown in the site footer</p>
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

      <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center space-x-3 mb-6">
          <Share2 className="h-6 w-6 text-heaven-gold" />
          <h2 className="text-2xl font-bold text-white">Social Media Links</h2>
        </div>
        <p className="text-gray-400 text-sm mb-6">
          Enabled links with a URL appear as icons in the footer on every page. Links without a URL are hidden.
        </p>

        <div className="space-y-4">
          {settings.socialLinks.map((link, index) => (
            <div key={link.id || index} className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-white/5 border border-heaven-gold/20 text-heaven-gold flex-shrink-0">
                <SocialIcon platform={link.platform} className="h-5 w-5" />
              </div>
              <select
                value={link.platform}
                onChange={(e) => updateLink(index, 'platform', e.target.value)}
                className={`${inputClass} w-44`}
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value} className="bg-heaven-dark">{p.label}</option>
                ))}
              </select>
              <input
                type="url"
                value={link.url}
                onChange={(e) => updateLink(index, 'url', e.target.value)}
                placeholder="https://..."
                className={`${inputClass} flex-1`}
              />
              <label className="flex items-center space-x-2 text-sm text-gray-300 flex-shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={link.enabled !== false}
                  onChange={(e) => updateLink(index, 'enabled', e.target.checked)}
                  className="w-4 h-4 accent-heaven-gold"
                />
                <span>Enabled</span>
              </label>
              <button
                onClick={() => removeLink(index)}
                className="p-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Remove link"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addLink}
          className="mt-4 flex items-center space-x-2 px-4 py-2 border border-heaven-gold/30 text-heaven-gold rounded-lg hover:bg-heaven-gold/10 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Social Link</span>
        </button>
      </div>
    </div>
  )
}

export default AdminSite
