import { useState, useEffect, useMemo } from 'react'

// Normalize a country name for comparison (lowercase, strip accents/punctuation)
const normalizeName = (name) =>
  (name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')

// Aliases for country names reported by IP geolocation that differ from GeoJSON names
const COUNTRY_ALIASES = {
  unitedstates: 'unitedstatesofamerica',
  usa: 'unitedstatesofamerica',
  uk: 'unitedkingdom',
  greatbritain: 'unitedkingdom',
  england: 'unitedkingdom',
  russia: 'russianfederation',
  southkorea: 'southkorea',
  northkorea: 'northkorea',
  vietnam: 'vietnam',
  laos: 'laos',
  iran: 'iran',
  syria: 'syrianarabrepublic',
  bolivia: 'bolivia',
  venezuela: 'venezuelabolivarianrepublic',
  tanzania: 'unitedrepublicoftanzania',
  moldova: 'moldovarepublicof',
  brunei: 'bruneidarussalam',
  czechrepublic: 'czechia',
  ivorcoast: 'cotedivoire',
  ivorycoast: 'cotedivoire',
  cotedivoire: 'cotedivoire',
  congodemocraticrepublicofthe: 'demrepcongo',
  democraticrepublicofthecongo: 'demrepcongo',
  republicofthecongo: 'congo',
  congobrazzaville: 'congo',
  congokinshasa: 'demrepcongo',
  saudiarabia: 'saudiarabia',
  unitedarabemirates: 'unitedarabemirates',
  uae: 'unitedarabemirates',
  myanmar: 'myanmar',
  burma: 'myanmar',
  easttimor: 'timorleste',
  swaziland: 'eswatini',
  macedonia: 'northmacedonia',
  palestine: 'palestinianterritory',
  westbank: 'palestinianterritory',
  gaza: 'palestinianterritory',
  turkey: 'turkey',
  turkiye: 'turkey',
  holland: 'netherlands',
  curacao: 'curacao',
  falklandislands: 'falklandislandsmalvinas',
  drcongo: 'demrepcongo',
  northcyprus: 'cyprus',
  somaliland: 'somalia',
  kosovo: 'kosovo',
  puertorico: 'puertorico',
  hongkong: 'hongkongsarchina',
  macau: 'macao',
}

const WorldMap = ({ geographicData }) => {
  const [hoveredCountry, setHoveredCountry] = useState(null)
  const [mapData, setMapData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  // Index GeoJSON features by normalized country name for fast lookup
  const geoIndex = useMemo(() => {
    const index = new Map()
    if (!mapData?.features) return index
    mapData.features.forEach((feature) => {
      const name = feature.properties.ADMIN || feature.properties.name || feature.properties.NAME
      if (name) index.set(normalizeName(name), name)
    })
    return index
  }, [mapData])

  const geoNames = useMemo(() => [...geoIndex.values()], [geoIndex])

  // Resolve a tracked country name (e.g. from ipapi) to a GeoJSON country name
  const resolveCountryName = (trackedName) => {
    const norm = normalizeName(trackedName)
    if (!norm) return null
    if (geoIndex.has(norm)) return geoIndex.get(norm)

    const alias = COUNTRY_ALIASES[norm]
    if (alias && geoIndex.has(alias)) return geoIndex.get(alias)

    // Fallback: containment match (e.g. "United States" vs "United States of America")
    let best = null
    let bestDiff = Infinity
    geoNames.forEach((geoName) => {
      const geoNorm = normalizeName(geoName)
      if (geoNorm.includes(norm) || norm.includes(geoNorm)) {
        const diff = Math.abs(geoNorm.length - norm.length)
        if (diff < bestDiff) {
          bestDiff = diff
          best = geoName
        }
      }
    })
    return best
  }

  // Get viewer count for a GeoJSON country name (resolves tracked names to it)
  const getViewerCount = (geoCountryName) => {
    if (!geographicData) return 0
    if (geographicData[geoCountryName]?.views) return geographicData[geoCountryName].views

    for (const [trackedName, data] of Object.entries(geographicData)) {
      if (resolveCountryName(trackedName) === geoCountryName) return data.views || 0
    }
    return 0
  }

  // Max views across all tracked countries, for relative color scaling
  const maxViews = useMemo(() => {
    if (!geographicData) return 0
    return Math.max(0, ...Object.values(geographicData).map((d) => d.views || 0))
  }, [geographicData])

  // Get color based on viewer share of the max (works at any traffic level)
  const getColor = (viewerCount) => {
    if (viewerCount === 0 || maxViews === 0) return '#4a5568' // Grey for no viewers
    const ratio = viewerCount / maxViews
    if (ratio < 0.15) return '#4facfe' // Light blue
    if (ratio < 0.35) return '#00f2fe' // Cyan
    if (ratio < 0.6) return '#667eea' // Purple
    if (ratio < 0.85) return '#764ba2' // Deep purple
    return '#d4af37' // Gold for highest concentration
  }

  // Get viewers for a tracked (non-GeoJSON-resolved) name, used in tooltip fallback
  const getTrackedViewerCount = (countryName) => {
    if (!geographicData) return 0
    if (geographicData[countryName]) return geographicData[countryName].views || 0
    const resolved = resolveCountryName(countryName)
    if (resolved && geographicData[resolved]) return geographicData[resolved].views || 0
    return 0
  }

  useEffect(() => {
    // Load real world map SVG data
    fetch('https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson')
      .then((response) => response.json())
      .then((data) => {
        setMapData(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Error loading map data:', err)
        setError(true)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="relative w-full h-96 bg-heaven-dark/50 rounded-lg flex items-center justify-center border border-heaven-gold/20">
        <div className="text-gray-400">Loading map...</div>
      </div>
    )
  }

  if (error || !mapData) {
    return (
      <div className="relative w-full h-96 bg-heaven-dark/50 rounded-lg flex items-center justify-center border border-heaven-gold/20">
        <div className="text-center">
          <p className="text-gray-400 mb-2">Map unavailable</p>
          <p className="text-gray-500 text-sm">Unable to load map data</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full" style={{ minHeight: '400px' }}>
      <svg viewBox="0 0 1000 500" className="w-full h-auto" style={{ backgroundColor: '#1a1a2e', borderRadius: '8px', minHeight: '400px' }}>
        {/* Ocean background */}
        <rect width="1000" height="500" fill="#1a1a2e" />

        {/* Render countries from GeoJSON */}
        {mapData.features.map((feature, index) => {
          const countryName = feature.properties.ADMIN || feature.properties.name || feature.properties.NAME
          const viewerCount = getViewerCount(countryName)
          const color = getColor(viewerCount)
          const opacity = viewerCount > 0 ? 0.7 : 0.3

          // Convert GeoJSON coordinates to SVG path
          let pathD = ''
          if (feature.geometry && feature.geometry.coordinates) {
            const coords = feature.geometry.coordinates
            if (feature.geometry.type === 'Polygon') {
              pathD = coords[0].map((coord, i) => {
                const x = (coord[0] + 180) * (1000 / 360)
                const y = (90 - coord[1]) * (500 / 180)
                return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
              }).join(' ') + ' Z'
            } else if (feature.geometry.type === 'MultiPolygon') {
              pathD = coords.map((polygon) => {
                return polygon[0].map((coord, i) => {
                  const x = (coord[0] + 180) * (1000 / 360)
                  const y = (90 - coord[1]) * (500 / 180)
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
                }).join(' ') + ' Z'
              }).join(' ')
            }
          }

          return (
            <path
              key={index}
              d={pathD}
              fill={color}
              fillOpacity={opacity}
              stroke="#d4af37"
              strokeWidth={hoveredCountry === countryName ? 2 : 0.3}
              className="cursor-pointer transition-all duration-300 hover:fill-opacity-100"
              onMouseEnter={() => setHoveredCountry(countryName)}
              onMouseLeave={() => setHoveredCountry(null)}
            >
              <title>{countryName}: {viewerCount} viewers</title>
            </path>
          )
        })}
      </svg>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-lg p-4 border border-heaven-gold/20">
        <h4 className="text-white font-semibold mb-2 text-sm">Viewer Concentration</h4>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#4a5568' }} />
            <span className="text-gray-400 text-xs">No viewers</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#4facfe' }} />
            <span className="text-gray-400 text-xs">Up to 15% of max</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#00f2fe' }} />
            <span className="text-gray-400 text-xs">15-35%</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#667eea' }} />
            <span className="text-gray-400 text-xs">35-60%</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#764ba2' }} />
            <span className="text-gray-400 text-xs">60-85%</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#d4af37' }} />
            <span className="text-gray-400 text-xs">85-100% (highest)</span>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {hoveredCountry && (
        <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm rounded-lg p-4 border border-heaven-gold/20 z-10">
          <p className="text-white font-semibold text-sm">
            {hoveredCountry}
          </p>
          <p className="text-heaven-gold text-sm mt-1">
            {getViewerCount(hoveredCountry) || getTrackedViewerCount(hoveredCountry)} viewers
          </p>
        </div>
      )}
    </div>
  )
}

export default WorldMap
