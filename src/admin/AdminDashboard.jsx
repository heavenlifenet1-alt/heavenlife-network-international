import { useState, useEffect } from 'react'
import { BookOpen, MapPin, Users, DollarSign, TrendingUp, Calendar, ArrowRight, BarChart3, PieChart, Activity } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useExchangeRate, toTZS, formatTZS } from '../utils/exchange'

const AdminDashboard = () => {
  const { devotionals, branches, members, donations, memberApplications, visitRequests, subscriptions } = useData()
  const { rate: exchangeRate } = useExchangeRate()
  const navigate = useNavigate()
  const [donationsChartType, setDonationsChartType] = useState('bar')
  const [membershipChartType, setMembershipChartType] = useState('bar')
  
  const [stats, setStats] = useState({
    totalDevotionals: 0,
    totalBranches: 0,
    totalMembers: 0,
    totalDonations: 0
  })

  useEffect(() => {
    setStats({
      totalDevotionals: devotionals.length,
      totalBranches: branches.length,
      totalMembers: members.length,
      totalDonations: donations.reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)
    })
  }, [devotionals, branches, members, donations, exchangeRate])

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 60) return `${diffMins} minutes ago`
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  const generateRecentActivities = () => {
    const activities = []
    const now = new Date()
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)

    // Add recent donations
    donations.slice(-5).reverse().forEach(d => {
      const activityDate = new Date(d.date || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `donation-${d.id}`,
          type: 'donation',
          message: `New donation of ${formatTZS(toTZS(d.amount, d.currency, exchangeRate))} received from ${d.donor || 'Anonymous'}`,
          time: formatTimeAgo(d.date || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent members
    members.slice(-5).reverse().forEach(m => {
      const activityDate = new Date(m.joinDate || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `member-${m.id}`,
          type: 'member',
          message: `New member registration: ${m.name || 'Unknown'}`,
          time: formatTimeAgo(m.joinDate || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent devotionals
    devotionals.slice(-5).reverse().forEach(d => {
      const activityDate = new Date(d.date || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `devotional-${d.id}`,
          type: 'devotional',
          message: `Daily devotional published: ${d.title || 'Untitled'}`,
          time: formatTimeAgo(d.date || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent branches
    branches.slice(-5).reverse().forEach(b => {
      const activityDate = new Date(b.createdAt || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `branch-${b.id}`,
          type: 'branch',
          message: `New branch added: ${b.name || b.location || 'Unknown'}`,
          time: formatTimeAgo(b.createdAt || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent member applications
    memberApplications.slice(-5).reverse().forEach(a => {
      const activityDate = new Date(a.submittedDate || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `application-${a.id}`,
          type: 'member',
          message: `New membership application from ${a.name || 'Unknown'}`,
          time: formatTimeAgo(a.submittedDate || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent visit requests
    visitRequests.slice(-5).reverse().forEach(v => {
      const activityDate = new Date(v.submittedDate || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `visit-${v.id}`,
          type: 'branch',
          message: `Visit request from ${v.name || 'Unknown'}`,
          time: formatTimeAgo(v.submittedDate || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Add recent subscriptions
    subscriptions.slice(-5).reverse().forEach(s => {
      const activityDate = new Date(s.subscribedDate || new Date().toISOString())
      if (activityDate > fortyEightHoursAgo) {
        activities.push({
          id: `subscription-${s.id}`,
          type: 'devotional',
          message: `New subscription: ${s.email || 'Unknown email'}`,
          time: formatTimeAgo(s.subscribedDate || new Date().toISOString()),
          actualDate: activityDate
        })
      }
    })

    // Sort by time (most recent first) and limit to 10
    return activities
      .sort((a, b) => b.actualDate - a.actualDate)
      .slice(0, 10)
  }

  const [recentActivity, setRecentActivity] = useState([])

  useEffect(() => {
    setRecentActivity(generateRecentActivities())
  }, [devotionals, branches, members, donations, memberApplications, visitRequests, subscriptions])

  // ---- Real trend helpers ----
  const pad2 = (n) => String(n).padStart(2, '0')
  const monthKeyOf = (dateValue) => {
    if (!dateValue) return null
    if (typeof dateValue === 'number') {
      const d = new Date(dateValue)
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
    }
    const str = String(dateValue)
    if (/^\d{4}-\d{2}/.test(str)) return str.slice(0, 7)
    const d = new Date(str)
    return Number.isNaN(d.getTime()) ? null : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
  }

  const now = new Date()
  const currentMonthKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonthKey = `${prevMonthDate.getFullYear()}-${pad2(prevMonthDate.getMonth() + 1)}`

  // Month-over-month growth badge; returns null when there's no baseline
  const growthBadge = (current, previous) => {
    if (previous === 0) return current > 0 ? { text: 'New', up: true } : null
    const pct = Math.round(((current - previous) / previous) * 100)
    return { text: `${pct >= 0 ? '+' : ''}${pct}%`, up: pct >= 0 }
  }

  const TrendBadge = ({ badge }) => {
    if (!badge) return null
    return (
      <span className={`${badge.up ? 'text-green-400' : 'text-red-400'} text-sm font-semibold flex items-center`}>
        <TrendingUp className={`h-4 w-4 mr-1 ${badge.up ? '' : 'rotate-180'}`} />
        {badge.text}
      </span>
    )
  }

  // Real month-over-month comparisons
  const devotionalsThisMonth = devotionals.filter((d) => monthKeyOf(d.date) === currentMonthKey).length
  const devotionalsPrevMonth = devotionals.filter((d) => monthKeyOf(d.date) === prevMonthKey).length
  const branchesThisMonth = branches.filter((b) => monthKeyOf(b.createdAt || b.id) === currentMonthKey).length
  const branchesPrevMonth = branches.filter((b) => monthKeyOf(b.createdAt || b.id) === prevMonthKey).length
  const membersThisMonth = members.filter((m) => monthKeyOf(m.joinDate) === currentMonthKey).length
  const membersPrevMonth = members.filter((m) => monthKeyOf(m.joinDate) === prevMonthKey).length
  const donationsThisMonth = donations
    .filter((d) => monthKeyOf(d.date) === currentMonthKey)
    .reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)
  const donationsPrevMonth = donations
    .filter((d) => monthKeyOf(d.date) === prevMonthKey)
    .reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)

  // Last 6 calendar months (oldest -> newest)
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    return {
      key,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      endKey: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(lastDay)}`
    }
  })

  // Real monthly donation totals
  const donationsData = last6Months.map((m) => ({
    month: m.label,
    value: donations
      .filter((d) => monthKeyOf(d.date) === m.key)
      .reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)
  }))

  // Real cumulative membership growth (members with a joinDate on/before each month end)
  const membershipData = last6Months.map((m) => ({
    month: m.label,
    value: members.filter((mb) => mb.joinDate && String(mb.joinDate) <= m.endKey).length
  }))

  const COLORS = ['#d4af37', '#764ba2', '#667eea', '#f093fb', '#4facfe', '#00f2fe']

  const renderDonationsChart = () => {
    if (donationsChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={donationsData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Bar dataKey="value" fill="url(#goldGradient)" radius={[8, 8, 0, 0]} />
            <defs>
              <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#764ba2" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      )
    } else if (donationsChartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={donationsData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Line type="monotone" dataKey="value" stroke="#d4af37" strokeWidth={3} dot={{ fill: '#d4af37', r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      )
    } else if (donationsChartType === 'wave') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={donationsData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <defs>
              <linearGradient id="waveGoldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#764ba2" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="value" stroke="#d4af37" strokeWidth={3} fill="url(#waveGoldGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )
    } else if (donationsChartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <RechartsPieChart>
            <Pie
              data={donationsData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ month, value }) => `${month}: TZS ${value.toLocaleString('en-US')}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {donationsData.map((entry, index) => (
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
    } else if (donationsChartType === 'doughnut') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <RechartsPieChart>
            <Pie
              data={donationsData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ month, value }) => `${month}: TZS ${value.toLocaleString('en-US')}`}
              outerRadius={80}
              innerRadius={50}
              fill="#8884d8"
              dataKey="value"
            >
              {donationsData.map((entry, index) => (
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

  const renderMembershipChart = () => {
    if (membershipChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={membershipData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(118, 75, 162, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Bar dataKey="value" fill="url(#purpleGradient)" radius={[8, 8, 0, 0]} />
            <defs>
              <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#764ba2" />
                <stop offset="100%" stopColor="#667eea" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      )
    } else if (membershipChartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={membershipData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(118, 75, 162, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <Line type="monotone" dataKey="value" stroke="#764ba2" strokeWidth={3} dot={{ fill: '#764ba2', r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      )
    } else if (membershipChartType === 'wave') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={membershipData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(118, 75, 162, 0.1)" />
            <XAxis dataKey="month" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '8px' }}
              itemStyle={{ color: '#fff' }}
            />
            <defs>
              <linearGradient id="wavePurpleGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#764ba2" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#667eea" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="value" stroke="#764ba2" strokeWidth={3} fill="url(#wavePurpleGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )
    } else if (membershipChartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <RechartsPieChart>
            <Pie
              data={membershipData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ month, value }) => `${month}: ${value}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {membershipData.map((entry, index) => (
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
    } else if (membershipChartType === 'doughnut') {
      return (
        <ResponsiveContainer width="100%" height={250}>
          <RechartsPieChart>
            <Pie
              data={membershipData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ month, value }) => `${month}: ${value}`}
              outerRadius={80}
              innerRadius={50}
              fill="#8884d8"
              dataKey="value"
            >
              {membershipData.map((entry, index) => (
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">Welcome back! Here's what's happening with your ministry.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge badge={growthBadge(devotionalsThisMonth, devotionalsPrevMonth)} />
          </div>
          <h3 className="text-2xl font-bold text-white">{stats.totalDevotionals}</h3>
          <p className="text-gray-400 text-sm">Total Devotionals</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <MapPin className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge badge={growthBadge(branchesThisMonth, branchesPrevMonth)} />
          </div>
          <h3 className="text-2xl font-bold text-white">{stats.totalBranches}</h3>
          <p className="text-gray-400 text-sm">Active Branches</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <Users className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge badge={growthBadge(membersThisMonth, membersPrevMonth)} />
          </div>
          <h3 className="text-2xl font-bold text-white">{stats.totalMembers}</h3>
          <p className="text-gray-400 text-sm">Total Members</p>
        </div>

        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-heaven-dark" />
            </div>
            <TrendBadge badge={growthBadge(donationsThisMonth, donationsPrevMonth)} />
          </div>
          <h3 className="text-2xl font-bold text-white">{formatTZS(stats.totalDonations)}</h3>
          <p className="text-gray-400 text-sm">Total Donations</p>
        </div>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <h2 className="text-xl font-bold text-white mb-4">Recent Activity</h2>
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center space-x-4 p-4 bg-white/5 rounded-lg">
                <div className="w-10 h-10 bg-heaven-purple/20 rounded-full flex items-center justify-center">
                  {activity.type === 'donation' && <DollarSign className="h-5 w-5 text-heaven-purple" />}
                  {activity.type === 'member' && <Users className="h-5 w-5 text-heaven-purple" />}
                  {activity.type === 'devotional' && <BookOpen className="h-5 w-5 text-heaven-purple" />}
                  {activity.type === 'branch' && <MapPin className="h-5 w-5 text-heaven-purple" />}
                </div>
                <div className="flex-1">
                  <p className="text-white">{activity.message}</p>
                  <p className="text-gray-400 text-sm">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Donations Chart */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Monthly Donations (TZS)</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setDonationsChartType('bar')}
                className={`p-2 rounded-lg transition-all ${
                  donationsChartType === 'bar'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Bar Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setDonationsChartType('line')}
                className={`p-2 rounded-lg transition-all ${
                  donationsChartType === 'line'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Line Chart"
              >
                <Activity className="h-4 w-4" />
              </button>
              <button
                onClick={() => setDonationsChartType('wave')}
                className={`p-2 rounded-lg transition-all ${
                  donationsChartType === 'wave'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Wave Chart"
              >
                <Activity className="h-4 w-4" />
              </button>
              <button
                onClick={() => setDonationsChartType('pie')}
                className={`p-2 rounded-lg transition-all ${
                  donationsChartType === 'pie'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Pie Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
              <button
                onClick={() => setDonationsChartType('doughnut')}
                className={`p-2 rounded-lg transition-all ${
                  donationsChartType === 'doughnut'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Doughnut Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
            </div>
          </div>
          {renderDonationsChart()}
        </div>

        {/* Membership Growth Chart */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Membership Growth</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setMembershipChartType('bar')}
                className={`p-2 rounded-lg transition-all ${
                  membershipChartType === 'bar'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Bar Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMembershipChartType('line')}
                className={`p-2 rounded-lg transition-all ${
                  membershipChartType === 'line'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Line Chart"
              >
                <Activity className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMembershipChartType('wave')}
                className={`p-2 rounded-lg transition-all ${
                  membershipChartType === 'wave'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Wave Chart"
              >
                <Activity className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMembershipChartType('pie')}
                className={`p-2 rounded-lg transition-all ${
                  membershipChartType === 'pie'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Pie Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMembershipChartType('doughnut')}
                className={`p-2 rounded-lg transition-all ${
                  membershipChartType === 'doughnut'
                    ? 'bg-heaven-gold text-heaven-dark'
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
                title="Doughnut Chart"
              >
                <PieChart className="h-4 w-4" />
              </button>
            </div>
          </div>
          {renderMembershipChart()}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
        <h2 className="text-xl font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/admin/devotionals')}
            className="p-4 bg-heaven-purple/20 rounded-lg border border-heaven-purple/30 hover:bg-heaven-purple/30 transition-all text-left group"
          >
            <div className="flex items-center justify-between mb-2">
              <BookOpen className="h-6 w-6 text-heaven-purple" />
              <ArrowRight className="h-5 w-5 text-heaven-purple opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-white font-semibold">Add New Devotional</h3>
            <p className="text-gray-400 text-sm">Create daily devotional content</p>
          </button>
          <button
            onClick={() => navigate('/admin/applications')}
            className="p-4 bg-heaven-purple/20 rounded-lg border border-heaven-purple/30 hover:bg-heaven-purple/30 transition-all text-left group"
          >
            <div className="flex items-center justify-between mb-2">
              <Users className="h-6 w-6 text-heaven-purple" />
              <ArrowRight className="h-5 w-5 text-heaven-purple opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-white font-semibold">Review Members</h3>
            <p className="text-gray-400 text-sm">Manage membership applications</p>
          </button>
          <button
            onClick={() => navigate('/admin/donations')}
            className="p-4 bg-heaven-purple/20 rounded-lg border border-heaven-purple/30 hover:bg-heaven-purple/30 transition-all text-left group"
          >
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="h-6 w-6 text-heaven-purple" />
              <ArrowRight className="h-5 w-5 text-heaven-purple opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-white font-semibold">View Donations</h3>
            <p className="text-gray-400 text-sm">Track donation history</p>
          </button>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
