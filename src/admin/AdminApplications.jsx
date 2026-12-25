import { useState } from 'react'
import { UserCheck, Mail, Phone, Calendar, Search, Check, X, Eye } from 'lucide-react'
import { useData } from '../context/DataContext'

const AdminApplications = () => {
  const { memberApplications, approveMemberApplication, deleteMemberApplication } = useData()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedApplication, setSelectedApplication] = useState(null)

  const filteredApplications = memberApplications.filter(app => {
    const matchesSearch = app.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleApprove = (id) => {
    if (confirm('Are you sure you want to approve this application and add the member?')) {
      approveMemberApplication(id)
    }
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this application?')) {
      deleteMemberApplication(id)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Member Applications</h1>
        <p className="text-gray-400">Manage membership applications submitted by users</p>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-xl border border-heaven-gold/20 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search applications..."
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
        </div>
      </div>

      {/* Applications Table */}
      <div className="card-gradient rounded-xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Submitted Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredApplications.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-400">
                    No applications found
                  </td>
                </tr>
              ) : (
                filteredApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-white/5">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <UserCheck className="h-5 w-5 text-heaven-gold mr-3" />
                        <div>
                          <div className="text-sm font-medium text-white">
                            {application.firstName} {application.lastName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Mail className="h-4 w-4 mr-2 text-gray-400" />
                        {application.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Phone className="h-4 w-4 mr-2 text-gray-400" />
                        {application.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-300">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        {application.submittedDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        application.status === 'approved'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {application.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setSelectedApplication(application)}
                          className="p-2 text-gray-400 hover:text-heaven-gold transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {application.status === 'pending' && (
                          <button
                            onClick={() => handleApprove(application.id)}
                            className="p-2 text-gray-400 hover:text-green-400 transition-colors"
                            title="Approve"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(application.id)}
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

      {/* Application Details Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-gradient p-6 rounded-xl border border-heaven-gold/20 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Application Details</h2>
              <button
                onClick={() => setSelectedApplication(null)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-400">Full Name</label>
                <p className="text-white">{selectedApplication.firstName} {selectedApplication.lastName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Email</label>
                <p className="text-white">{selectedApplication.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Phone</label>
                <p className="text-white">{selectedApplication.phone}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Address</label>
                <p className="text-white">{selectedApplication.address}, {selectedApplication.city}, {selectedApplication.state} {selectedApplication.zipCode}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Date of Birth</label>
                <p className="text-white">{selectedApplication.birthDate}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Areas of Interest</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedApplication.interests?.map((interest, index) => (
                    <span key={index} className="px-3 py-1 bg-heaven-gold/20 text-heaven-gold rounded-full text-sm">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Status</label>
                <p className="text-white">{selectedApplication.status}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-400">Submitted Date</label>
                <p className="text-white">{selectedApplication.submittedDate}</p>
              </div>
            </div>
            {selectedApplication.status === 'pending' && (
              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => {
                    handleApprove(selectedApplication.id)
                    setSelectedApplication(null)
                  }}
                  className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
                >
                  Approve Application
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminApplications
