import { useState } from 'react'
import { Search, Filter, DollarSign, Calendar, Download, TrendingUp, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { useExchangeRate, toTZS, formatTZS } from '../utils/exchange'

const AdminDonations = () => {
  const { donations, deleteDonation } = useData()
  const { rate: exchangeRate } = useExchangeRate()

  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')

  const filteredDonations = donations.filter(donation => {
    const matchesSearch = donation.donor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         donation.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || donation.status === filterStatus
    const matchesType = filterType === 'all' || donation.type === filterType
    return matchesSearch && matchesStatus && matchesType
  })

  const totalDonations = donations
    .filter(d => d.status === 'completed')
    .reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)

  const monthlyDonations = donations
    .filter(d => d.status === 'completed' && d.type === 'monthly')
    .reduce((sum, d) => sum + toTZS(d.amount, d.currency, exchangeRate), 0)

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-semibold">Completed</span>
      case 'pending':
        return <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-semibold">Pending</span>
      case 'failed':
        return <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-semibold">Failed</span>
      default:
        return <span className="px-3 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs font-semibold">{status}</span>
    }
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this donation?')) {
      deleteDonation(id)
    }
  }

  const handleExportReport = () => {
    const csvContent = [
      ['Donor', 'Email', 'Amount (TZS)', 'Original Amount', 'Currency', 'Type', 'Date', 'Payment Method', 'Status'].join(','),
      ...filteredDonations.map(d => [
        `"${d.donor}"`,
        `"${d.email}"`,
        Math.round(toTZS(d.amount, d.currency, exchangeRate)),
        d.amount,
        d.currency || 'USD',
        d.type,
        d.date,
        d.paymentMethod,
        d.status
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `donations-report-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Prepare data for line chart (donations over time)
  const getDonationTrendData = () => {
    const donationsByDate = donations
      .filter(d => d.status === 'completed')
      .reduce((acc, donation) => {
        const date = donation.date
        if (!acc[date]) {
          acc[date] = 0
        }
        acc[date] += toTZS(donation.amount, donation.currency, exchangeRate)
        return acc
      }, {})

    return Object.entries(donationsByDate)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-7) // Last 7 days
  }

  // Prepare data for doughnut chart (donation by type)
  const getDonationTypeData = () => {
    const typeCounts = donations
      .filter(d => d.status === 'completed')
      .reduce((acc, donation) => {
        if (!acc[donation.type]) {
          acc[donation.type] = 0
        }
        acc[donation.type] += toTZS(donation.amount, donation.currency, exchangeRate)
        return acc
      }, {})

    return Object.entries(typeCounts).map(([name, value]) => ({ name, value }))
  }

  const COLORS = ['#FFD700', '#9333EA', '#10B981', '#EF4444']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Donations</h1>
          <p className="text-gray-400">Track and manage donations to the ministry</p>
        </div>
        <button onClick={handleExportReport} className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all">
          <Download className="h-5 w-5" />
          <span>Export Report</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-heaven-dark" />
            </div>
            <span className="text-green-400 text-sm font-semibold flex items-center">
              <TrendingUp className="h-4 w-4 mr-1" />
              +18%
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">{formatTZS(totalDonations)}</h3>
          <p className="text-gray-400 text-sm">Total Donations</p>
        </div>
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <Calendar className="h-6 w-6 text-heaven-dark" />
            </div>
            <span className="text-green-400 text-sm font-semibold flex items-center">
              <TrendingUp className="h-4 w-4 mr-1" />
              +12%
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">{formatTZS(monthlyDonations)}</h3>
          <p className="text-gray-400 text-sm">Monthly Recurring</p>
        </div>
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-gold rounded-xl flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-heaven-dark" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">{donations.length}</h3>
          <p className="text-gray-400 text-sm">Total Transactions</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart - Donation Trends */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <h3 className="text-xl font-bold text-white mb-4">Donation Trends (Last 7 Days, TZS)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={getDonationTrendData()}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
              <XAxis dataKey="date" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a2e',
                  border: '1px solid #FFD700',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="#FFD700"
                strokeWidth={3}
                dot={{ fill: '#FFD700', r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Doughnut Chart - Donation by Type */}
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <h3 className="text-xl font-bold text-white mb-4">Donation Distribution by Type (TZS)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={getDonationTypeData()}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {getDonationTypeData().map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a2e',
                  border: '1px solid #FFD700',
                  borderRadius: '8px'
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-2xl border border-heaven-gold/20">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search donations..."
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
              <option value="completed" className="bg-heaven-dark">Completed</option>
              <option value="pending" className="bg-heaven-dark">Pending</option>
              <option value="failed" className="bg-heaven-dark">Failed</option>
            </select>
          </div>
          <div className="relative">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold appearance-none"
            >
              <option value="all" className="bg-heaven-dark">All Types</option>
              <option value="one-time" className="bg-heaven-dark">One-Time</option>
              <option value="monthly" className="bg-heaven-dark">Monthly</option>
            </select>
          </div>
        </div>
      </div>

      {/* Donations Table */}
      <div className="card-gradient rounded-2xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Donor</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Amount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Payment Method</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredDonations.map((donation) => (
                <tr key={donation.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <span className="text-white font-medium">{donation.donor}</span>
                      <p className="text-gray-400 text-sm">{donation.email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-white font-bold text-lg">{formatTZS(toTZS(donation.amount, donation.currency, exchangeRate))}</span>
                    {donation.currency !== 'TZS' && (
                      <p className="text-gray-400 text-xs">{donation.currency || 'USD'} {Number(donation.amount).toLocaleString('en-US')}</p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      donation.type === 'monthly' 
                        ? 'bg-heaven-purple/20 text-heaven-purple' 
                        : 'bg-heaven-gold/20 text-heaven-gold'
                    }`}>
                      {donation.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 text-gray-300">
                      <Calendar className="h-4 w-4" />
                      <span>{donation.date}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-300">{donation.paymentMethod}</td>
                  <td className="px-6 py-4">
                    {getStatusBadge(donation.status)}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleDelete(donation.id)}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                      title="Delete donation"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredDonations.length === 0 && (
          <div className="p-12 text-center">
            <DollarSign className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No donations found matching your search.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDonations
