import { useState, useEffect } from 'react'
import { Save, Edit, Download, Smartphone, Monitor, Apple, Link, ExternalLink, Plus, Trash2, Upload, X, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { apiUrl } from '../utils/api'
import { SUPPORTED_LANGUAGES, createDefaultDownloadTranslations, DEFAULT_DOWNLOAD_SETTINGS, DEFAULT_PLATFORMS, DEFAULT_FEATURES } from '../utils/constants'

const AdminDownload = () => {
  const [downloadSettings, setDownloadSettings] = useState({ ...DEFAULT_DOWNLOAD_SETTINGS })
  const [platforms, setPlatforms] = useState(DEFAULT_PLATFORMS)
  const [features, setFeatures] = useState(DEFAULT_FEATURES)

  const [activeTab, setActiveTab] = useState('content')
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadingPlatformId, setUploadingPlatformId] = useState(null)

  // Load data from API on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [settingsRes, platformsRes, featuresRes] = await Promise.all([
          fetch(apiUrl('/api/download/settings')),
          fetch(apiUrl('/api/download/platforms')),
          fetch(apiUrl('/api/download/features'))
        ])

        if (settingsRes.ok) {
          const settingsData = await settingsRes.json()
          setDownloadSettings({
            ...settingsData,
            translations: settingsData.translations || createDefaultDownloadTranslations()
          })
        }

        if (platformsRes.ok) {
          const platformsData = await platformsRes.json()
          setPlatforms(platformsData)
        }

        if (featuresRes.ok) {
          const featuresData = await featuresRes.json()
          setFeatures(featuresData)
        }
      } catch (error) {
        console.error('Error loading download page data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const buildSettingsPayload = (settings) => ({
    ...settings,
    translations: Object.fromEntries(
      Object.entries(settings.translations || {}).map(([locale, value]) => [locale, {
        heroTitle: value?.heroTitle ?? settings.heroTitle,
        heroSubtitle: value?.heroSubtitle ?? settings.heroSubtitle,
        availableBadge: value?.availableBadge ?? settings.availableBadge,
        choosePlatformTitle: value?.choosePlatformTitle ?? settings.choosePlatformTitle,
        choosePlatformDesc: value?.choosePlatformDesc ?? settings.choosePlatformDesc,
        whyDownloadTitle: value?.whyDownloadTitle ?? settings.whyDownloadTitle,
        whyDownloadDesc: value?.whyDownloadDesc ?? settings.whyDownloadDesc,
        stats: value?.stats ?? settings.stats,
        ctaTitle: value?.ctaTitle ?? settings.ctaTitle,
        ctaDesc: value?.ctaDesc ?? settings.ctaDesc,
        ctaButton: value?.ctaButton ?? settings.ctaButton
      }])
    )
  })

  const persistSettings = async (settings) => {
    const response = await fetch(apiUrl('/api/download/settings'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildSettingsPayload(settings))
    })
    if (!response.ok) {
      throw new Error('Failed to save settings')
    }
    return response.json()
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = buildSettingsPayload(downloadSettings)

      await Promise.all([
        fetch(apiUrl('/api/download/settings'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }),
        fetch(apiUrl('/api/download/platforms'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(platforms)
        }),
        fetch(apiUrl('/api/download/features'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(features)
        })
      ])
      setSaveMessage('Settings saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving settings:', error)
      setSaveMessage('Error saving settings. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setSaveMessage('Please choose an image file (PNG, JPG, SVG, etc.).')
      setTimeout(() => setSaveMessage(''), 3000)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setDownloadSettings({ ...downloadSettings, appLogo: reader.result })
      setSaveMessage('Logo selected. Click "Save Changes" to apply it to the download page.')
      setTimeout(() => setSaveMessage(''), 3000)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveLogo = () => {
    setDownloadSettings({ ...downloadSettings, appLogo: '' })
  }

  const logoPreviewSrc = downloadSettings.appLogo
    ? (downloadSettings.appLogo.startsWith('data:') ? downloadSettings.appLogo : apiUrl(downloadSettings.appLogo))
    : null

  const handleHeroMediaUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''

    for (const file of files) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) continue

      const formData = new FormData()
      formData.append('appFile', file)

      try {
        const response = await fetch(apiUrl('/api/download/upload'), {
          method: 'POST',
          body: formData
        })
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Upload failed')
        }

        const type = file.type.startsWith('video/') ? 'video' : 'image'
        setDownloadSettings((prev) => ({
          ...prev,
          heroMedia: [...(prev.heroMedia || []), { type, src: result.url, name: result.originalName }]
        }))
      } catch (error) {
        console.error('Hero media upload error:', error)
        setSaveMessage(`Upload failed: ${error.message}`)
        setTimeout(() => setSaveMessage(''), 3000)
      }
    }
  }

  const moveHeroMedia = (index, direction) => {
    const media = [...(downloadSettings.heroMedia || [])]
    const target = index + direction
    if (target < 0 || target >= media.length) return
    ;[media[index], media[target]] = [media[target], media[index]]
    const next = { ...downloadSettings, heroMedia: media }
    setDownloadSettings(next)
    persistSettings(next).catch((error) => {
      console.error('Error saving hero media order:', error)
      setSaveMessage('Error saving media order. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    })
  }

  const removeHeroMedia = (index) => {
    const next = {
      ...downloadSettings,
      heroMedia: (downloadSettings.heroMedia || []).filter((_, i) => i !== index)
    }
    setDownloadSettings(next)
    persistSettings(next).catch((error) => {
      console.error('Error saving hero media removal:', error)
      setSaveMessage('Error removing media. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    })
  }

  const handlePlatformChange = (id, field, value) => {
    setPlatforms(platforms.map(p => p.id === id ? { ...p, [field]: value } : p))
  }

  const handlePlatformTranslationChange = (id, field, value) => {
    setPlatforms(platforms.map((platform) => {
      if (platform.id !== id) return platform
      return {
        ...platform,
        translations: {
          ...platform.translations,
          [selectedLanguage]: {
            ...platform.translations?.[selectedLanguage],
            [field]: value
          }
        }
      }
    }))
  }

  const handleFeatureChange = (id, field, value) => {
    setFeatures(features.map(f => f.id === id ? { ...f, [field]: value } : f))
  }

  const handleFeatureTranslationChange = (id, field, value) => {
    setFeatures(features.map((feature) => {
      if (feature.id !== id) return feature
      return {
        ...feature,
        translations: {
          ...feature.translations,
          [selectedLanguage]: {
            ...feature.translations?.[selectedLanguage],
            [field]: value
          }
        }
      }
    }))
  }

  const addFeature = () => {
    const newId = Math.max(...features.map(f => f.id), 0) + 1
    setFeatures([...features, { id: newId, title: '', description: '', enabled: true }])
  }

  const removeFeature = (id) => {
    setFeatures(features.filter(f => f.id !== id))
  }

  const handleFileUpload = async (platformId, file) => {
    setUploading(true)
    setUploadingPlatformId(platformId)

    const formData = new FormData()
    formData.append('appFile', file)

    try {
      const response = await fetch(apiUrl('/api/download/upload'), {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Upload failed')
      }

      const result = await response.json()
      
      // Update platform with the new file URL
      handlePlatformChange(platformId, 'downloadUrl', result.url)
      handlePlatformChange(platformId, 'localFile', result.filename)
      
      setSaveMessage(`File uploaded successfully: ${result.originalName}`)
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Upload error:', error)
      setSaveMessage(`Upload failed: ${error.message}`)
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setUploading(false)
      setUploadingPlatformId(null)
    }
  }

  const handleDeleteFile = async (platformId, filename) => {
    if (!filename) return

    try {
      const response = await fetch(apiUrl(`/api/download/file/${filename}`), {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Failed to delete file')
      }

      // Clear the platform's downloadUrl and localFile
      handlePlatformChange(platformId, 'downloadUrl', '')
      handlePlatformChange(platformId, 'localFile', '')
      
      setSaveMessage('File deleted successfully')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Delete error:', error)
      setSaveMessage('Failed to delete file')
      setTimeout(() => setSaveMessage(''), 3000)
    }
  }

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-heaven-gold mx-auto mb-4"></div>
            <p className="text-gray-400">Loading download page settings...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Download Page Management</h1>
              <p className="text-gray-400">Manage the Lifehub app download page content and settings</p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all duration-300 disabled:opacity-50"
            >
              <Save className="h-5 w-5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>

      {saveMessage && (
        <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg text-green-400">
          {saveMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-gray-300">Edit Language</label>
        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          className="px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white"
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <option key={language.code} value={language.code} className="bg-heaven-dark">
              {language.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-heaven-gold/20">
        {['content', 'platforms', 'features', 'stats'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 font-semibold transition-all duration-300 ${
              activeTab === tab
                ? 'text-heaven-gold border-b-2 border-heaven-gold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content Tab */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-xl font-bold text-white mb-4">Hero Section</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.heroTitle ?? downloadSettings.heroTitle}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        heroTitle: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Subtitle</label>
                <textarea
                  value={downloadSettings.translations?.[selectedLanguage]?.heroSubtitle ?? downloadSettings.heroSubtitle}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        heroSubtitle: e.target.value
                      }
                    }
                  })}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Availability Badge</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.availableBadge ?? downloadSettings.availableBadge}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        availableBadge: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">App Logo</label>
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {logoPreviewSrc ? (
                      <img src={logoPreviewSrc} alt="App logo preview" className="w-full h-full object-contain" />
                    ) : (
                      <Download className="h-8 w-8 text-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      id="app-logo-upload"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                    <label
                      htmlFor="app-logo-upload"
                      className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      <span>{downloadSettings.appLogo ? 'Change Logo' : 'Upload Logo'}</span>
                    </label>
                    {downloadSettings.appLogo && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="ml-3 inline-flex items-center space-x-1 text-sm text-red-400 hover:text-red-300 transition-colors"
                      >
                        <X className="h-4 w-4" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">Shown on the download page hero. Requires "Save Changes" to apply. PNG or JPG recommended.</p>
              </div>
            </div>
          </div>

          <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-xl font-bold text-white mb-2">Hero Media (Images &amp; Video)</h2>
            <p className="text-gray-400 text-sm mb-6">
              Upload photos or videos to display behind the download page hero. Media rotates automatically.
              They appear subtly behind the existing gradient overlays. Use the arrows to set rotation order.
            </p>

            <div className="mb-6">
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                id="hero-media-upload"
                className="hidden"
                onChange={handleHeroMediaUpload}
              />
              <label
                htmlFor="hero-media-upload"
                className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Images / Videos</span>
              </label>
            </div>

            {(downloadSettings.heroMedia || []).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-heaven-gold/20 rounded-xl">
                <ImageIcon className="h-12 w-12 text-gray-600 mb-4" />
                <p className="text-gray-400">No hero media uploaded yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {(downloadSettings.heroMedia || []).map((media, index) => (
                  <div key={`${media.src}-${index}`} className="relative group rounded-xl overflow-hidden border border-heaven-gold/20">
                    {media.type === 'video' ? (
                      <video src={media.src} muted playsInline className="w-full h-32 object-cover" />
                    ) : (
                      <img src={media.src.startsWith('data:') ? media.src : apiUrl(media.src)} alt={media.name || `Hero media ${index + 1}`} className="w-full h-32 object-cover" />
                    )}
                    <div className="absolute top-2 left-2 flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => moveHeroMedia(index, -1)}
                        disabled={index === 0}
                        className="p-1 bg-black/60 text-white rounded disabled:opacity-30 hover:bg-heaven-gold hover:text-heaven-dark"
                        title="Move earlier"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveHeroMedia(index, 1)}
                        disabled={index === (downloadSettings.heroMedia || []).length - 1}
                        className="p-1 bg-black/60 text-white rounded disabled:opacity-30 hover:bg-heaven-gold hover:text-heaven-dark"
                        title="Move later"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeHeroMedia(index)}
                      className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                      title="Remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-center text-xs text-gray-300 py-1">
                      {media.type === 'video' ? 'Video' : 'Photo'} {index + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-gray-500 mt-4">
              Files upload to the server immediately; the order and list are applied when you click "Save Changes".
              Recommended: landscape images (1920×1080) and short MP4/WebM videos.
            </p>
          </div>

          <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-xl font-bold text-white mb-4">Platform Section</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Section Title</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.choosePlatformTitle ?? downloadSettings.choosePlatformTitle}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        choosePlatformTitle: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Section Description</label>
                <textarea
                  value={downloadSettings.translations?.[selectedLanguage]?.choosePlatformDesc ?? downloadSettings.choosePlatformDesc}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        choosePlatformDesc: e.target.value
                      }
                    }
                  })}
                  rows={2}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
            </div>
          </div>

          <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-xl font-bold text-white mb-4">Features Section</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Section Title</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.whyDownloadTitle ?? downloadSettings.whyDownloadTitle}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        whyDownloadTitle: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Section Description</label>
                <textarea
                  value={downloadSettings.translations?.[selectedLanguage]?.whyDownloadDesc ?? downloadSettings.whyDownloadDesc}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        whyDownloadDesc: e.target.value
                      }
                    }
                  })}
                  rows={2}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
            </div>
          </div>

          <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-xl font-bold text-white mb-4">CTA Section</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.ctaTitle ?? downloadSettings.ctaTitle}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        ctaTitle: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={downloadSettings.translations?.[selectedLanguage]?.ctaDesc ?? downloadSettings.ctaDesc}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        ctaDesc: e.target.value
                      }
                    }
                  })}
                  rows={2}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Button Text</label>
                <input
                  type="text"
                  value={downloadSettings.translations?.[selectedLanguage]?.ctaButton ?? downloadSettings.ctaButton}
                  onChange={(e) => setDownloadSettings({
                    ...downloadSettings,
                    translations: {
                      ...downloadSettings.translations,
                      [selectedLanguage]: {
                        ...downloadSettings.translations?.[selectedLanguage],
                        ctaButton: e.target.value
                      }
                    }
                  })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Platforms Tab */}
      {activeTab === 'platforms' && (
        <div className="space-y-6">
          {platforms.map((platform) => (
            <div key={platform.id} className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {platform.name === 'Windows' && <Monitor className="h-6 w-6 text-heaven-gold" />}
                  {platform.name === 'Mac' && <Apple className="h-6 w-6 text-heaven-gold" />}
                  {platform.name === 'Android' && <Smartphone className="h-6 w-6 text-heaven-gold" />}
                  {platform.name === 'iPhone' && <Apple className="h-6 w-6 text-heaven-gold" />}
                  <h3 className="text-xl font-bold text-white">{platform.name}</h3>
                </div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={platform.enabled}
                    onChange={(e) => handlePlatformChange(platform.id, 'enabled', e.target.checked)}
                    className="w-4 h-4 rounded border-heaven-gold/30 bg-white/10 text-heaven-gold focus:ring-heaven-gold"
                  />
                  <span className="text-sm text-gray-300">Enabled</span>
                </label>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Platform Name</label>
                  <input
                    type="text"
                    value={platform.translations?.[selectedLanguage]?.name ?? platform.name}
                    onChange={(e) => handlePlatformTranslationChange(platform.id, 'name', e.target.value)}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                  <input
                    type="text"
                    value={platform.translations?.[selectedLanguage]?.description ?? platform.description}
                    onChange={(e) => handlePlatformTranslationChange(platform.id, 'description', e.target.value)}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Download URL</label>
                  <div className="relative">
                    <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="url"
                      value={platform.downloadUrl}
                      onChange={(e) => handlePlatformChange(platform.id, 'downloadUrl', e.target.value)}
                      placeholder="https://example.com/download OR upload file below"
                      className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Or Upload App File</label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-3">
                      <input
                        type="file"
                        id={`file-upload-${platform.id}`}
                        accept=".apk,.exe,.dmg,.msi,.pkg,.zip,.ipa"
                        onChange={(e) => {
                          if (e.target.files[0]) {
                            handleFileUpload(platform.id, e.target.files[0])
                          }
                        }}
                        className="hidden"
                        disabled={uploading && uploadingPlatformId === platform.id}
                      />
                      <label
                        htmlFor={`file-upload-${platform.id}`}
                        className={`flex items-center space-x-2 px-4 py-2 bg-heaven-purple/20 text-heaven-purple rounded-lg hover:bg-heaven-purple/30 transition-all cursor-pointer ${
                          uploading && uploadingPlatformId === platform.id ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        <Upload className="h-4 w-4" />
                        <span>{uploading && uploadingPlatformId === platform.id ? 'Uploading...' : 'Choose File'}</span>
                      </label>
                      {platform.localFile && (
                        <button
                          onClick={() => handleDeleteFile(platform.id, platform.localFile)}
                          className="flex items-center space-x-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all"
                        >
                          <X className="h-4 w-4" />
                          <span>Delete File</span>
                        </button>
                      )}
                    </div>
                    {platform.localFile && (
                      <p className="text-sm text-gray-400">
                        Current file: <span className="text-heaven-gold">{platform.localFile}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={platform.comingSoon}
                      onChange={(e) => handlePlatformChange(platform.id, 'comingSoon', e.target.checked)}
                      className="w-4 h-4 rounded border-heaven-gold/30 bg-white/10 text-heaven-gold focus:ring-heaven-gold"
                    />
                    <span className="text-sm text-gray-300">Coming Soon</span>
                  </label>
                  {platform.downloadUrl && (
                    <a
                      href={platform.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-1 text-sm text-heaven-gold hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Test Link</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Features Tab */}
      {activeTab === 'features' && (
        <div className="space-y-6">
          <button
            onClick={addFeature}
            className="flex items-center space-x-2 px-4 py-2 bg-heaven-purple/20 text-heaven-purple rounded-lg hover:bg-heaven-purple/30 transition-all"
          >
            <Plus className="h-5 w-5" />
            <span>Add New Feature</span>
          </button>
          {features.map((feature) => (
            <div key={feature.id} className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-bold text-white">Feature #{feature.id}</h3>
                <div className="flex items-center space-x-3">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={feature.enabled}
                      onChange={(e) => handleFeatureChange(feature.id, 'enabled', e.target.checked)}
                      className="w-4 h-4 rounded border-heaven-gold/30 bg-white/10 text-heaven-gold focus:ring-heaven-gold"
                    />
                    <span className="text-sm text-gray-300">Enabled</span>
                  </label>
                  <button
                    onClick={() => removeFeature(feature.id)}
                    className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Feature Title</label>
                  <input
                    type="text"
                    value={feature.translations?.[selectedLanguage]?.title ?? feature.title}
                    onChange={(e) => handleFeatureTranslationChange(feature.id, 'title', e.target.value)}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                  <textarea
                    value={feature.translations?.[selectedLanguage]?.description ?? feature.description}
                    onChange={(e) => handleFeatureTranslationChange(feature.id, 'description', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && (
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <h2 className="text-xl font-bold text-white mb-4">Statistics Display</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Active Users</label>
              <input
                type="text"
                value={downloadSettings.stats.activeUsers}
                onChange={(e) => setDownloadSettings({ 
                  ...downloadSettings, 
                  stats: { ...downloadSettings.stats, activeUsers: e.target.value }
                })}
                className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">App Rating</label>
              <input
                type="text"
                value={downloadSettings.stats.appRating}
                onChange={(e) => setDownloadSettings({ 
                  ...downloadSettings, 
                  stats: { ...downloadSettings.stats, appRating: e.target.value }
                })}
                className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Support</label>
              <input
                type="text"
                value={downloadSettings.stats.support}
                onChange={(e) => setDownloadSettings({ 
                  ...downloadSettings, 
                  stats: { ...downloadSettings.stats, support: e.target.value }
                })}
                className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
              />
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  )
}

export default AdminDownload
