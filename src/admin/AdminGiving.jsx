import { useState, useEffect } from 'react'
import { Save, Plus, Trash2, Upload, X, QrCode, Building2, Smartphone, Coins } from 'lucide-react'
import { apiUrl } from '../utils/api'

const AdminGiving = () => {
  const [settings, setSettings] = useState({
    bankAccounts: [],
    mobileMoney: [],
    qrCodes: [],
    exchangeRate: 2600
  })
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [liveRate, setLiveRate] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(apiUrl('/api/giving/settings'))
        if (response.ok) {
          const data = await response.json()
          setSettings({
            bankAccounts: Array.isArray(data.bankAccounts) ? data.bankAccounts : [],
            mobileMoney: Array.isArray(data.mobileMoney) ? data.mobileMoney : [],
            qrCodes: Array.isArray(data.qrCodes) ? data.qrCodes : [],
            exchangeRate: data.exchangeRate || 2600
          })
        }
      } catch (error) {
        console.error('Error loading giving settings:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
    fetch(apiUrl('/api/exchange-rate'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && Number(data.rate) > 0) setLiveRate(data) })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(apiUrl('/api/giving/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      })
      if (!response.ok) throw new Error('Failed to save settings')
      const data = await response.json()
      setSettings(data)
      setSaveMessage('Giving settings saved successfully!')
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (error) {
      console.error('Error saving giving settings:', error)
      setSaveMessage('Error saving settings. Please try again.')
      setTimeout(() => setSaveMessage(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const addBankAccount = () => {
    setSettings((prev) => ({
      ...prev,
      bankAccounts: [...prev.bankAccounts, {
        id: `bank-${Date.now()}`,
        enabled: true,
        accountName: '',
        bankName: '',
        accountNumber: '',
        branch: '',
        currency: 'USD',
        icon: ''
      }]
    }))
  }

  const updateBankAccount = (id, field, value) => {
    setSettings((prev) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    }))
  }

  const removeBankAccount = (id) => {
    setSettings((prev) => ({ ...prev, bankAccounts: prev.bankAccounts.filter((a) => a.id !== id) }))
  }

  const handleBankIconUpload = (id, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => updateBankAccount(id, 'icon', reader.result)
    reader.readAsDataURL(file)
  }

  const addMobileProvider = () => {
    setSettings((prev) => ({
      ...prev,
      mobileMoney: [...prev.mobileMoney, {
        id: `mobile-${Date.now()}`,
        enabled: true,
        provider: '',
        phoneNumber: '',
        accountName: '',
        referenceHint: '',
        icon: ''
      }]
    }))
  }

  const updateMobileProvider = (id, field, value) => {
    setSettings((prev) => ({
      ...prev,
      mobileMoney: prev.mobileMoney.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    }))
  }

  const removeMobileProvider = (id) => {
    setSettings((prev) => ({ ...prev, mobileMoney: prev.mobileMoney.filter((p) => p.id !== id) }))
  }

  const handleMobileIconUpload = (id, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => updateMobileProvider(id, 'icon', reader.result)
    reader.readAsDataURL(file)
  }

  const addQrCode = () => {
    setSettings((prev) => ({
      ...prev,
      qrCodes: [...prev.qrCodes, { id: `qr-${Date.now()}`, label: '', image: '', link: '' }]
    }))
  }

  const updateQrCode = (id, field, value) => {
    setSettings((prev) => ({
      ...prev,
      qrCodes: prev.qrCodes.map((qr) => (qr.id === id ? { ...qr, [field]: value } : qr))
    }))
  }

  const removeQrCode = (id) => {
    setSettings((prev) => ({ ...prev, qrCodes: prev.qrCodes.filter((qr) => qr.id !== id) }))
  }

  const handleQrImageUpload = (id, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return

    const reader = new FileReader()
    reader.onload = () => updateQrCode(id, 'image', reader.result)
    reader.readAsDataURL(file)
  }

  const inputClass = 'w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold'
  const labelClass = 'block text-sm font-medium text-gray-300 mb-2'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-heaven-gold"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Giving Settings</h1>
          <p className="text-gray-400">Manage bank details, mobile money, and QR codes shown on the Give page</p>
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
        <div className="p-4 bg-green-500/20 border border-green-500/30 rounded-lg text-green-400">
          {saveMessage}
        </div>
      )}

      {/* Currency & Exchange Rate */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center space-x-3 mb-2">
          <Coins className="h-6 w-6 text-heaven-gold" />
          <div>
            <h2 className="text-xl font-bold text-white">Currency & Exchange Rate</h2>
            <p className="text-gray-400 text-sm">Donors can give in USD or TZS on the Give page. All donation totals in the admin panel are converted to TZS using this rate.</p>
          </div>
        </div>
        <div className="max-w-xs mt-4">
          <label className={labelClass}>1 USD = ? TZS</label>
          <div className="flex space-x-2">
            <input
              type="number"
              min="1"
              step="1"
              value={settings.exchangeRate}
              onChange={(e) => setSettings((prev) => ({ ...prev, exchangeRate: Number(e.target.value) || '' }))}
              className={inputClass}
              placeholder="e.g. 2600"
            />
            {liveRate && (
              <button
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, exchangeRate: Math.round(liveRate.rate * 100) / 100 }))}
                className="px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-heaven-gold text-sm font-medium hover:bg-white/20 transition-colors whitespace-nowrap"
                title="Fill with the current live rate"
              >
                Use live rate
              </button>
            )}
          </div>
          {liveRate && (
            <p className="text-gray-400 text-xs mt-1">
              Live rate: 1 USD = {Number(liveRate.rate).toLocaleString('en-US')} TZS
              {liveRate.source === 'fallback' && ' (live feed unavailable — showing saved rate)'}
            </p>
          )}
          <p className="text-gray-500 text-xs mt-1">Admin totals use the live rate automatically; this saved rate is the fallback when the live feed is unreachable.</p>
        </div>
      </div>

      {/* Bank Accounts */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Building2 className="h-6 w-6 text-heaven-gold" />
            <div>
              <h2 className="text-xl font-bold text-white">Bank Transfer Accounts</h2>
              <p className="text-gray-400 text-sm">All enabled accounts appear side by side inside the Bank Transfer card on the Give page.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={addBankAccount}
            className="flex items-center space-x-1 px-4 py-2 text-sm text-heaven-gold border border-heaven-gold/40 rounded-lg hover:bg-heaven-gold/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Account</span>
          </button>
        </div>

        {settings.bankAccounts.length === 0 ? (
          <p className="text-gray-500 text-sm py-4">No bank accounts added yet.</p>
        ) : (
          <div className="space-y-4 mt-4">
            {settings.bankAccounts.map((account, index) => (
              <div key={account.id} className="p-4 bg-white/5 rounded-xl border border-heaven-gold/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    {account.icon ? (
                      <img
                        src={account.icon.startsWith('data:') ? account.icon : apiUrl(account.icon)}
                        alt={account.bankName || 'Bank icon'}
                        className="w-10 h-10 object-contain bg-white rounded-lg p-1"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-heaven-gold/20 rounded-lg flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-heaven-gold" />
                      </div>
                    )}
                    <span className="text-white font-medium">Account {index + 1}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={account.enabled !== false}
                        onChange={(e) => updateBankAccount(account.id, 'enabled', e.target.checked)}
                        className="w-4 h-4 accent-heaven-gold"
                      />
                      <span className="text-gray-300 text-sm">Enabled</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeBankAccount(account.id)}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                      title="Remove account"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Bank Name</label>
                    <input
                      type="text"
                      value={account.bankName || ''}
                      onChange={(e) => updateBankAccount(account.id, 'bankName', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. CRDB BANK, NMB, EQUITY"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Account Number</label>
                    <input
                      type="text"
                      value={account.accountNumber || ''}
                      onChange={(e) => updateBankAccount(account.id, 'accountNumber', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 1002 4456 7788"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Account Name</label>
                    <input
                      type="text"
                      value={account.accountName || ''}
                      onChange={(e) => updateBankAccount(account.id, 'accountName', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Heavenlife Network International"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Branch</label>
                    <input
                      type="text"
                      value={account.branch || ''}
                      onChange={(e) => updateBankAccount(account.id, 'branch', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Chanika Branch"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Currency</label>
                    <input
                      type="text"
                      value={account.currency || 'USD'}
                      onChange={(e) => updateBankAccount(account.id, 'currency', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. USD / TZS"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className={labelClass}>Bank Icon (optional)</label>
                  <div className="flex items-center space-x-4">
                    {account.icon && (
                      <img
                        src={account.icon.startsWith('data:') ? account.icon : apiUrl(account.icon)}
                        alt="Bank icon"
                        className="w-12 h-12 object-contain bg-white rounded-lg p-1"
                      />
                    )}
                    <label className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer">
                      <Upload className="h-4 w-4" />
                      <span>{account.icon ? 'Replace Icon' : 'Upload Icon'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBankIconUpload(account.id, e)} />
                    </label>
                    {account.icon && (
                      <button
                        type="button"
                        onClick={() => updateBankAccount(account.id, 'icon', '')}
                        className="text-sm text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-gray-500 text-xs mt-1">PNG/SVG with transparent background works best. Falls back to a generic icon if empty.</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Money Providers */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Smartphone className="h-6 w-6 text-heaven-gold" />
            <div>
              <h2 className="text-xl font-bold text-white">Mobile Money Providers</h2>
              <p className="text-gray-400 text-sm">All enabled providers appear inside the single Mobile Money card on the Give page.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={addMobileProvider}
            className="flex items-center space-x-1 px-4 py-2 text-sm text-heaven-gold border border-heaven-gold/40 rounded-lg hover:bg-heaven-gold/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Provider</span>
          </button>
        </div>

        {settings.mobileMoney.length === 0 ? (
          <p className="text-gray-500 text-sm py-4">No mobile money providers added yet.</p>
        ) : (
          <div className="space-y-4 mt-4">
            {settings.mobileMoney.map((provider, index) => (
              <div key={provider.id} className="p-4 bg-white/5 rounded-xl border border-heaven-gold/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    {provider.icon ? (
                      <img
                        src={provider.icon.startsWith('data:') ? provider.icon : apiUrl(provider.icon)}
                        alt={provider.provider || 'Provider icon'}
                        className="w-10 h-10 object-contain bg-white rounded-lg p-1"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-heaven-gold/20 rounded-lg flex items-center justify-center">
                        <Smartphone className="h-5 w-5 text-heaven-gold" />
                      </div>
                    )}
                    <span className="text-white font-medium">Provider {index + 1}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={provider.enabled !== false}
                        onChange={(e) => updateMobileProvider(provider.id, 'enabled', e.target.checked)}
                        className="w-4 h-4 accent-heaven-gold"
                      />
                      <span className="text-gray-300 text-sm">Enabled</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeMobileProvider(provider.id)}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                      title="Remove provider"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Provider Name</label>
                    <input
                      type="text"
                      value={provider.provider || ''}
                      onChange={(e) => updateMobileProvider(provider.id, 'provider', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. M-Pesa, Airtel Money, Mixx by Yas, HaloPesa"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="text"
                      value={provider.phoneNumber || ''}
                      onChange={(e) => updateMobileProvider(provider.id, 'phoneNumber', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. +255 7XX XXX XXX"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Account Name</label>
                    <input
                      type="text"
                      value={provider.accountName || ''}
                      onChange={(e) => updateMobileProvider(provider.id, 'accountName', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Heavenlife Network International"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Reference Hint</label>
                    <input
                      type="text"
                      value={provider.referenceHint || ''}
                      onChange={(e) => updateMobileProvider(provider.id, 'referenceHint', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Use your name and donation amount"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className={labelClass}>Provider Icon (optional)</label>
                  <div className="flex items-center space-x-4">
                    {provider.icon && (
                      <img
                        src={provider.icon.startsWith('data:') ? provider.icon : apiUrl(provider.icon)}
                        alt="Provider icon"
                        className="w-12 h-12 object-contain bg-white rounded-lg p-1"
                      />
                    )}
                    <label className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer">
                      <Upload className="h-4 w-4" />
                      <span>{provider.icon ? 'Replace Icon' : 'Upload Icon'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleMobileIconUpload(provider.id, e)} />
                    </label>
                    {provider.icon && (
                      <button
                        type="button"
                        onClick={() => updateMobileProvider(provider.id, 'icon', '')}
                        className="text-sm text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-gray-500 text-xs mt-1">PNG/SVG with transparent background works best. Falls back to a generic icon if empty.</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Codes */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <QrCode className="h-6 w-6 text-heaven-gold" />
            <div>
              <h2 className="text-xl font-bold text-white">QR Codes</h2>
              <p className="text-gray-400 text-sm">Upload QR code images (e.g. payment QR codes) and optionally link them.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={addQrCode}
            className="flex items-center space-x-1 px-4 py-2 text-sm text-heaven-gold border border-heaven-gold/40 rounded-lg hover:bg-heaven-gold/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add QR Code</span>
          </button>
        </div>

        {settings.qrCodes.length === 0 ? (
          <p className="text-gray-500 text-sm py-4">No QR codes added yet.</p>
        ) : (
          <div className="space-y-4 mt-4">
            {settings.qrCodes.map((qr, index) => (
              <div key={qr.id} className="flex flex-col sm:flex-row gap-4 p-4 bg-white/5 rounded-xl border border-heaven-gold/20">
                <div className="flex-shrink-0">
                  {qr.image ? (
                    <div className="relative group">
                      <img
                        src={qr.image.startsWith('data:') ? qr.image : apiUrl(qr.image)}
                        alt={qr.label || `QR code ${index + 1}`}
                        className="w-28 h-28 object-contain bg-white rounded-lg p-1"
                      />
                      <button
                        type="button"
                        onClick={() => updateQrCode(qr.id, 'image', '')}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove image"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-28 h-28 border-2 border-dashed border-heaven-gold/30 rounded-lg cursor-pointer hover:border-heaven-gold/60 transition-colors">
                      <Upload className="h-6 w-6 text-gray-400 mb-1" />
                      <span className="text-xs text-gray-400">Upload QR</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleQrImageUpload(qr.id, e)} />
                    </label>
                  )}
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Label</label>
                    <input
                      type="text"
                      value={qr.label || ''}
                      onChange={(e) => updateQrCode(qr.id, 'label', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. M-Pesa QR, Bank QR"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Link (optional)</label>
                    <input
                      type="url"
                      value={qr.link || ''}
                      onChange={(e) => updateQrCode(qr.id, 'link', e.target.value)}
                      className={inputClass}
                      placeholder="https://... (opens when tapped)"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeQrCode(qr.id)}
                  className="self-start p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                  title="Remove QR code"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminGiving
