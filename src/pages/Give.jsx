import { useState, useEffect } from 'react'
import { Heart, ShieldCheck, Smartphone, QrCode, Copy } from 'lucide-react'
import { useData } from '../context/DataContext'
import { QRCodeCanvas } from 'qrcode.react'
import { useTranslation } from 'react-i18next'
import { trackPageView, trackSession } from '../utils/analytics'
import { apiUrl } from '../utils/api'

const Give = () => {
  const { addDonation } = useData()
  const { t } = useTranslation()

  useEffect(() => {
    trackPageView('/give')
    trackSession()
  }, [])
  const [amount, setAmount] = useState('')
  const [selectedAmount, setSelectedAmount] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [donationType, setDonationType] = useState('one-time')
  const [paymentMethod, setPaymentMethod] = useState('bank')
  const [transferReference, setTransferReference] = useState('')
  const [copiedField, setCopiedField] = useState('')
  const [donorInfo, setDonorInfo] = useState({
    name: '',
    email: ''
  })
  const [showQRCode, setShowQRCode] = useState(false)
  const [qrPaymentMethod, setQrPaymentMethod] = useState('mobile')
  const [submitState, setSubmitState] = useState({ type: 'idle', message: '' })
  const [givingSettings, setGivingSettings] = useState({
    bankAccounts: [
      {
        id: 'bank-1',
        enabled: true,
        accountName: 'Heavenlife Network International',
        bankName: 'CRDB BANK',
        accountNumber: '1002 4456 7788',
        branch: 'Chanika Branch',
        currency: 'USD',
        icon: ''
      }
    ],
    mobileMoney: [
      {
        id: 'mobile-1',
        enabled: true,
        provider: 'M Pesa',
        phoneNumber: '+255748 232 086',
        accountName: 'Heavenlife Network International',
        referenceHint: 'Use your name and donation amount',
        icon: ''
      }
    ],
    qrCodes: []
  })

  useEffect(() => {
    const loadGivingSettings = async () => {
      try {
        const response = await fetch(apiUrl('/api/giving/settings'))
        if (response.ok) {
          const data = await response.json()
          setGivingSettings({
            bankAccounts: Array.isArray(data.bankAccounts) ? data.bankAccounts : [],
            mobileMoney: Array.isArray(data.mobileMoney) ? data.mobileMoney : [],
            qrCodes: Array.isArray(data.qrCodes) ? data.qrCodes : []
          })
        }
      } catch (error) {
        console.error('Error loading giving settings:', error)
      }
    }
    loadGivingSettings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bankAccounts = (givingSettings.bankAccounts || []).filter(
    (a) => a.enabled !== false && (a.accountNumber || a.bankName)
  )
  const mobileProviders = (givingSettings.mobileMoney || []).filter(
    (p) => p.enabled !== false && (p.phoneNumber || p.provider)
  )

  // Generate QR code data based on payment method and amount
  const getQRCodeData = () => {
    const paymentInfo = {
      recipient: 'heavenlife-network',
      amount: amount || '0',
      currency,
      type: donationType,
      method: qrPaymentMethod
    }
    return JSON.stringify(paymentInfo)
  }

  const presetAmounts = currency === 'TZS'
    ? ['50000', '100000', '250000', '500000', '1000000', '5000000']
    : ['25', '50', '100', '250', '500', '1000']

  const formatAmount = (value) => {
    const num = parseFloat(value)
    if (Number.isNaN(num)) return '0'
    return currency === 'TZS' ? Math.round(num).toLocaleString('en-US') : num.toLocaleString('en-US')
  }

  const handleAmountSelect = (value) => {
    setSelectedAmount(value)
    setAmount(value)
  }

  const handleCopy = async (text, fieldKey) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setCopiedField(fieldKey)
        window.setTimeout(() => setCopiedField(''), 1500)
      }
    } catch (error) {
      console.error('Unable to copy payment details', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const parsedAmount = parseFloat(amount)

    if (!parsedAmount || parsedAmount <= 0) {
      setSubmitState({ type: 'error', message: t('give.invalidAmount') })
      return
    }

    setSubmitState({ type: 'loading', message: t('give.preparingPayment') })

    try {
      const response = await fetch(apiUrl('/api/donations/create-payment'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parsedAmount,
          currency,
          donorInfo,
          donationType,
          paymentMethod,
          transferReference: transferReference || `GIVE-${Date.now()}`
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || t('give.paymentError'))
      }

      addDonation({
        donor: donorInfo.name || 'Anonymous',
        email: donorInfo.email || 'anonymous@email.com',
        amount: parsedAmount,
        currency,
        type: donationType,
        paymentMethod: paymentMethod === 'bank' ? 'Bank Transfer' : 'Mobile Money',
        transferMethod: paymentMethod,
        transferReference: data.donation?.transferReference || transferReference || `GIVE-${Date.now()}`,
        status: data.paymentUrl ? 'processing' : 'pending'
      })

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl
        return
      }

      setSubmitState({
        type: 'success',
        message: t('give.thankYouTransfer', { amount: `${currency} ${formatAmount(parsedAmount)}` })
      })
      setAmount('')
      setSelectedAmount('')
      setTransferReference('')
      setDonorInfo({ name: '', email: '' })
    } catch (error) {
      setSubmitState({ type: 'error', message: error.message || t('give.paymentError') })
    }
  }

  return (
    <div className="min-h-screen py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <Heart className="h-16 w-16 text-heaven-gold" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">{t('give.title')}</h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {t('give.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Donation Form */}
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
            <h2 className="text-2xl font-bold text-white mb-6">{t('give.makeDonation')}</h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Donation Type */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">{t('give.donationType')}</label>
                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setDonationType('one-time')}
                    className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                      donationType === 'one-time'
                        ? 'bg-gradient-gold text-heaven-dark'
                        : 'bg-white/10 text-gray-300 hover:bg-white/20'
                    }`}
                  >
                    {t('give.oneTime')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonationType('recurring')}
                    className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                      donationType === 'recurring'
                        ? 'bg-gradient-gold text-heaven-dark'
                        : 'bg-white/10 text-gray-300 hover:bg-white/20'
                    }`}
                  >
                    {t('give.monthly')}
                  </button>
                </div>
              </div>

              {/* Amount Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">{t('give.selectAmount')}</label>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {['USD', 'TZS'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => { setCurrency(code); setAmount(''); setSelectedAmount('') }}
                      className={`py-3 px-4 rounded-lg font-semibold transition-all border ${
                        currency === code
                          ? 'bg-gradient-gold text-heaven-dark border-heaven-gold'
                          : 'bg-white/10 text-gray-300 hover:bg-white/20 border-transparent'
                      }`}
                    >
                      {code === 'USD' ? 'USD ($)' : 'TZS (TSh)'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {presetAmounts.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAmountSelect(preset)}
                      className={`py-3 px-4 rounded-lg font-medium transition-all ${
                        selectedAmount === preset
                          ? 'bg-gradient-gold text-heaven-dark'
                          : 'bg-white/10 text-gray-300 hover:bg-white/20'
                      }`}
                    >
                      {currency} {formatAmount(preset)}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">{currency === 'TZS' ? 'TSh' : '$'}</span>
                  <input
                    type="number"
                    min="0"
                    step={currency === 'TZS' ? '1000' : '0.01'}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={currency === 'TZS' ? 'e.g. 100000' : t('give.customAmount')}
                    className="w-full pl-12 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  />
                </div>
              </div>

              {/* Direct Transfer Method */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">{t('give.directTransferMethod')}</label>
                <div className="space-y-3">
                  {bankAccounts.length > 0 && (
                  <div className={`rounded-lg border p-4 transition-all ${paymentMethod === 'bank' ? 'border-heaven-gold bg-heaven-gold/10' : 'border-white/10 bg-white/5'}`}>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bank')}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <ShieldCheck className="h-5 w-5 text-heaven-gold" />
                          <div>
                            <p className="font-semibold text-white">{t('give.bankTransfer')}</p>
                            <p className="text-sm text-gray-400">{t('give.bankTransferDesc')}</p>
                          </div>
                        </div>
                        <span className="text-xs text-heaven-gold">{t('give.recommended')}</span>
                      </div>
                    </button>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {bankAccounts.map((account) => (
                        <div key={account.id} className="rounded-lg bg-white/5 p-3 space-y-1 text-sm text-gray-300">
                          <div className="flex items-center space-x-2">
                            {account.icon ? (
                              <img
                                src={account.icon.startsWith('data:') ? account.icon : apiUrl(account.icon)}
                                alt={account.bankName || 'Bank'}
                                className="w-6 h-6 object-contain bg-white rounded p-0.5"
                              />
                            ) : (
                              <ShieldCheck className="h-4 w-4 text-heaven-gold" />
                            )}
                            <p className="font-semibold text-white">{account.bankName}</p>
                          </div>
                          {account.accountNumber && <p><span className="text-gray-400">{t('give.accountNumber')}:</span> {account.accountNumber}</p>}
                          {account.accountName && <p><span className="text-gray-400">{t('give.accountName')}:</span> {account.accountName}</p>}
                          {account.branch && <p><span className="text-gray-400">{t('give.branch')}:</span> {account.branch}</p>}
                          {account.currency && <p><span className="text-gray-400">{t('give.currency')}:</span> {account.currency}</p>}
                          <button
                            type="button"
                            onClick={() => handleCopy(`${account.accountName}\n${account.bankName}\n${account.accountNumber}`, `bank-${account.id}`)}
                            className="mt-2 inline-flex items-center space-x-2 rounded-lg border border-heaven-gold/30 px-3 py-1.5 text-xs text-heaven-gold hover:bg-heaven-gold/10"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedField === `bank-${account.id}` ? t('give.copied') : t('give.copyDetails', { name: account.bankName || t('give.bankTransfer') })}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  )}

                  {mobileProviders.length > 0 && (
                  <div className={`rounded-lg border p-4 transition-all ${paymentMethod === 'mobile' ? 'border-heaven-gold bg-heaven-gold/10' : 'border-white/10 bg-white/5'}`}>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('mobile')}
                      className="w-full text-left"
                    >
                      <div className="flex items-center space-x-3">
                        <Smartphone className="h-5 w-5 text-heaven-gold" />
                        <div>
                          <p className="font-semibold text-white">{t('give.mobileMoneyTitle')}</p>
                          <p className="text-sm text-gray-400">{t('give.mobileMoneyDesc')}</p>
                        </div>
                      </div>
                    </button>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {mobileProviders.map((provider) => (
                        <div key={provider.id} className="rounded-lg bg-white/5 p-3 space-y-1 text-sm text-gray-300">
                          <div className="flex items-center space-x-2">
                            {provider.icon ? (
                              <img
                                src={provider.icon.startsWith('data:') ? provider.icon : apiUrl(provider.icon)}
                                alt={provider.provider || 'Provider'}
                                className="w-6 h-6 object-contain bg-white rounded p-0.5"
                              />
                            ) : (
                              <Smartphone className="h-4 w-4 text-heaven-gold" />
                            )}
                            <p className="font-semibold text-white">{provider.provider}</p>
                          </div>
                          {provider.phoneNumber && <p><span className="text-gray-400">{t('give.phone')}:</span> {provider.phoneNumber}</p>}
                          {provider.accountName && <p><span className="text-gray-400">{t('give.accountName')}:</span> {provider.accountName}</p>}
                          {provider.referenceHint && <p><span className="text-gray-400">{t('give.reference')}:</span> {provider.referenceHint}</p>}
                          <button
                            type="button"
                            onClick={() => handleCopy(`${provider.provider}\n${provider.phoneNumber}`, `mobile-${provider.id}`)}
                            className="mt-2 inline-flex items-center space-x-2 rounded-lg border border-heaven-gold/30 px-3 py-1.5 text-xs text-heaven-gold hover:bg-heaven-gold/10"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedField === `mobile-${provider.id}` ? t('give.copied') : t('give.copyDetails', { name: provider.provider || t('give.mobileMoneyTitle') })}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  )}
                </div>
              </div>

              {/* QR Codes — admin-managed when configured */}
              {givingSettings.qrCodes.length > 0 ? (
                <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20">
                  <h3 className="text-lg font-bold text-white mb-4 text-center">{t('give.scanToGive')}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {givingSettings.qrCodes.map((qr) => {
                      const content = (
                        <div className="flex flex-col items-center">
                          <div className="bg-white p-2 rounded-lg w-full">
                            <img
                              src={qr.image?.startsWith('data:') ? qr.image : apiUrl(qr.image)}
                              alt={qr.label || 'QR code'}
                              className="w-full aspect-square object-contain"
                            />
                          </div>
                          {qr.label && <p className="text-gray-300 text-sm mt-2 text-center">{qr.label}</p>}
                        </div>
                      )
                      return qr.link ? (
                        <a key={qr.id} href={qr.link} target="_blank" rel="noopener noreferrer" className="hover:opacity-90 transition-opacity">
                          {content}
                        </a>
                      ) : (
                        <div key={qr.id}>{content}</div>
                      )
                    })}
                  </div>
                </div>
              ) : (
              <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20">
                <button
                  type="button"
                  onClick={() => setShowQRCode(!showQRCode)}
                  className="flex items-center justify-center space-x-2 w-full py-3 bg-white/10 text-heaven-gold rounded-lg hover:bg-white/20 transition-all"
                >
                  <QrCode className="h-5 w-5" />
                  <span>{showQRCode ? t('give.hideQR') : t('give.showQR')}</span>
                </button>

                {showQRCode && (
                  <div className="mt-4 space-y-4">
                    <div className="flex justify-center bg-white p-4 rounded-lg">
                      <QRCodeCanvas
                        value={getQRCodeData()}
                        size={200}
                        level="H"
                        includeMargin={true}
                      />
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-gray-300 text-sm">
                        {t('give.scanQR', { amount: amount || '0' })}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {t('give.qrSupports')}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setQrPaymentMethod('mobile')}
                        className={`py-2 px-3 rounded-lg text-sm transition-all ${
                          qrPaymentMethod === 'mobile'
                            ? 'bg-gradient-gold text-heaven-dark'
                            : 'bg-white/10 text-gray-300'
                        }`}
                      >
                        {t('give.mobileApp')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrPaymentMethod('crypto')}
                        className={`py-2 px-3 rounded-lg text-sm transition-all ${
                          qrPaymentMethod === 'crypto'
                            ? 'bg-gradient-gold text-heaven-dark'
                            : 'bg-white/10 text-gray-300'
                        }`}
                      >
                        {t('give.crypto')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Personal Info */}
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder={t('give.fullName')}
                  value={donorInfo.name}
                  onChange={(e) => setDonorInfo({...donorInfo, name: e.target.value})}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
                <input
                  type="email"
                  placeholder={t('give.emailAddress')}
                  value={donorInfo.email}
                  onChange={(e) => setDonorInfo({...donorInfo, email: e.target.value})}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
                <input
                  type="text"
                  placeholder={t('give.transferReference')}
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                />
              </div>

              {submitState.message && (
                <div className={`rounded-lg border px-4 py-3 text-sm ${submitState.type === 'error' ? 'border-red-500/40 bg-red-500/10 text-red-200' : 'border-heaven-gold/30 bg-heaven-gold/10 text-heaven-gold'}`}>
                  {submitState.message}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-4 bg-gradient-gold text-heaven-dark font-bold rounded-lg hover:opacity-90 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-70"
                disabled={submitState.type === 'loading'}
              >
                {submitState.type === 'loading' ? t('give.preparingPayment') : t('give.donate', { amount: `${currency} ${formatAmount(amount || '0')}` })}
              </button>
            </form>
          </div>

          {/* Donation Info */}
          <div className="space-y-6">
            {/* Where Your Giving Goes */}
            <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('give.whereGivingGoes')}</h3>
              <ul className="space-y-3 text-gray-300">
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('give.whereGivingGoes1')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('give.whereGivingGoes2')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('give.whereGivingGoes3')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('give.whereGivingGoes4')}</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-heaven-gold rounded-full mt-2 flex-shrink-0"></div>
                  <span>{t('give.whereGivingGoes5')}</span>
                </li>
              </ul>
            </div>

            {/* Security & Trust */}
            <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('give.giftSecure')}</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <ShieldCheck className="h-6 w-6 text-heaven-gold" />
                  <span className="text-gray-300">{t('give.secure1')}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <ShieldCheck className="h-6 w-6 text-heaven-gold" />
                  <span className="text-gray-300">{t('give.secure2')}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <ShieldCheck className="h-6 w-6 text-heaven-gold" />
                  <span className="text-gray-300">{t('give.secure3')}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <ShieldCheck className="h-6 w-6 text-heaven-gold" />
                  <span className="text-gray-300">{t('give.secure4')}</span>
                </div>
              </div>
            </div>

            {/* Other Ways to Give */}
            <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20">
              <h3 className="text-xl font-bold text-white mb-4">{t('give.otherWays')}</h3>
              <div className="space-y-3 text-gray-300">
                <p><strong className="text-heaven-gold">{t('give.bankTransferInfo')}</strong></p>
                <p><strong className="text-heaven-gold">{t('give.checkInfo')}</strong></p>
                <p><strong className="text-heaven-gold">{t('give.stockInfo')}</strong></p>
                <p><strong className="text-heaven-gold">{t('give.legacyInfo')}</strong></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Give
