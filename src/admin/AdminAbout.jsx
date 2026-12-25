import { useState, useEffect } from 'react'
import { Upload, X, Save, Image as ImageIcon, User } from 'lucide-react'
import { apiUrl } from '../utils/api'
import { SUPPORTED_LANGUAGES, createDefaultAboutTranslations } from '../utils/constants'

const DEFAULT_FOUNDER_IMAGE = '/founder-image.jpg'

const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = reject
  reader.readAsDataURL(file)
})

const AdminAbout = () => {
  const [founderImage, setFounderImage] = useState(DEFAULT_FOUNDER_IMAGE)
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [translations, setTranslations] = useState(createDefaultAboutTranslations())
  const [previewImage, setPreviewImage] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchAboutSettings()
  }, [])

  const fetchAboutSettings = async () => {
    try {
      const response = await fetch(apiUrl('/api/about/settings'))
      if (response.ok) {
        const data = await response.json()
        setFounderImage(data.founderImage || DEFAULT_FOUNDER_IMAGE)

        const nextTranslations = createDefaultAboutTranslations()
        const serverTranslations = data.translations && typeof data.translations === 'object' ? data.translations : {}

        Object.keys(nextTranslations).forEach((locale) => {
          nextTranslations[locale] = {
            ...nextTranslations[locale],
            ...(serverTranslations[locale] || {})
          }
        })

        if (data.founderName || data.founderTitle || data.founderBio1 || data.founderBio2 || data.founderBio3) {
          nextTranslations.en = {
            ...nextTranslations.en,
            founderName: data.founderName || nextTranslations.en.founderName,
            founderTitle: data.founderTitle || nextTranslations.en.founderTitle,
            founderBio1: data.founderBio1 || nextTranslations.en.founderBio1,
            founderBio2: data.founderBio2 || nextTranslations.en.founderBio2,
            founderBio3: data.founderBio3 || nextTranslations.en.founderBio3
          }
        }

        setTranslations(nextTranslations)
      }
    } catch (error) {
      console.error('Error fetching about settings:', error)
      setMessage('Unable to load founder settings. Make sure the API server is running.')
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedFile(file)
      setPreviewImage(URL.createObjectURL(file))
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')

    try {
      let imageToSend = founderImage
      if (selectedFile) {
        imageToSend = await fileToBase64(selectedFile)
      }

      const dataToSend = {
        founderImage: imageToSend,
        translations
      }

      const response = await fetch(apiUrl('/api/about/settings'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(dataToSend)
      })

      if (response.ok) {
        const result = await response.json()
        setMessage('Settings saved successfully! Changes are now live on the public About page.')
        setFounderImage(result.founderImage || DEFAULT_FOUNDER_IMAGE)
        setPreviewImage(null)
        setSelectedFile(null)
        try {
          localStorage.setItem('about-settings-updated', Date.now().toString())
        } catch (error) {
          console.warn('Unable to notify public page about settings update:', error)
        }
      } else {
        setMessage('Error saving settings')
      }
    } catch (error) {
      console.error('Error saving settings:', error)
      setMessage('Error saving settings. Make sure the API server is running.')
    }

    setSaving(false)
  }

  const handleRemoveImage = () => {
    setPreviewImage(null)
    setSelectedFile(null)
    setFounderImage(DEFAULT_FOUNDER_IMAGE)
  }

  const updateTranslationField = (field, value) => {
    setTranslations((prev) => ({
      ...prev,
      [selectedLanguage]: {
        ...prev[selectedLanguage],
        [field]: value
      }
    }))
  }

  const currentTranslation = translations[selectedLanguage] || createDefaultAboutTranslations()[selectedLanguage]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">About Page Management</h1>
        <p className="text-gray-400">Manage the About Us page content and founder information.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.includes('success') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
          {message}
        </div>
      )}

      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <h2 className="text-xl font-bold text-white mb-6">Founder Information</h2>

        {/* Live Preview */}
        <div className="mb-8">
          <label className="block text-white font-semibold mb-4">Live Preview</label>
          <div className="flex flex-col md:flex-row gap-6 bg-heaven-dark/30 p-6 rounded-2xl">
            {/* Founder Image Preview - Left Side */}
            <div className="w-full md:w-1/3 flex-shrink-0">
              <div className="relative rounded-2xl overflow-hidden h-full">
                <div className="absolute inset-0 bg-gradient-to-br from-heaven-purple/30 via-heaven-gold/20 to-heaven-purple/30 z-0"></div>
                {(previewImage || founderImage) ? (
                  <img
                    src={previewImage || founderImage}
                    alt="Founder preview"
                    className="relative z-10 w-full h-full object-cover object-center min-h-[300px]"
                  />
                ) : (
                  <div className="relative z-10 w-full h-full min-h-[300px] flex items-center justify-center">
                    <ImageIcon className="h-16 w-16 text-heaven-gold/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-heaven-dark/80 via-transparent to-transparent z-20"></div>
              </div>
            </div>

            {/* Founder Text Preview - Right Side */}
            <div className="w-full md:w-2/3 space-y-4 text-gray-300 leading-relaxed">
              <h3 className="text-2xl font-bold text-white flex items-center">
                <User className="h-6 w-6 text-heaven-gold mr-3" />
                {currentTranslation.founderName || 'Founder Name'}
              </h3>
              <p className="text-heaven-gold font-semibold">{currentTranslation.founderTitle || 'Founder Title'}</p>
              <p>{currentTranslation.founderBio1 || 'Bio paragraph 1...'}</p>
              <p>{currentTranslation.founderBio2 || 'Bio paragraph 2...'}</p>
              <p>{currentTranslation.founderBio3 || 'Bio paragraph 3...'}</p>
            </div>
          </div>
        </div>

        {/* Image Upload Section */}
        <div className="mb-8">
          <label className="block text-white font-semibold mb-4">Upload New Image</label>
          <div className="flex space-x-4">
            <label className="flex items-center space-x-2 px-4 py-2 bg-heaven-purple/20 text-purple-300 rounded-lg hover:bg-heaven-purple/30 transition-all cursor-pointer">
              <Upload className="h-5 w-5" />
              <span>Choose Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            
            {(previewImage || founderImage !== DEFAULT_FOUNDER_IMAGE) && (
              <button
                onClick={handleRemoveImage}
                className="flex items-center space-x-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all"
              >
                <X className="h-5 w-5" />
                <span>Remove Image</span>
              </button>
            )}
          </div>
        </div>

        {/* Language Selector */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-3">Edit Content For</label>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_LANGUAGES.map((language) => (
              <button
                key={language.code}
                type="button"
                onClick={() => setSelectedLanguage(language.code)}
                className={`px-3 py-2 rounded-lg border transition-all ${selectedLanguage === language.code
                  ? 'bg-gradient-gold text-heaven-dark border-heaven-gold'
                  : 'bg-heaven-dark/40 text-gray-300 border-heaven-gold/20 hover:border-heaven-gold/40'}`}
              >
                {language.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-gray-400 mt-3">The public About page will display the founder content for the currently selected site language.</p>
        </div>

        {/* Text Fields */}
        <div className="space-y-6">
          <div>
            <label className="block text-white font-semibold mb-2">Founder Name</label>
            <input
              type="text"
              value={currentTranslation.founderName || ''}
              onChange={(e) => updateTranslationField('founderName', e.target.value)}
              className="w-full px-4 py-3 bg-heaven-dark/50 border border-heaven-gold/20 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
              placeholder="Enter founder name"
            />
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">Founder Title</label>
            <input
              type="text"
              value={currentTranslation.founderTitle || ''}
              onChange={(e) => updateTranslationField('founderTitle', e.target.value)}
              className="w-full px-4 py-3 bg-heaven-dark/50 border border-heaven-gold/20 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
              placeholder="Enter founder title"
            />
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">Bio Paragraph 1</label>
            <textarea
              value={currentTranslation.founderBio1 || ''}
              onChange={(e) => updateTranslationField('founderBio1', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-heaven-dark/50 border border-heaven-gold/20 rounded-lg text-white focus:outline-none focus:border-heaven-gold resize-none"
              placeholder="Enter first bio paragraph"
            />
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">Bio Paragraph 2</label>
            <textarea
              value={currentTranslation.founderBio2 || ''}
              onChange={(e) => updateTranslationField('founderBio2', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-heaven-dark/50 border border-heaven-gold/20 rounded-lg text-white focus:outline-none focus:border-heaven-gold resize-none"
              placeholder="Enter second bio paragraph"
            />
          </div>

          <div>
            <label className="block text-white font-semibold mb-2">Bio Paragraph 3</label>
            <textarea
              value={currentTranslation.founderBio3 || ''}
              onChange={(e) => updateTranslationField('founderBio3', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-heaven-dark/50 border border-heaven-gold/20 rounded-lg text-white focus:outline-none focus:border-heaven-gold resize-none"
              placeholder="Enter third bio paragraph"
            />
          </div>
        </div>

        {/* Save Button */}
        <div className="mt-8">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark rounded-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-5 w-5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default AdminAbout
