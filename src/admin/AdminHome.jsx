import { useState, useEffect } from 'react'
import { Save, Upload, X, Image as ImageIcon } from 'lucide-react'
import { apiUrl } from '../utils/api'

const AdminHome = () => {
  const [heroImages, setHeroImages] = useState([])
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch(apiUrl('/api/home/settings'))
        if (response.ok) {
          const data = await response.json()
          setHeroImages(Array.isArray(data.heroImages) ? data.heroImages : [])
        }
      } catch (error) {
        console.error('Error loading home settings:', error)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [])

  const saveImages = async (images) => {
    setSaving(true)
    try {
      const response = await fetch(apiUrl('/api/home/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heroImages: images })
      })

      if (!response.ok) {
        throw new Error('Failed to save settings')
      }

      const data = await response.json()
      setHeroImages(data.heroImages || [])
      setSaveMessage('Home page settings saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving home settings:', error)
      setSaveMessage('Error saving settings. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const handleSave = () => saveImages(heroImages)

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''

    const imageFiles = files.filter((file) => file.type.startsWith('image/'))
    if (imageFiles.length === 0) {
      setSaveMessage('Please choose image files only.')
      setTimeout(() => setSaveMessage(''), 3000)
      return
    }

    imageFiles.forEach((file) => {
      const reader = new FileReader()
      reader.onload = () => {
        setHeroImages((prev) => [...prev, reader.result])
      }
      reader.readAsDataURL(file)
    })
  }

  const handleRemoveImage = (index) => {
    const next = heroImages.filter((_, i) => i !== index)
    setHeroImages(next)
    saveImages(next)
  }

  const imageSrc = (src) => (src.startsWith('data:') ? src : apiUrl(src))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Home Page Management</h1>
          <p className="text-gray-400">Manage the hero background photos shown on the home page</p>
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

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-heaven-gold mx-auto mb-4"></div>
            <p className="text-gray-400">Loading home page settings...</p>
          </div>
        </div>
      ) : (
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <h2 className="text-xl font-bold text-white mb-2">Hero Background Photos</h2>
          <p className="text-gray-400 text-sm mb-6">
            Upload photos to display behind the hero section. Multiple photos will rotate automatically.
            They appear subtly behind the existing gradient and pattern overlay.
          </p>

          <div className="mb-6">
            <input
              type="file"
              accept="image/*"
              multiple
              id="hero-images-upload"
              className="hidden"
              onChange={handleImageUpload}
            />
            <label
              htmlFor="hero-images-upload"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Photos</span>
            </label>
          </div>

          {heroImages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-heaven-gold/20 rounded-xl">
              <ImageIcon className="h-12 w-12 text-gray-600 mb-4" />
              <p className="text-gray-400">No hero photos uploaded yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {heroImages.map((src, index) => (
                <div key={index} className="relative group rounded-xl overflow-hidden border border-heaven-gold/20">
                  <img
                    src={imageSrc(src)}
                    alt={`Hero photo ${index + 1}`}
                    className="w-full h-32 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                    title="Remove photo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-center text-xs text-gray-300 py-1">
                    Photo {index + 1}
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-gray-500 mt-4">
            Photos are stored on the server when you click "Save Changes". Recommended: landscape images, at least 1920×1080.
          </p>
        </div>
      )}
    </div>
  )
}

export default AdminHome
