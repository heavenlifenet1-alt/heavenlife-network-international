import { useState } from 'react'
import { MapPin, Mail, Phone, Calendar, Search, Check, X, Eye, Plane, Clock } from 'lucide-react'
import { useData } from '../context/DataContext'

const AdminVisits = () => {
  const { visitRequests, approveVisitRequest, deleteVisitRequest } = useData()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedRequest, setSelectedRequest] = useState(null)

  const filteredRequests = visitRequests.filter(request => {
    const matchesSearch = request.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter
    const matchesType = typeFilter === 'all' || request.type === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

  const handleApprove = (id) => {
    if (confirm('Are you sure you want to approve this visit request?')) {
      approveVisitRequest(id)
    }
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this visit request?')) {
      deleteVisitRequest(id)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Visit Requests</h1>
        <p className="text-gray-400">Manage visit requests submitted by users</p>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-xl border border-heaven-gold/20 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search requests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
          >
            <option value="all">All Types</option>
            <option value="local">Local Visit</option>
            <option value="international">International Visit</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="card-gradient rounded-xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Visit Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Submitted</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-400">
                    No visit requests found
                  </td>
                </tr>
              ) : (
                filteredRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-white/5">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <MapPin className="h-5 w-5 text-heaven-gold mr-3" />
                        <div>
                          <div className="text-sm font-medium text-white">{request.name}</div>
                          <div className="text-sm text-gray-400">{request.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        {request.type === 'international' ? (
                          <Plane className="h-4 w-4 mr-2 text-heaven-purple" />
                        ) : (
                          <MapPin className="h-4 w-4 mr-2 text-heaven-gold" />
                        )}
                        {request.type === 'international' ? 'International' : 'Local'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        {request.visitDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Clock className="h-4 w-4 mr-2 text-gray-400" />
                        {request.submittedDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        request.status === 'approved'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {request.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setSelectedRequest(request)}
                          className="p-2 text-gray-400 hover:text-heaven-gold transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {request.status === 'pending' && (
                          <button
                            onClick={() => handleApprove(request.id)}
                            className="p-2 text-gray-400 hover:text-green-400 transition-colors"
                            title="Approve"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(request.id)}
                          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                          title="Delete"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Visit Request Details</h2>
              <button
                onClick={() => setSelectedRequest(null)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2 mb-4">
                {selectedRequest.type === 'international' ? (
                  <Plane className="h-5 w-5 text-heaven-purple" />
                ) : (
                  <MapPin className="h-5 w-5 text-heaven-gold" />
                )}
                <span className="text-heaven-gold font-semibold">
                  {selectedRequest.type === 'international' ? 'International Visit' : 'Local Visit'}
                </span>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Name</label>
                <p className="text-white">{selectedRequest.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Email</label>
                <p className="text-white">{selectedRequest.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Phone</label>
                <p className="text-white">{selectedRequest.phone}</p>
              </div>
              {selectedRequest.type === 'international' && (
                <>
                  <div>
                    <label className="text-sm font-medium text-gray-400">Country</label>
                    <p className="text-white">{selectedRequest.country}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-400">Purpose</label>
                    <p className="text-white">{selectedRequest.purpose}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-400">Duration</label>
                    <p className="text-white">{selectedRequest.duration}</p>
                  </div>
                </>
              )}
              {selectedRequest.type === 'local' && (
                <div>
                  <label className="text-sm font-medium text-gray-400">Service Time</label>
                  <p className="text-white">{selectedRequest.serviceTime}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-gray-400">Visit Date</label>
                <p className="text-white">{selectedRequest.visitDate}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Number of Guests</label>
                <p className="text-white">{selectedRequest.numberOfGuests}</p>
              </div>
              {selectedRequest.message && (
                <div>
                  <label className="text-sm font-medium text-gray-400">Message</label>
                  <p className="text-white">{selectedRequest.message}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-gray-400">Status</label>
                <p className="text-white">{selectedRequest.status}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Submitted Date</label>
                <p className="text-white">{selectedRequest.submittedDate}</p>
              </div>
            </div>
            {selectedRequest.status === 'pending' && (
              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => {
                    handleApprove(selectedRequest.id)
                    setSelectedRequest(null)
                  }}
                  className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
                >
                  Approve Request
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminVisits
