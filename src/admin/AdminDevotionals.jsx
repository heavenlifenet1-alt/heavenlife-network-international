import { useState } from 'react'
import { Plus, Edit, Trash2, Search, Calendar, Filter, BookOpen, X, ArrowUp, ArrowDown, Target, Mail, Upload } from 'lucide-react'
import { useData } from '../context/DataContext'
import { apiUrl } from '../utils/api'
import { SUPPORTED_LANGUAGES, createDefaultDevotionalTranslations } from '../utils/constants'

const AdminDevotionals = () => {
  const { devotionals, addDevotional, updateDevotional, deleteDevotional, readingPlan, updateReadingPlan, addDevotionalToReadingPlan, removeDevotionalFromReadingPlan, reorderDevotionalInReadingPlan } = useData()

  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDevotional, setEditingDevotional] = useState(null)
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [isReadingPlanModalOpen, setIsReadingPlanModalOpen] = useState(false)
  const [readingPlanForm, setReadingPlanForm] = useState({
    title: readingPlan.title,
    description: readingPlan.description,
    startDate: readingPlan.startDate,
    endDate: readingPlan.endDate
  })
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    scripture: '',
    scriptureText: '',
    reflection: '',
    prayer: '',
    action: '',
    author: '',
    status: 'published',
    furtherReadings: [],
    image: '',
    translations: createDefaultDevotionalTranslations()
  })
  const [isSending, setIsSending] = useState(false)

  // Devotional content lives in translations.<locale>; top-level fields may be
  // empty. Resolve display values: top-level -> English -> first non-empty locale.
  const getDevotionalField = (devotional, field) => {
    if (devotional?.[field]) return devotional[field]
    const translations = devotional?.translations || {}
    if (translations.en?.[field]) return translations.en[field]
    for (const locale of Object.keys(translations)) {
      if (translations[locale]?.[field]) return translations[locale][field]
    }
    return ''
  }

  const filteredDevotionals = devotionals.filter(devotional => {
    const matchesSearch = getDevotionalField(devotional, 'title').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         getDevotionalField(devotional, 'author').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === 'all' || devotional.status === filterStatus
    return matchesSearch && matchesFilter
  })

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this devotional?')) {
      deleteDevotional(id)
    }
  }

  const sendDevotionalEmail = async (devotional) => {
    if (isSending) return
    setIsSending(true)
    try {
      // Send the full devotional incl. translations — the server resolves
      // each subscriber's preferred language from translations.<locale>.
      const response = await fetch(apiUrl('/api/send-devotional'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(devotional)
      })

      const result = await response.json()

      if (response.ok) {
        alert(result.message)
        return true
      }
      alert(`Failed to send emails: ${result?.error || 'Unknown error'}`)
      return false
    } catch (error) {
      console.error('Email sending error:', error)
      alert('Failed to send emails: server unreachable. Is the server running?')
      return false
    } finally {
      setIsSending(false)
    }
  }

  const handleEdit = (devotional) => {
    setEditingDevotional(devotional)
    const fallbackTranslations = createDefaultDevotionalTranslations({
      title: devotional.title || '',
      scripture: devotional.scripture || '',
      scriptureText: devotional.scriptureText || '',
      reflection: devotional.reflection || '',
      prayer: devotional.prayer || '',
      action: devotional.action || '',
      author: devotional.author || ''
    })

    const translations = {
      ...fallbackTranslations,
      ...(devotional.translations && typeof devotional.translations === 'object' ? devotional.translations : {})
    }

    setFormData({
      title: devotional.title || '',
      date: devotional.date || '',
      scripture: devotional.scripture || '',
      scriptureText: devotional.scriptureText || '',
      reflection: devotional.reflection || '',
      prayer: devotional.prayer || '',
      action: devotional.action || '',
      author: devotional.author || '',
      status: devotional.status || 'published',
      furtherReadings: Array.isArray(devotional.furtherReadings) ? devotional.furtherReadings.map(r => ({ title: r.title || '', url: r.url || '' })) : [],
      image: devotional.image || '',
      translations
    })
    setSelectedLanguage('en')
    setIsModalOpen(true)
  }

  const handleAddNew = () => {
    setEditingDevotional(null)
    setFormData({
      title: '',
      date: '',
      scripture: '',
      scriptureText: '',
      reflection: '',
      prayer: '',
      action: '',
      author: '',
      status: 'published',
      furtherReadings: [],
      image: '',
      translations: createDefaultDevotionalTranslations()
    })
    setSelectedLanguage('en')
    setIsModalOpen(true)
  }

  const handleReadingPlanSubmit = (e) => {
    e.preventDefault()
    updateReadingPlan(readingPlanForm)
    setIsReadingPlanModalOpen(false)
    alert('Reading plan updated successfully!')
  }

  const handleEditReadingPlan = () => {
    setReadingPlanForm({
      title: readingPlan.title,
      description: readingPlan.description,
      startDate: readingPlan.startDate,
      endDate: readingPlan.endDate
    })
    setIsReadingPlanModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const normalizedTranslations = Object.fromEntries(
      Object.entries(formData.translations || {}).map(([locale, value]) => [locale, {
        title: value?.title ?? formData.title,
        scripture: value?.scripture ?? formData.scripture,
        scriptureText: value?.scriptureText ?? formData.scriptureText,
        reflection: value?.reflection ?? formData.reflection,
        prayer: value?.prayer ?? formData.prayer,
        action: value?.action ?? formData.action,
        author: value?.author ?? formData.author,
        furtherReadings: Array.isArray(value?.furtherReadings) ? value.furtherReadings : (formData.furtherReadings || [])
      }])
    )

    const payload = {
      ...formData,
      title: formData.title,
      scripture: formData.scripture,
      scriptureText: formData.scriptureText,
      reflection: formData.reflection,
      prayer: formData.prayer,
      action: formData.action,
      author: formData.author,
      translations: normalizedTranslations
    }

    if (editingDevotional) {
      updateDevotional(editingDevotional.id, payload)
    } else {
      addDevotional(payload)
    }

    // Send email to subscribers every time a published devotional is added or updated
    if (payload.status === 'published') {
      await sendDevotionalEmail(payload)
    }
    setIsModalOpen(false)
    setEditingDevotional(null)
    setSelectedLanguage('en')
    setFormData({
      title: '',
      date: '',
      scripture: '',
      scriptureText: '',
      reflection: '',
      prayer: '',
      action: '',
      author: '',
      status: 'published',
      furtherReadings: [],
      image: '',
      translations: createDefaultDevotionalTranslations()
    })
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      setFormData(prev => ({ ...prev, image: event.target.result }))
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleTranslationChange = (field, value) => {
    setFormData((prev) => {
      const next = {
        ...prev,
        translations: {
          ...prev.translations,
          [selectedLanguage]: {
            ...prev.translations[selectedLanguage],
            [field]: value
          }
        }
      }
      // Keep the top-level field in sync with the English version so it
      // remains a usable fallback for untranslated locales
      if (selectedLanguage === 'en') {
        next[field] = value
      }
      return next
    })
  }

  // Further readings are edited per language; English mirrors to the
  // top-level field used as fallback for other locales.
  const currentReadings = () =>
    formData.translations?.[selectedLanguage]?.furtherReadings ?? formData.furtherReadings ?? []

  const setCurrentReadings = (readings) => {
    handleTranslationChange('furtherReadings', readings)
  }

  const addFurtherReading = () => {
    setCurrentReadings([...(currentReadings() || []), { title: '', url: '' }])
  }

  const updateFurtherReading = (index, field, value) => {
    const readings = [...(currentReadings() || [])]
    readings[index] = { ...readings[index], [field]: value }
    setCurrentReadings(readings)
  }

  const removeFurtherReading = (index) => {
    setCurrentReadings((currentReadings() || []).filter((_, i) => i !== index))
  }

  const currentTranslation = formData.translations?.[selectedLanguage] || {}

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">LifeLeaf Daily</h1>
          <p className="text-gray-400">Manage daily devotionals and spiritual content</p>
        </div>
        <button
          onClick={handleAddNew}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
        >
          <Plus className="h-5 w-5" />
          <span>Add Devotional</span>
        </button>
      </div>

      {/* Reading Plan Management */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <BookOpen className="h-6 w-6 text-heaven-gold" />
            <div>
              <h2 className="text-xl font-bold text-white">Bible Marathon</h2>
              <p className="text-gray-400 text-sm">{readingPlan.title}</p>
            </div>
          </div>
          <button
            onClick={handleEditReadingPlan}
            className="flex items-center space-x-2 px-4 py-2 bg-white/10 text-heaven-gold rounded-lg hover:bg-white/20 transition-all"
          >
            <Edit className="h-4 w-4" />
            <span>Edit Plan</span>
          </button>
        </div>

        {/* Progress Tracker */}
        <div className="bg-white/5 p-4 rounded-lg mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Target className="h-4 w-4 text-heaven-gold" />
              <span className="text-white font-medium">Progress</span>
            </div>
            <span className="text-heaven-gold font-semibold">
              {(() => {
                const start = new Date(readingPlan.startDate);
                const end = new Date(readingPlan.endDate);
                const today = new Date();
                
                if (today < start) return 'Not Started';
                if (today > end) return 'Completed';
                
                const total = end - start;
                const elapsed = today - start;
                const percent = Math.round((elapsed / total) * 100);
                return `${percent}% Complete`;
              })()}
            </span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-heaven-gold to-heaven-purple h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${(() => {
                  const start = new Date(readingPlan.startDate);
                  const end = new Date(readingPlan.endDate);
                  const today = new Date();
                  
                  if (today < start) return 0;
                  if (today > end) return 100;
                  
                  const total = end - start;
                  const elapsed = today - start;
                  return Math.round((elapsed / total) * 100);
                })()}%` 
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white/5 p-4 rounded-lg">
            <p className="text-gray-400 text-sm mb-1">Description</p>
            <p className="text-white">{readingPlan.description}</p>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <p className="text-gray-400 text-sm mb-1">Date Range</p>
            <p className="text-white">{readingPlan.startDate} to {readingPlan.endDate}</p>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-white mb-3">Devotionals in Plan ({readingPlan.devotionals.length})</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {readingPlan.devotionals.length > 0 ? (
              readingPlan.devotionals.map((devotionalId, index) => {
                const devotional = devotionals.find(d => d.id === devotionalId);
                if (!devotional) return null;
                
                return (
                  <div key={devotional.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs bg-heaven-gold/20 text-heaven-gold px-2 py-0.5 rounded-full">
                          Day {index + 1}
                        </span>
                      </div>
                      <p className="text-white font-medium">{getDevotionalField(devotional, 'title')}</p>
                      <p className="text-gray-400 text-sm">{devotional.date}</p>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => reorderDevotionalInReadingPlan(devotional.id, 'up')}
                        disabled={index === 0}
                        className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => reorderDevotionalInReadingPlan(devotional.id, 'down')}
                        disabled={index === readingPlan.devotionals.length - 1}
                        className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => removeDevotionalFromReadingPlan(devotional.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="Remove"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-400 text-center py-4">No devotionals in the reading plan</p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-semibold text-white mb-3">Add Devotional to Plan</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {devotionals
              .filter(d => !readingPlan.devotionals.includes(d.id))
              .map((devotional) => (
                <div key={devotional.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex-1">
                    <p className="text-white font-medium">{getDevotionalField(devotional, 'title')}</p>
                    <p className="text-gray-400 text-sm">{devotional.date}</p>
                  </div>
                  <button
                    onClick={() => addDevotionalToReadingPlan(devotional.id)}
                    className="p-2 text-heaven-gold hover:bg-heaven-gold/20 rounded-lg transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ))}
            {devotionals.filter(d => !readingPlan.devotionals.includes(d.id)).length === 0 && (
              <p className="text-gray-400 text-center py-4">All devotionals are already in the reading plan</p>
            )}
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-2xl border border-heaven-gold/20">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search devotionals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold appearance-none"
            >
              <option value="all" className="bg-heaven-dark">All Status</option>
              <option value="published" className="bg-heaven-dark">Published</option>
              <option value="draft" className="bg-heaven-dark">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Devotionals Table */}
      <div className="card-gradient rounded-2xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Title</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Scripture</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Author</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredDevotionals.map((devotional) => (
                <tr key={devotional.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <span className="text-white font-medium">{getDevotionalField(devotional, 'title')}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 text-gray-300">
                      <Calendar className="h-4 w-4" />
                      <span>{devotional.date}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-300">{getDevotionalField(devotional, 'scripture')}</td>
                  <td className="px-6 py-4 text-gray-300">{getDevotionalField(devotional, 'author')}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      devotional.status === 'published' 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {devotional.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {devotional.status === 'published' && (
                        <button
                          onClick={() => sendDevotionalEmail(devotional)}
                          disabled={isSending}
                          className="p-2 text-gray-400 hover:text-heaven-gold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Send email to subscribers"
                        >
                          <Mail className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleEdit(devotional)}
                        className="p-2 text-heaven-gold hover:bg-heaven-gold/20 rounded-lg transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(devotional.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredDevotionals.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-gray-400">No devotionals found matching your search.</p>
          </div>
        )}
      </div>

      {/* Modal for Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Language selector */}
              <div className="flex items-center justify-between pb-4 border-b border-heaven-gold/20">
                <div>
                  <h3 className="text-lg font-semibold text-white">{editingDevotional ? 'Edit Devotional' : 'New Devotional'}</h3>
                  <p className="text-gray-400 text-sm">Fields below edit the selected language version.</p>
                </div>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                >
                  {SUPPORTED_LANGUAGES.map((language) => (
                    <option key={language.code} value={language.code} className="bg-heaven-dark">
                      {language.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Basics */}
              <div>
                <h4 className="text-sm font-semibold text-heaven-gold uppercase tracking-wider mb-3">Basics</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
                    <input
                      type="text"
                      value={currentTranslation.title ?? formData.title}
                      onChange={(e) => handleTranslationChange('title', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      placeholder="Devotional title"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Date</label>
                      <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Scripture Reference</label>
                      <input
                        type="text"
                        value={currentTranslation.scripture ?? formData.scripture}
                        onChange={(e) => handleTranslationChange('scripture', e.target.value)}
                        className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                        placeholder="e.g. John 3:16"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Scripture Text</label>
                    <textarea
                      value={currentTranslation.scriptureText ?? formData.scriptureText}
                      onChange={(e) => handleTranslationChange('scriptureText', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      rows="3"
                      placeholder="The verse text..."
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Image (optional)</label>
                    <p className="text-gray-500 text-xs mb-2">Shown between the title and scripture on the devotional page. Shared across all languages.</p>
                    {formData.image ? (
                      <div className="relative inline-block">
                        <img src={formData.image} alt="Devotional" className="h-32 w-full object-cover rounded-lg border border-heaven-gold/30" />
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                          className="absolute top-2 right-2 p-1.5 bg-red-500/80 text-white rounded-lg hover:bg-red-500 transition-colors"
                          title="Remove image"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center px-4 py-6 border-2 border-dashed border-heaven-gold/30 rounded-lg cursor-pointer hover:border-heaven-gold/60 transition-colors">
                        <div className="text-center">
                          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <span className="text-sm text-gray-400">Click to upload an image</span>
                        </div>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                    )}
                    {formData.image && (
                      <label className="mt-2 inline-flex items-center space-x-2 px-3 py-1.5 text-sm text-heaven-gold border border-heaven-gold/40 rounded-lg hover:bg-heaven-gold/10 transition-colors cursor-pointer">
                        <Upload className="h-4 w-4" />
                        <span>Replace image</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Further Readings */}
              <div className="p-4 bg-white/5 rounded-xl border border-heaven-gold/20">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-heaven-gold uppercase tracking-wider">Further Readings</h4>
                    <p className="text-gray-400 text-xs">Optional references shown below the devotional. Edited per language — English is the fallback for untranslated languages.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addFurtherReading}
                    className="flex items-center space-x-1 px-3 py-1.5 text-sm text-heaven-gold border border-heaven-gold/40 rounded-lg hover:bg-heaven-gold/10 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Reading</span>
                  </button>
                </div>
                {currentReadings().length === 0 ? (
                  <p className="text-gray-500 text-sm">No further readings added.</p>
                ) : (
                  <div className="space-y-2">
                    {currentReadings().map((reading, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <span className="text-gray-500 text-xs w-6 text-center">{index + 1}.</span>
                        <input
                          type="text"
                          placeholder="Title / Reference"
                          value={reading.title || ''}
                          onChange={(e) => updateFurtherReading(index, 'title', e.target.value)}
                          className="flex-1 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold text-sm"
                        />
                        <input
                          type="url"
                          placeholder="URL (optional)"
                          value={reading.url || ''}
                          onChange={(e) => updateFurtherReading(index, 'url', e.target.value)}
                          className="flex-1 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeFurtherReading(index)}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Message */}
              <div>
                <h4 className="text-sm font-semibold text-heaven-gold uppercase tracking-wider mb-3">Message</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Reflection</label>
                    <textarea
                      value={currentTranslation.reflection ?? formData.reflection}
                      onChange={(e) => handleTranslationChange('reflection', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      rows="4"
                      placeholder="The devotional reflection..."
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Prayer</label>
                    <textarea
                      value={currentTranslation.prayer ?? formData.prayer}
                      onChange={(e) => handleTranslationChange('prayer', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      rows="3"
                      placeholder="A prayer for the reader..."
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Today's Action</label>
                    <textarea
                      value={currentTranslation.action ?? formData.action}
                      onChange={(e) => handleTranslationChange('action', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      rows="2"
                      placeholder="A practical step for today..."
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Details */}
              <div>
                <h4 className="text-sm font-semibold text-heaven-gold uppercase tracking-wider mb-3">Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Author</label>
                    <input
                      type="text"
                      value={currentTranslation.author ?? formData.author}
                      onChange={(e) => handleTranslationChange('author', e.target.value)}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                      placeholder="Author name"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                    >
                      <option value="published" className="bg-heaven-dark">Published</option>
                      <option value="draft" className="bg-heaven-dark">Draft</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-4 pt-4 border-t border-heaven-gold/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {isSending ? 'Sending...' : `${editingDevotional ? 'Update' : 'Add'} Devotional`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Reading Plan */}
      {isReadingPlanModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">Edit Reading Plan</h2>
            <form onSubmit={handleReadingPlanSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Plan Title</label>
                <input
                  type="text"
                  value={readingPlanForm.title}
                  onChange={(e) => setReadingPlanForm({ ...readingPlanForm, title: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={readingPlanForm.description}
                  onChange={(e) => setReadingPlanForm({ ...readingPlanForm, description: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  rows="3"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
                <input
                  type="date"
                  value={readingPlanForm.startDate}
                  onChange={(e) => setReadingPlanForm({ ...readingPlanForm, startDate: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
                <input
                  type="date"
                  value={readingPlanForm.endDate}
                  onChange={(e) => setReadingPlanForm({ ...readingPlanForm, endDate: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  required
                />
              </div>
              <div className="flex space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsReadingPlanModalOpen(false)}
                  className="flex-1 py-3 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
                >
                  Update Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDevotionals
