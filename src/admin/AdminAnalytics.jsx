import { useState, useEffect, useMemo } from 'react'
import { BarChart3, PieChart, Globe, Eye, MousePointerClick, Users, TrendingUp, Activity, Calendar, Download, Monitor, Smartphone, ExternalLink, Clock, Search, Share2, Trash2 } from 'lucide-react'
import { getAnalyticsSummary } from '../utils/analytics'
import { apiUrl } from '../utils/api'
import { BarChart, Bar, LineChart, Line, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts'
import WorldMap from '../components/WorldMap'

// ---- Period filter options shared by all analytics sections ----
const PERIOD_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'quarter', label: 'Quarterly' },
  { key: '6m', label: '6 Months' },
  { key: 'year', label: 'Annually' }
]

const PERIOD_DAYS = { today: 0, week: 7, month: 30, quarter: 91, '6m': 182, year: 365 }

const periodCutoff = (period) => {
  const now = new Date()
  if (period === 'today') {
    now.setHours(0, 0, 0, 0)
    return now.getTime()
  }
  return Date.now() - PERIOD_DAYS[period] * 86400000
}

const SKIP_GEO_COUNTRIES = ['Unknown', 'Testland', 'Localhost', '']

const timestampOf = (item) => new Date(item.timestamp || item.lastVisit).getTime()

const eventsSince = (events, cutoff) =>
  (events || []).filter((e) => timestampOf(e) >= cutoff)

const groupCount = (items, keyFn) => {
  const map = {}
  items.forEach((item) => {
    const key = keyFn(item) || 'Unknown'
    map[key] = (map[key] || 0) + 1
  })
  return Object.entries(map)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
}

// Build a geographicData-shaped object from filtered page views
const geoFromViews = (views) => {
  const geo = {}
  views.forEach((v) => {
    const country = v.country
    if (!country || SKIP_GEO_COUNTRIES.includes(country)) return
    if (!geo[country]) geo[country] = { views: 0, regions: {} }
    geo[country].views++
    const region = v.region
    if (region && region !== 'Unknown') {
      if (!geo[country].regions[region]) geo[country].regions[region] = { views: 0 }
      geo[country].regions[region].views++
    }
  })
  return geo
}

const topCountriesFromGeo = (geo, limit = 10) =>
  Object.entries(geo || {})
    .map(([country, data]) => ({ country, views: data.views || 0 }))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit)

const detectDevice = (ua = '') => {
  if (/ipad|tablet|playbook|silk/i.test(ua)) return 'tablet'
  if (/mobi|android|iphone|ipod|blackberry|opera mini|iemobile/i.test(ua)) return 'mobile'
  return 'desktop'
}

const detectBrowser = (ua = '') => {
  if (/edg/i.test(ua)) return 'Edge'
  if (/chrome|crios/i.test(ua)) return 'Chrome'
  if (/firefox|fxios/i.test(ua)) return 'Firefox'
  if (/safari/i.test(ua)) return 'Safari'
  return 'Other'
}

// Mirrors the server-side classifier: utm_source wins (social apps strip referrers)
const TRAFFIC_SOURCES = {
  facebook: 'Facebook', fb: 'Facebook', meta: 'Facebook',
  instagram: 'Instagram', ig: 'Instagram',
  whatsapp: 'WhatsApp', wa: 'WhatsApp',
  tiktok: 'TikTok', musical_ly: 'TikTok',
  youtube: 'YouTube', yt: 'YouTube',
  twitter: 'Twitter/X', x: 'Twitter/X', tw: 'Twitter/X',
  linkedin: 'LinkedIn', li: 'LinkedIn',
  telegram: 'Telegram', tg: 'Telegram',
  pinterest: 'Pinterest', pin: 'Pinterest',
  snapchat: 'Snapchat',
  reddit: 'Reddit',
  threads: 'Threads',
  bluesky: 'Bluesky', bsky: 'Bluesky',
  google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo',
  email: 'Email', newsletter: 'Email', mailchimp: 'Email',
  spotify: 'Spotify'
}

const SOCIAL_SOURCES = new Set(['Facebook', 'Instagram', 'WhatsApp', 'TikTok', 'YouTube', 'Twitter/X', 'LinkedIn', 'Telegram', 'Pinterest', 'Snapchat', 'Reddit', 'Threads', 'Bluesky'])

