import { useState } from 'react'
import { Search, Filter, UserCheck, Mail, Phone, Calendar, CheckCircle, XCircle, Clock, Eye, MapPin, Edit, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'

const AdminMembers = () => {
  const { members, approveMember, deleteMember, updateMember } = useData()

  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedMember, setSelectedMember] = useState(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    birthDate: '',
    interests: [],
    joinDate: '',
    status: 'pending'
  })

  const filteredMembers = members.filter(member => {
    const fullName = `${member.firstName} ${member.lastName}`.toLowerCase()
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === 'all' || member.status === filterStatus
    return matchesSearch && matchesFilter
  })

  const handleApprove = (id) => {
    approveMember(id)
  }

  const handleReject = (id) => {
    if (confirm('Are you sure you want to reject this membership application?')) {
      deleteMember(id)
    }
  }

  const handleViewDetails = (member) => {
    setSelectedMember(member)
    setFormData({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      phone: member.phone,
      address: member.address,
      city: member.city,
      state: member.state,
      zipCode: member.zipCode,
      birthDate: member.birthDate,
      interests: member.interests,
      joinDate: member.joinDate,
      status: member.status
    })
    setIsViewModalOpen(true)
  }

  const handleEditMember = (member) => {
    setSelectedMember(member)
    setFormData({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      phone: member.phone,
      address: member.address,
      city: member.city,
      state: member.state,
      zipCode: member.zipCode,
      birthDate: member.birthDate,
      interests: member.interests,
      joinDate: member.joinDate,
      status: member.status
    })
    setIsViewModalOpen(true)
  }

  const handleSaveMember = () => {
    if (selectedMember) {
      updateMember(selectedMember.id, formData)
    }
    setIsViewModalOpen(false)
    setSelectedMember(null)
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-semibold">Approved</span>
      case 'pending':
        return <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-semibold">Pending</span>
      case 'rejected':
        return <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-semibold">Rejected</span>
      default:
        return <span className="px-3 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs font-semibold">{status}</span>
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Members</h1>
        <p className="text-gray-400">Manage membership applications and approved members</p>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-2xl border border-heaven-gold/20">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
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
              <option value="approved" className="bg-heaven-dark">Approved</option>
              <option value="pending" className="bg-heaven-dark">Pending</option>
              <option value="rejected" className="bg-heaven-dark">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="card-gradient rounded-2xl border border-heaven-gold/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Member</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Contact</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Join Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Interests</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-heaven-gold/10">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-gold rounded-full flex items-center justify-center text-heaven-dark font-bold">
                        {member.firstName.charAt(0)}
                      </div>
                      <div>
                        <span className="text-white font-medium">{member.firstName} {member.lastName}</span>
                        <p className="text-gray-400 text-xs">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-gray-300 text-sm">
                        <Mail className="h-4 w-4" />
                        <span>{member.email}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-gray-300 text-sm">
                        <Phone className="h-4 w-4" />
                        <span>{member.phone}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 text-gray-300">
                      <Calendar className="h-4 w-4" />
                      <span>{member.joinDate}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      {member.interests.map((interest, index) => (
                        <span key={index} className="px-2 py-1 bg-heaven-purple/20 text-purple-300 rounded text-xs">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(member.status)}
                  </td>
                  <td className="px-6 py-4">
                    {member.status === 'pending' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleApprove(member.id)}
                          className="p-2 text-green-400 hover:bg-green-500/20 rounded-lg transition-colors"
                          title="Approve"
                        >
                          <CheckCircle className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleReject(member.id)}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Reject"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                    {member.status === 'approved' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleViewDetails(member)}
                          className="p-2 text-heaven-gold hover:bg-heaven-gold/20 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleEditMember(member)}
                          className="p-2 text-heaven-gold hover:bg-heaven-gold/20 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleReject(member.id)}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredMembers.length === 0 && (
          <div className="p-12 text-center">
            <UserCheck className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No members found matching your search.</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white">
                {members.filter(m => m.status === 'approved').length}
              </h3>
              <p className="text-gray-400 text-sm">Approved Members</p>
            </div>
          </div>
        </div>
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
              <Clock className="h-6 w-6 text-yellow-400" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white">
                {members.filter(m => m.status === 'pending').length}
              </h3>
              <p className="text-gray-400 text-sm">Pending Applications</p>
            </div>
          </div>
        </div>
        <div className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-heaven-purple/20 rounded-xl flex items-center justify-center">
              <UserCheck className="h-6 w-6 text-heaven-purple" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white">{members.length}</h3>
              <p className="text-gray-400 text-sm">Total Applications</p>
            </div>
          </div>
        </div>
      </div>

      {/* View/Edit Member Modal */}
      {isViewModalOpen && selectedMember && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Member Details</h2>
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">ZIP Code</label>
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Birth Date</label>
                  <input
                    type="date"
                    name="birthDate"
                    value={formData.birthDate}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Join Date</label>
                  <input
                    type="date"
                    name="joinDate"
                    value={formData.joinDate}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Interests</label>
                <div className="flex flex-wrap gap-2">
                  {formData.interests.map((interest, index) => (
                    <span key={index} className="px-3 py-1 bg-heaven-purple/20 text-purple-300 rounded-full text-sm">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                >
                  <option value="pending" className="bg-heaven-dark">Pending</option>
                  <option value="approved" className="bg-heaven-dark">Approved</option>
                  <option value="rejected" className="bg-heaven-dark">Rejected</option>
                </select>
              </div>
            </div>

            <div className="flex space-x-4 mt-6">
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="flex-1 py-3 border border-heaven-gold text-heaven-gold font-semibold rounded-lg hover:bg-heaven-gold/10 transition-all"
              >
                Close
              </button>
              <button
                onClick={handleSaveMember}
                className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminMembers
