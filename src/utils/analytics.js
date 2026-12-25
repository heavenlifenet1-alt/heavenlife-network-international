import { apiUrl } from './api'

// Generate or retrieve session ID
const getSessionId = () => {
  let sessionId = localStorage.getItem('analytics_session_id')
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    localStorage.setItem('analytics_session_id', sessionId)
  }
  return sessionId
}

// Get geolocation data (IP-based) - cached per session, with fallback providers
let geoPromise = null
const getGeolocation = () => {
  if (!geoPromise) {
    geoPromise = (async () => {
      const unknown = { country: 'Unknown', region: 'Unknown', continent: 'Unknown' }
      try {
        const response = await fetch('https://ipapi.co/json/')
        const data = await response.json()
        if (data && data.country_name) {
          return {
            country: data.country_name,
            region: data.region || 'Unknown',
            continent: data.continent_code || 'Unknown'
          }
        }
      } catch (error) {
        console.error('ipapi.co geolocation failed:', error)
      }
      try {
        const response = await fetch('https://ipwho.is/')
        const data = await response.json()
        if (data && data.success !== false && data.country) {
          return {
            country: data.country,
            region: data.region || 'Unknown',
            continent: data.continent_code || 'Unknown'
          }
        }
      } catch (error) {
        console.error('ipwho.is geolocation failed:', error)
      }
      return unknown
    })()
  }
  return geoPromise
}

// Capture UTM parameters + search query from the landing URL once per session.
// Social apps often strip the referrer, so utm_source is the reliable signal.
const getAttribution = () => {
  try {
    const cached = sessionStorage.getItem('analytics_attribution')
    if (cached) return JSON.parse(cached)

    const params = new URLSearchParams(window.location.search)
    const attribution = {
      utmSource: params.get('utm_source') || '',
      utmMedium: params.get('utm_medium') || '',
      utmCampaign: params.get('utm_campaign') || '',
      utmTerm: params.get('utm_term') || params.get('utm_keyword') || '',
      utmContent: params.get('utm_content') || '',
      searchQuery: params.get('q') || params.get('query') || params.get('keyword') || ''
    }
    const hasData = Object.values(attribution).some(Boolean)
    if (hasData) sessionStorage.setItem('analytics_attribution', JSON.stringify(attribution))
    return attribution
  } catch {
    return {}
  }
}

const postAnalytics = async (path, body) => {
  try {
    await fetch(apiUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })
  } catch (error) {
    console.error(`Error posting analytics to ${path}:`, error)
  }
}

// Dedup guard: React StrictMode double-invokes effects in dev, which would
// otherwise record every page view / session twice. Ignore repeats within 2s.
const recentlyTracked = (key, windowMs = 2000) => {
  try {
    const last = Number(sessionStorage.getItem(`analytics_${key}`) || 0)
    const now = Date.now()
    if (now - last < windowMs) return true
    sessionStorage.setItem(`analytics_${key}`, String(now))
    return false
  } catch {
    return false
  }
}

// Track page view
export const trackPageView = async (page) => {
  if (recentlyTracked(`pv_${page}`)) return
  try {
    const sessionId = getSessionId()
    const geoData = await getGeolocation()

    await postAnalytics('/api/analytics/pageview', {
      page,
      sessionId,
      country: geoData.country,
      region: geoData.region,
      continent: geoData.continent,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      ...getAttribution(),
      landingPage: sessionStorage.getItem('analytics_landing_page') || page
    })
  } catch (error) {
    console.error('Error tracking page view:', error)
  }
}

// Track link click
export const trackLinkClick = async (link, page) => {
  try {
    const sessionId = getSessionId()
    const geoData = await getGeolocation()

    await postAnalytics('/api/analytics/linkclick', {
      link,
      page,
      sessionId,
      country: geoData.country
    })
  } catch (error) {
    console.error('Error tracking link click:', error)
  }
}

// Track user session
export const trackSession = async () => {
  if (recentlyTracked('session')) return
  try {
    const sessionId = getSessionId()
    const geoData = await getGeolocation()

    if (!sessionStorage.getItem('analytics_landing_page')) {
      sessionStorage.setItem('analytics_landing_page', window.location.pathname)
    }

    await postAnalytics('/api/analytics/session', {
      sessionId,
      country: geoData.country,
      region: geoData.region,
      continent: geoData.continent,
      userAgent: navigator.userAgent,
      ...getAttribution(),
      landingPage: sessionStorage.getItem('analytics_landing_page')
    })
  } catch (error) {
    console.error('Error tracking session:', error)
  }
}

// Track time spent on a page (in seconds)
export const trackTimeOnPage = async (page, durationSeconds) => {
  try {
    const sessionId = getSessionId()
    await postAnalytics('/api/analytics/time', {
      page,
      sessionId,
      duration: durationSeconds
    })
  } catch (error) {
    console.error('Error tracking time on page:', error)
  }
}

// Install a global click listener that records link clicks.
// Skips admin pages so internal management traffic doesn't pollute stats.
let linkTrackingInstalled = false
export const initLinkClickTracking = () => {
  if (linkTrackingInstalled || typeof window === 'undefined') return
  linkTrackingInstalled = true

  document.addEventListener('click', (event) => {
    if (window.location.pathname.startsWith('/admin')) return
    const anchor = event.target.closest('a[href]')
    if (!anchor) return
    const href = anchor.getAttribute('href')
    if (!href || href.startsWith('javascript:')) return
    trackLinkClick(href, window.location.pathname)
  }, true)
}

// Track a search term — internal site searches and utm_term landings.
// `source` distinguishes 'site-search' from 'url-param'.
const searchTermCache = new Map()
export const trackSearchTerm = async (term, page, source = 'site-search') => {
  const cleaned = String(term || '').trim().toLowerCase().slice(0, 100)
  if (cleaned.length < 2) return
  const key = `${source}:${cleaned}`
  const last = searchTermCache.get(key) || 0
  if (Date.now() - last < 30000) return // same term max once per 30s per tab
  searchTermCache.set(key, Date.now())

  try {
    const sessionId = getSessionId()
    await postAnalytics('/api/analytics/searchterm', {
      term: cleaned,
      sessionId,
      page: page || window.location.pathname,
      source
    })
  } catch (error) {
    console.error('Error tracking search term:', error)
  }
}

// Report a utm_term landing once per session as a search term
export const reportUtmSearchTerm = () => {
  try {
    const attribution = getAttribution()
    if (attribution.utmTerm && !sessionStorage.getItem('analytics_utm_term_reported')) {
      sessionStorage.setItem('analytics_utm_term_reported', '1')
      trackSearchTerm(attribution.utmTerm, window.location.pathname, 'url-param')
    }
    if (attribution.searchQuery && !sessionStorage.getItem('analytics_q_reported')) {
      sessionStorage.setItem('analytics_q_reported', '1')
      trackSearchTerm(attribution.searchQuery, window.location.pathname, 'url-param')
    }
  } catch {}
}

// Get analytics summary
export const getAnalyticsSummary = async () => {
  try {
    const response = await fetch(apiUrl('/api/analytics/summary'))
    return await response.json()
  } catch (error) {
    console.error('Error getting analytics summary:', error)
    return null
  }
}