const classifySource = ({ referrer = '', utmSource = '' } = {}) => {
  const utm = String(utmSource || '').trim().toLowerCase()
  if (utm) return TRAFFIC_SOURCES[utm] || utm.charAt(0).toUpperCase() + utm.slice(1)

  const ref = String(referrer || '').trim().toLowerCase()
  if (!ref) return 'Direct'
  let host = ref
  try { host = new URL(ref).hostname.replace(/^www\./, '') } catch { /* keep raw */ }
  host = host.toLowerCase()
  if (!host || host === 'localhost' || host.startsWith('127.')) return 'Direct'

  const rules = [
    ['google', 'Google'], ['bing', 'Bing'], ['duckduckgo', 'DuckDuckGo'], ['yahoo', 'Yahoo'], ['baidu', 'Baidu'],
    ['facebook', 'Facebook'], ['fb.', 'Facebook'], ['fb.me', 'Facebook'], ['messenger', 'Facebook'],
    ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['wa.me', 'WhatsApp'], ['tiktok', 'TikTok'],
    ['youtube', 'YouTube'], ['youtu.be', 'YouTube'],
    ['twitter', 'Twitter/X'], ['x.com', 'Twitter/X'], ['t.co', 'Twitter/X'],
    ['linkedin', 'LinkedIn'], ['telegram', 'Telegram'], ['t.me', 'Telegram'],
    ['pinterest', 'Pinterest'], ['snapchat', 'Snapchat'], ['reddit', 'Reddit'],
    ['threads.', 'Threads'], ['threads.net', 'Threads'],
    ['bsky', 'Bluesky'], ['bluesky', 'Bluesky'], ['spotify', 'Spotify'],
    ['mail', 'Email'], ['gmail', 'Email'], ['outlook', 'Email']
  ]
  for (const [needle, name] of rules) {
    if (host.includes(needle)) return name
  }
  return host
}

const referrerSource = (referrer = '') => classifySource({ referrer })

// Time-window options for the Real-time Activity feed
const ACTIVITY_WINDOWS = [
  { key: '30m', label: '30 mins' },
  { key: '1h', label: '1 hour' },
  { key: '12h', label: '12 hrs' },
  { key: '24h', label: '24 hrs' }
]

const ACTIVITY_WINDOW_MS = { '30m': 30 * 60000, '1h': 3600000, '12h': 12 * 3600000, '24h': 24 * 3600000 }

