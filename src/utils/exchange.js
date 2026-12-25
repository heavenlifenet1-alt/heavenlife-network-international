import { useState, useEffect } from 'react'
import { apiUrl } from './api'

// Fetches the live USD->TZS rate (server-cached, 1h) with the admin-configured
// rate as fallback. Returns { rate, source } — use toTZS() to convert amounts.
export const useExchangeRate = () => {
  const [state, setState] = useState({ rate: 2600, source: 'fallback' })

  useEffect(() => {
    let cancelled = false
    fetch(apiUrl('/api/exchange-rate'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && Number(data.rate) > 0) {
          setState({ rate: Number(data.rate), source: data.source || 'fallback' })
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  return state
}

// Donations without a currency field are legacy USD records.
export const toTZS = (amount, currency, rate = 2600) =>
  (currency === 'TZS' ? Number(amount) || 0 : (Number(amount) || 0) * rate)

export const formatTZS = (value) => `TZS ${Math.round(value).toLocaleString('en-US')}`