const PeriodFilter = ({ value, onChange, options = PERIOD_OPTIONS }) => (
  <div className="flex flex-wrap gap-1">
    {options.map((option) => (
      <button
        key={option.key}
        onClick={() => onChange(option.key)}
        className={`px-2.5 py-1 rounded-lg text-xs transition-all whitespace-nowrap ${
          value === option.key
            ? 'bg-heaven-gold text-heaven-dark font-semibold'
            : 'bg-white/10 text-gray-400 hover:bg-white/20'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
)

const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null)
  const [rawAnalytics, setRawAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [geoChartType, setGeoChartType] = useState('bar')
  const [pageChartType, setPageChartType] = useState('bar')
  const [trendChartType, setTrendChartType] = useState('line')
  const [mapView, setMapView] = useState('map') // 'map' or 'list'
  const [lastUpdated, setLastUpdated] = useState(null)
  const [activityWindow, setActivityWindow] = useState('1h')
  // Independent period filter per analytics section
  const [periods, setPeriods] = useState({
    stats: 'month',
    links: 'month',
    map: 'month',
    geo: 'month',
    pages: 'month',
    table: 'month',
    trend: 'month',
    device: 'month',
    browser: 'month',
    referral: 'month',
    time: 'month',
    bounce: 'month',
    social: 'month',
    searchTerms: 'month'
  })
  const setPeriod = (section, value) => setPeriods((prev) => ({ ...prev, [section]: value }))

  const COLORS = ['#d4af37', '#764ba2', '#667eea', '#f093fb', '#4facfe', '#00f2fe', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4']

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const [summary, rawResponse] = await Promise.all([
        getAnalyticsSummary(),
        fetch(apiUrl('/api/analytics')).then((res) => (res.ok ? res.json() : null)).catch(() => null)
      ])
      setAnalytics(summary)
      setRawAnalytics(rawResponse)
      setLastUpdated(Date.now())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
    // Refresh real analytics data every 30 seconds
    const interval = setInterval(fetchAnalytics, 30000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- Real derived metrics ----
  const pageViews = useMemo(() => rawAnalytics?.pageViews || [], [rawAnalytics])
  const linkClicks = useMemo(() => rawAnalytics?.linkClicks || [], [rawAnalytics])
  const userSessions = useMemo(() => rawAnalytics?.userSessions || [], [rawAnalytics])
  const pageTimings = useMemo(() => rawAnalytics?.pageTimings || [], [rawAnalytics])
  const searchTerms = useMemo(() => rawAnalytics?.searchTerms || [], [rawAnalytics])

  // Filtered views per section period
  const viewsFor = (section) => eventsSince(pageViews, periodCutoff(periods[section]))
  const clicksFor = (section) => eventsSince(linkClicks, periodCutoff(periods[section]))
  const timingsFor = (section) => eventsSince(pageTimings, periodCutoff(periods[section]))
  const sessionsFor = (section) => eventsSince(userSessions, periodCutoff(periods[section]))

  // Page stats (views + unique visitors) for a given section period
  const pageStatsFor = (section) => {
    const map = {}
    viewsFor(section).forEach((v) => {
      if (!map[v.page]) map[v.page] = { page: v.page, views: 0, visitors: new Set() }
      map[v.page].views++
      if (v.sessionId) map[v.page].visitors.add(v.sessionId)
    })
    return Object.values(map)
      .map((p) => ({ page: p.page, views: p.views, uniqueVisitors: p.visitors.size }))
      .sort((a, b) => b.views - a.views)
  }

  // Average time on page per page for a given section period
  const avgTimeFor = (section) => {
    const map = {}
    timingsFor(section).forEach((t) => {
      if (!map[t.page]) map[t.page] = { total: 0, count: 0 }
      map[t.page].total += t.duration
      map[t.page].count++
    })
    return Object.entries(map)
      .map(([page, d]) => ({ page, seconds: Math.round((d.total / d.count) * 10) / 10 }))
      .sort((a, b) => b.seconds - a.seconds)
  }

  // Bounce rate for a given section period — based on distinct pages viewed per session
  const bounceFor = (section) => {
    const sessions = sessionsFor(section)
    if (sessions.length === 0) return { rate: 0, total: 0 }
    const cutoff = periodCutoff(periods[section])
    const pagesBySession = {}
    eventsSince(pageViews, cutoff).forEach((v) => {
      if (!pagesBySession[v.sessionId]) pagesBySession[v.sessionId] = new Set()
      pagesBySession[v.sessionId].add(v.page)
    })
    const bounced = sessions.filter((s) => (pagesBySession[s.sessionId]?.size || 0) <= 1).length
    return { rate: Math.round((bounced / sessions.length) * 100), total: sessions.length }
  }

  // Device / browser / referral breakdowns for a given section period
  const breakdownFor = (section) => {
    const views = viewsFor(section)
    const devices = { desktop: 0, mobile: 0, tablet: 0 }
    const browsers = {}
    const referrals = {}
    views.forEach((v) => {
      devices[detectDevice(v.userAgent)]++
      const browser = detectBrowser(v.userAgent)
      browsers[browser] = (browsers[browser] || 0) + 1
      const source = classifySource({ referrer: v.referrer, utmSource: v.utmSource })
      referrals[source] = (referrals[source] || 0) + 1
    })
    return {
      devices,
      browsers: Object.entries(browsers).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      referrals: Object.entries(referrals).map(([source, visitors]) => ({ source, visitors })).sort((a, b) => b.visitors - a.visitors)
    }
  }

  // Per-section datasets (recomputed when raw data or a section's period changes)
  const mapGeoData = geoFromViews(viewsFor('map'))
  const mapCountries = topCountriesFromGeo(mapGeoData)
  const geoChartData = topCountriesFromGeo(geoFromViews(viewsFor('geo')))
  const pageChartData = pageStatsFor('pages').slice(0, 10)
  const tablePageStats = pageStatsFor('table').slice(0, 10)
  const deviceData = breakdownFor('device').devices
  const browserData = breakdownFor('browser').browsers
  const referralData = breakdownFor('referral').referrals.slice(0, 8)
  const avgTimeData = avgTimeFor('time')
  const bounceStats = bounceFor('bounce')

  // Social media engagement: unique visitors + views per platform.
  // Link clicks are attributed back to a platform via the session's utm/referrer.
  const socialData = useMemo(() => {
    const cutoff = periodCutoff(periods.social)
    const sessionSource = {}
    userSessions.forEach((s) => {
      sessionSource[s.sessionId] = classifySource({ referrer: '', utmSource: s.utmSource })
    })
    const map = {}
    eventsSince(pageViews, cutoff).forEach((v) => {
      const source = classifySource({ referrer: v.referrer, utmSource: v.utmSource })
      if (!SOCIAL_SOURCES.has(source)) return
      if (!map[source]) map[source] = { source, visitors: new Set(), views: 0, clicks: 0 }
      map[source].visitors.add(v.sessionId)
      map[source].views++
    })
    eventsSince(linkClicks, cutoff).forEach((c) => {
      const source = sessionSource[c.sessionId]
      if (source && SOCIAL_SOURCES.has(source) && map[source]) {
        map[source].clicks++
      }
    })
    return Object.values(map)
      .map((s) => ({ source: s.source, visitors: s.visitors.size, views: s.views, clicks: s.clicks }))
      .sort((a, b) => b.visitors - a.visitors || b.views - a.views)
  }, [pageViews, linkClicks, userSessions, periods.social])

  // Top search terms: internal site searches + utm_term/q landings
  const searchTermData = useMemo(() => {
    const cutoff = periodCutoff(periods.searchTerms)
    const map = {}
    eventsSince(searchTerms, cutoff).forEach((s) => {
      const key = s.term
      if (!map[key]) map[key] = { term: key, searches: 0, visitors: new Set(), sources: {} }
      map[key].searches++
      map[key].visitors.add(s.sessionId)
      const src = s.source === 'url-param' ? 'Campaign link' : 'Site search'
      map[key].sources[src] = (map[key].sources[src] || 0) + 1
    })
    return Object.values(map)
      .map((s) => ({
        term: s.term,
        searches: s.searches,
        visitors: s.visitors.size,
        sources: Object.entries(s.sources).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
      }))
      .sort((a, b) => b.searches - a.searches || b.visitors - a.visitors)
      .slice(0, 15)
  }, [searchTerms, periods.searchTerms])

  // Visitors whose session was seen in the last 5 minutes
  const liveVisitors = useMemo(() => {
    const cutoff = Date.now() - 5 * 60 * 1000
    return userSessions.filter((s) => new Date(s.lastVisit).getTime() >= cutoff).length
  }, [userSessions])

  // Real activity feed for the selected time window, newest first
  const recentActivity = useMemo(() => {
    const cutoff = Date.now() - ACTIVITY_WINDOW_MS[activityWindow]
    const events = [
      ...eventsSince(pageViews, cutoff).map((v) => ({ type: 'page_view', page: v.page, country: v.country, timestamp: v.timestamp })),
      ...eventsSince(linkClicks, cutoff).map((c) => ({ type: 'click', link: c.link, page: c.page, country: c.country, timestamp: c.timestamp }))
    ]
    return events
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8)
  }, [pageViews, linkClicks, activityWindow])

  const timeAgo = (timestamp) => {
    const diff = Date.now() - new Date(timestamp).getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    const days = Math.floor(hours / 24)
    return `${days} day${days > 1 ? 's' : ''} ago`
  }

  // Traffic trend grouped by day (or week for long ranges) for the selected period
  const trendData = useMemo(() => {
    const days = PERIOD_DAYS[periods.trend] || 30
    const spanDays = periods.trend === 'today' ? 1 : days
    const useWeeks = spanDays > 92
    const bucketMs = useWeeks ? 7 * 86400000 : 86400000
    const bucketCount = Math.ceil(spanDays / (useWeeks ? 7 : 1))

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(today)
    start.setDate(start.getDate() - (spanDays - 1))

    const bucketStart = (date) => {
      const d = new Date(date)
      d.setHours(0, 0, 0, 0)
      if (useWeeks) {
        // Align to Monday
        const dow = (d.getDay() + 6) % 7
        d.setDate(d.getDate() - dow)
      }
      return d.getTime()
    }

    const counts = {}
    viewsFor('trend').forEach((view) => {
      const key = bucketStart(view.timestamp)
      if (key >= bucketStart(start) && key <= today.getTime()) {
        counts[key] = (counts[key] || 0) + 1
      }
    })

    return Array.from({ length: bucketCount }, (_, i) => {
      const date = new Date(start)
      date.setDate(date.getDate() + i * (useWeeks ? 7 : 1))
      const key = bucketStart(date)
      return {
        date: date.toLocaleDateString('en-US', useWeeks ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' }),
        views: counts[key] || 0
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageViews, periods.trend])

  const pageViewsChange = useMemo(() => {
    const now = Date.now()
    const last7Start = now - 7 * 86400000
    const prev7Start = now - 14 * 86400000
    let current = 0
    let previous = 0
    pageViews.forEach((v) => {
      const t = new Date(v.timestamp).getTime()
      if (t >= last7Start) current++
      else if (t >= prev7Start) previous++
    })
    return { current, previous }
  }, [pageViews])

  const linkClicksChange = useMemo(() => {
    const now = Date.now()
    const last7Start = now - 7 * 86400000
    const prev7Start = now - 14 * 86400000
    let current = 0
    let previous = 0
    linkClicks.forEach((c) => {
      const t = new Date(c.timestamp).getTime()
      if (t >= last7Start) current++
      else if (t >= prev7Start) previous++
    })
    return { current, previous }
  }, [linkClicks])

  const uniquePagesChange = useMemo(() => {
    const now = Date.now()
    const last7Start = now - 7 * 86400000
    const prev7Start = now - 14 * 86400000
    const currentPages = new Set()
    const previousPages = new Set()
    pageViews.forEach((v) => {
      const t = new Date(v.timestamp).getTime()
      if (t >= last7Start) currentPages.add(v.page)
      else if (t >= prev7Start) previousPages.add(v.page)
    })
    return { current: currentPages.size, previous: previousPages.size }
  }, [pageViews])

  const TrendBadge = ({ current, previous }) => {
    if (current === 0 && previous === 0) return null
    if (previous === 0) {
      return (
        <span className="text-green-400 text-sm font-semibold flex items-center">
          <TrendingUp className="h-4 w-4 mr-1" />
          New
        </span>
      )
    }
    const pct = Math.round(((current - previous) / previous) * 100)
    const isUp = pct >= 0
    return (
      <span className={`${isUp ? 'text-green-400' : 'text-red-400'} text-sm font-semibold flex items-center`}>
        <TrendingUp className={`h-4 w-4 mr-1 ${isUp ? '' : 'rotate-180'}`} />
        {isUp ? '+' : ''}{pct}%
      </span>
    )
  }

  const renderGeoChart = (data) => {
    if (!data?.length) {
      return <p className="text-gray-400 text-center py-8">No geographic data for this period</p>
    }

    if (geoChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="country" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Bar dataKey="views" fill="url(#geoGradient)" radius={[8, 8, 0, 0]} />
            <defs>
              <linearGradient id="geoGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#764ba2" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      )
    } else if (geoChartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <RechartsPieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ country, views }) => `${country}: ${views}`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="views"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      )
    }
  }

  const renderPageChart = (data) => {
    if (!data?.length) {
      return <p className="text-gray-400 text-center py-8">No page data for this period</p>
    }

    const chartData = data.map((item) => ({
      page: item.page.replace('/', '').replace('-', ' ') || 'Home',
      views: item.views
    }))

    if (pageChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(118, 75, 162, 0.1)" />
            <XAxis dataKey="page" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Bar dataKey="views" fill="url(#pageGradient)" radius={[8, 8, 0, 0]} />
            <defs>
              <linearGradient id="pageGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#764ba2" />
                <stop offset="100%" stopColor="#667eea" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      )
    } else if (pageChartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <RechartsPieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ page, views }) => `${page}: ${views}`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="views"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      )
    }
  }

  const renderTrendChart = () => {
    const data = trendData

    if (trendChartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="date" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Legend />
            <Line type="monotone" dataKey="views" stroke="#d4af37" strokeWidth={2} dot={{ fill: '#d4af37' }} />
          </LineChart>
        </ResponsiveContainer>
      )
    } else if (trendChartType === 'area') {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="date" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Legend />
            <Area type="monotone" dataKey="views" stroke="#d4af37" fill="url(#viewsGradient)" />
            <defs>
              <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#d4af37" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#d4af37" stopOpacity={0} />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading analytics data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Website Analytics</h1>
          <p className="text-gray-400">Track visitor behavior and engagement across your ministry website.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={async () => {
              if (!confirm('Reset ALL analytics data? This clears page views, sessions, clicks, timings, search terms and referral sources permanently.')) return
              try {
                await fetch(apiUrl('/api/analytics/reset'), { method: 'POST' })
                await fetchAnalytics()
              } catch (error) {
                console.error('Failed to reset analytics:', error)
              }
            }}
            className="flex items-center space-x-2 px-6 py-3 bg-red-500/20 text-red-400 border border-red-500/40 font-semibold rounded-lg hover:bg-red-500/30 transition-all"
          >
            <Trash2 className="h-5 w-5" />
            <span>Reset Data</span>
          </button>
          <button
            onClick={fetchAnalytics}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
          >
            <Activity className="h-5 w-5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="flex justify-end">
        <PeriodFilter value={periods.stats} onChange={(v) => setPeriod('stats', v)} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 -mt-4">
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <Users className="h-6 w-6 text-heaven-dark" />
            </div>
            <span className="text-green-400 text-sm font-semibold">Live</span>
          </div>
          <h3 className="text-2xl font-bold text-white">{liveVisitors}</h3>
          <p className="text-gray-400 text-sm">Live Visitors (active in last 5 min)</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <Eye className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge current={pageViewsChange.current} previous={pageViewsChange.previous} />
          </div>
          <h3 className="text-2xl font-bold text-white">{viewsFor('stats').length}</h3>
          <p className="text-gray-400 text-sm">Total Page Views</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge current={uniquePagesChange.current} previous={uniquePagesChange.previous} />
          </div>
          <h3 className="text-2xl font-bold text-white">{new Set(viewsFor('stats').map((v) => v.page)).size}</h3>
          <p className="text-gray-400 text-sm">Unique Pages Viewed</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <MousePointerClick className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge current={linkClicksChange.current} previous={linkClicksChange.previous} />
          </div>
          <h3 className="text-2xl font-bold text-white">{clicksFor('stats').length}</h3>
          <p className="text-gray-400 text-sm">Link Clicks</p>
        </div>
      </div>

      {/* Real-time Activity and Most Clicked Links Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-time Activity Feed */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Activity className="h-5 w-5 mr-2 text-heaven-gold" />
              Real-time Activity
            </h2>
            <PeriodFilter value={activityWindow} onChange={setActivityWindow} options={ACTIVITY_WINDOWS} />
          </div>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.type === 'page_view' ? 'bg-green-400' : 'bg-blue-400'
                    }`} />
                    <div>
                      <p className="text-white text-sm">
                        {activity.type === 'page_view' && `Viewed ${activity.page}`}
                        {activity.type === 'click' && `Clicked ${activity.link}`}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {timeAgo(activity.timestamp)}{activity.country && activity.country !== 'Unknown' ? ` · ${activity.country}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-center py-8">No recent activity</p>
            )}
          </div>
        </div>

        {/* Most Clicked Links */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <MousePointerClick className="h-5 w-5 mr-2 text-heaven-gold" />
              Most Clicked Links
            </h2>
            <PeriodFilter value={periods.links} onChange={(v) => setPeriod('links', v)} />
          </div>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
            {groupCount(clicksFor('links'), (c) => c.link).length > 0 ? (
              groupCount(clicksFor('links'), (c) => c.link).slice(0, 10).map((item, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex-1">
                    <p className="text-white font-medium truncate">{item.key}</p>
                    <p className="text-gray-400 text-sm">Clicks: {item.count}</p>
                  </div>
                  <div className="ml-4">
                    <span className="text-heaven-gold font-semibold">#{index + 1}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-center py-8">No link clicks recorded yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Global Map */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <Globe className="h-5 w-5 mr-2 text-heaven-gold" />
            Global Viewer Distribution
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={() => setMapView('map')}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                mapView === 'map'
                  ? 'bg-heaven-gold text-heaven-dark font-semibold'
                  : 'bg-white/10 text-gray-400 hover:bg-white/20'
              }`}
            >
              Map View
            </button>
            <button
              onClick={() => setMapView('list')}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                mapView === 'list'
                  ? 'bg-heaven-gold text-heaven-dark font-semibold'
                  : 'bg-white/10 text-gray-400 hover:bg-white/20'
              }`}
            >
              List View
            </button>
            <PeriodFilter value={periods.map} onChange={(v) => setPeriod('map', v)} />
          </div>
        </div>
        {lastUpdated && (
          <p className="text-xs text-gray-500 mb-3 -mt-2">
            Live data · updated {timeAgo(lastUpdated)}
          </p>
        )}
        {mapView === 'map' ? (
          <WorldMap geographicData={mapGeoData} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-1">
            {mapCountries.length > 0 ? (
              mapCountries.map((country, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-heaven-gold font-semibold text-sm">#{index + 1}</span>
                    <div className="min-w-0">
                      <p className="text-white font-medium text-sm truncate">{country.country}</p>
                      <p className="text-gray-400 text-xs">Views: {country.views}</p>
                      {(() => {
                        const regions = mapGeoData[country.country]?.regions
                        if (!regions) return null
                        const topRegion = Object.entries(regions).sort((a, b) => b[1].views - a[1].views)[0]
                        return topRegion ? (
                          <p className="text-gray-500 text-xs truncate">Top: {topRegion[0]} ({topRegion[1].views})</p>
                        ) : null
                      })()}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-gold"
                        style={{ 
                          width: `${Math.min((country.views / (mapCountries[0]?.views || 1)) * 100, 100)}%` 
                        }}
                      />
                    </div>
                    <span className="text-gray-400 text-xs w-10 text-right">
                      {Math.round((country.views / (mapCountries[0]?.views || 1)) * 100)}%
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-center py-8">No country data available</p>
            )}
          </div>
        )}
      </div>

      {/* Charts Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Geographic Distribution */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Globe className="h-5 w-5 mr-2 text-heaven-gold" />
              Geographic Distribution
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setGeoChartType('bar')}
                className={`p-2 rounded-lg transition-all ${
                  geoChartType === 'bar'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Bar Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setGeoChartType('pie')}
                className={`p-2 rounded-lg transition-all ${
                  geoChartType === 'pie'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Pie Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
              <PeriodFilter value={periods.geo} onChange={(v) => setPeriod('geo', v)} />
            </div>
          </div>
          {renderGeoChart(geoChartData)}
        </div>

        {/* Page Popularity */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Eye className="h-5 w-5 mr-2 text-heaven-gold" />
              Most Viewed Pages
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setPageChartType('bar')}
                className={`p-2 rounded-lg transition-all ${
                  pageChartType === 'bar'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Bar Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPageChartType('pie')}
                className={`p-2 rounded-lg transition-all ${
                  pageChartType === 'pie'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Pie Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
              <PeriodFilter value={periods.pages} onChange={(v) => setPeriod('pages', v)} />
            </div>
          </div>
          {renderPageChart(pageChartData)}
        </div>
      </div>

      {/* Page Details Table */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <BarChart3 className="h-5 w-5 mr-2 text-heaven-gold" />
            Page Performance Details
          </h2>
          <PeriodFilter value={periods.table} onChange={(v) => setPeriod('table', v)} />
        </div>
        <div className="overflow-auto max-h-[480px]">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Page</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Total Views</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Unique Visitors</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Engagement Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {tablePageStats.length > 0 ? tablePageStats.map((page, index) => {
                const engagementRate = page.uniqueVisitors > 0 
                  ? Math.round((page.views / page.uniqueVisitors) * 100) 
                  : 0
                return (
                  <tr key={index} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-white font-medium">{page.page}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-300">{page.views}</td>
                    <td className="px-6 py-4 text-gray-300">{page.uniqueVisitors}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        engagementRate > 150 
                          ? 'bg-green-500/20 text-green-400' 
                          : engagementRate > 100
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {engagementRate}%
                      </span>
                    </td>
                  </tr>
                )
              }) : (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-400">No page data for this period</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Traffic Trends */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <TrendingUp className="h-5 w-5 mr-2 text-heaven-gold" />
            Traffic Trends
          </h2>
          <div className="flex items-center space-x-4">
            <PeriodFilter value={periods.trend} onChange={(v) => setPeriod('trend', v)} />
            <div className="flex space-x-2">
              <button
                onClick={() => setTrendChartType('line')}
                className={`p-2 rounded-lg transition-all ${
                  trendChartType === 'line'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Line Chart"
              >
                <Activity className="h-4 w-4" />
              </button>
              <button
                onClick={() => setTrendChartType('area')}
                className={`p-2 rounded-lg transition-all ${
                  trendChartType === 'area'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Area Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        {renderTrendChart()}
      </div>

      {/* Device and Browser Breakdown Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Breakdown */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Monitor className="h-5 w-5 mr-2 text-heaven-gold" />
              Device Breakdown
            </h2>
            <PeriodFilter value={periods.device} onChange={(v) => setPeriod('device', v)} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/5 rounded-lg p-6 text-center">
              <Monitor className="h-12 w-12 mx-auto mb-3 text-heaven-gold" />
              <h3 className="text-2xl font-bold text-white mb-1">{deviceData.desktop}</h3>
              <p className="text-gray-400 text-sm">Desktop</p>
            </div>
            <div className="bg-white/5 rounded-lg p-6 text-center">
              <Smartphone className="h-12 w-12 mx-auto mb-3 text-heaven-gold" />
              <h3 className="text-2xl font-bold text-white mb-1">{deviceData.mobile}</h3>
              <p className="text-gray-400 text-sm">Mobile</p>
            </div>
            <div className="bg-white/5 rounded-lg p-6 text-center">
              <Activity className="h-12 w-12 mx-auto mb-3 text-heaven-gold" />
              <h3 className="text-2xl font-bold text-white mb-1">{deviceData.tablet}</h3>
              <p className="text-gray-400 text-sm">Tablet</p>
            </div>
          </div>
        </div>

        {/* Browser Breakdown */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Globe className="h-5 w-5 mr-2 text-heaven-gold" />
              Browser Breakdown
            </h2>
            <PeriodFilter value={periods.browser} onChange={(v) => setPeriod('browser', v)} />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <RechartsPieChart>
              <Pie
                data={browserData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={70}
                fill="#8884d8"
                dataKey="value"
              >
                {COLORS.map((color, index) => (
                  <Cell key={`cell-${index}`} fill={color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Export Analytics */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white mb-2 flex items-center">
              <Download className="h-5 w-5 mr-2 text-heaven-gold" />
              Export Analytics Data
            </h2>
            <p className="text-gray-400 text-sm">Download analytics data for further analysis</p>
          </div>
          <button
            onClick={() => {
              const dataStr = JSON.stringify(rawAnalytics || analytics, null, 2)
              const dataBlob = new Blob([dataStr], { type: 'application/json' })
              const url = URL.createObjectURL(dataBlob)
              const link = document.createElement('a')
              link.href = url
              link.download = `analytics-${new Date().toISOString().split('T')[0]}.json`
              link.click()
            }}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
          >
            <Download className="h-5 w-5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Referral Sources */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <ExternalLink className="h-5 w-5 mr-2 text-heaven-gold" />
            Referral Sources
          </h2>
          <PeriodFilter value={periods.referral} onChange={(v) => setPeriod('referral', v)} />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={referralData.length > 0 ? referralData : [{ source: 'No data', visitors: 0 }]}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="source" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Bar dataKey="visitors" fill="url(#referralGradient)" radius={[8, 8, 0, 0]} />
            <defs>
              <linearGradient id="referralGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00f2fe" />
                <stop offset="100%" stopColor="#4facfe" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* User Engagement Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Clock className="h-5 w-5 mr-2 text-heaven-gold" />
              Average Time on Page
            </h2>
            <PeriodFilter value={periods.time} onChange={(v) => setPeriod('time', v)} />
          </div>
          {avgTimeData.length > 0 ? (
            <div className="space-y-4">
              {avgTimeData.slice(0, 5).map((item) => (
                <div key={item.page} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-white text-sm">{item.page}</p>
                  </div>
                  <span className="text-heaven-gold text-sm font-semibold">
                    {item.seconds >= 60 ? `${Math.floor(item.seconds / 60)}m ${Math.round(item.seconds % 60)}s` : `${item.seconds}s`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">No time-on-page data for this period</p>
          )}
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-heaven-gold" />
              Bounce Rate
            </h2>
            <PeriodFilter value={periods.bounce} onChange={(v) => setPeriod('bounce', v)} />
          </div>
          {bounceStats.total > 0 ? (
            <div className="text-center py-4">
              <p className="text-5xl font-bold text-white mb-2">{bounceStats.rate}%</p>
              <p className="text-gray-400 text-sm mb-6">
                of {bounceStats.total} sessions viewed only one page
              </p>
              <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full bg-gradient-gold rounded-full"
                  style={{ width: `${bounceStats.rate}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">No session data for this period</p>
          )}
        </div>
      </div>

      {/* Search Terms Analysis */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <Search className="h-5 w-5 mr-2 text-heaven-gold" />
            Top Search Terms
          </h2>
          <PeriodFilter value={periods.searchTerms} onChange={(v) => setPeriod('searchTerms', v)} />
        </div>
        {searchTermData.length > 0 ? (
          <div className="max-h-[300px] overflow-y-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-heaven-gold/20">
                  <th className="pb-2 font-medium">Term</th>
                  <th className="pb-2 font-medium text-right">Searches</th>
                  <th className="pb-2 font-medium text-right">Visitors</th>
                  <th className="pb-2 font-medium text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {searchTermData.map((item) => (
                  <tr key={item.term} className="text-sm">
                    <td className="py-2.5 text-white font-medium">{item.term}</td>
                    <td className="py-2.5 text-right text-gray-300">{item.searches}</td>
                    <td className="py-2.5 text-right text-gray-300">{item.visitors}</td>
                    <td className="py-2.5 text-right">
                      {item.sources.map((s) => (
                        <span key={s.name} className="inline-block ml-1 px-2 py-0.5 bg-heaven-purple/20 text-heaven-purple rounded text-xs">
                          {s.name} {s.count}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-400 text-center py-8">
            No search terms recorded yet. Terms appear when visitors use the branch search or arrive via links with <code className="text-heaven-gold">utm_term</code>/<code className="text-heaven-gold">q</code> parameters.
          </p>
        )}
      </div>

      {/* Social Media Engagement */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <Share2 className="h-5 w-5 mr-2 text-heaven-gold" />
            Social Media Engagement
          </h2>
          <PeriodFilter value={periods.social} onChange={(v) => setPeriod('social', v)} />
        </div>
        {socialData.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="max-h-[300px] overflow-y-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-heaven-gold/20">
                    <th className="pb-2 font-medium">Platform</th>
                    <th className="pb-2 font-medium text-right">Visitors</th>
                    <th className="pb-2 font-medium text-right">Views</th>
                    <th className="pb-2 font-medium text-right">Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {socialData.map((item) => (
                    <tr key={item.source} className="text-sm">
                      <td className="py-2.5 text-white font-medium">{item.source}</td>
                      <td className="py-2.5 text-right text-gray-300">{item.visitors}</td>
                      <td className="py-2.5 text-right text-gray-300">{item.views}</td>
                      <td className="py-2.5 text-right text-gray-300">{item.clicks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={socialData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
                <XAxis type="number" stroke="#9ca3af" allowDecimals={false} />
                <YAxis type="category" dataKey="source" stroke="#9ca3af" width={90} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend />
                <Bar dataKey="visitors" name="Visitors" fill="#d4af37" radius={[0, 8, 8, 0]} />
                <Bar dataKey="views" name="Views" fill="#764ba2" radius={[0, 8, 8, 0]} />
                <Bar dataKey="clicks" name="Clicks" fill="#667eea" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-gray-400 text-center py-8">
            No social media traffic recorded yet. Visits from Facebook, Instagram, WhatsApp, TikTok etc. appear here — use <code className="text-heaven-gold">utm_source</code> links for the most accurate tracking.
          </p>
        )}
      </div>
    </div>
  )
}

export default AdminAnalytics
