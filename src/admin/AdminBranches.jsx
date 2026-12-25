import { useState } from 'react'
import { Plus, Edit, Trash2, Search, MapPin, Phone, Mail, Filter } from 'lucide-react'
import { useData } from '../context/DataContext'

const AdminBranches = () => {
  const { branches, addBranch, updateBranch, deleteBranch } = useData()

  const [searchTerm, setSearchTerm] = useState('')
  const [filterRegion, setFilterRegion] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    directions: '',
    mapUrl: '',
    phone: '',
    email: '',
    serviceTimes: '',
    pastor: '',
    region: 'North America',
    country: '',
    status: 'active'
  })

  const filteredBranches = branches.filter(branch => {
    const matchesSearch = branch.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         branch.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         branch.country.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterRegion === 'all' || branch.region === filterRegion
    return matchesSearch && matchesFilter
  })

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this branch?')) {
      deleteBranch(id)
    }
  }

  const handleEdit = (branch) => {
    setEditingBranch(branch)
    setFormData({
      name: branch.name,
      address: branch.address,
      directions: branch.directions || '',
      mapUrl: branch.mapUrl || '',
      phone: branch.phone,
      email: branch.email,
      serviceTimes: branch.serviceTimes,
      pastor: branch.pastor,
      region: branch.region,
      country: branch.country,
      status: branch.status
    })
    setIsModalOpen(true)
  }

  const handleAddNew = () => {
    setEditingBranch(null)
    setFormData({
      name: '',
      address: '',
      directions: '',
      mapUrl: '',
      phone: '',
      email: '',
      serviceTimes: '',
      pastor: '',
      region: 'North America',
      country: '',
      status: 'active'
    })
    setIsModalOpen(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (editingBranch) {
      updateBranch(editingBranch.id, formData)
    } else {
      addBranch(formData)
    }
    setIsModalOpen(false)
    setEditingBranch(null)
    setFormData({
      name: '',
      address: '',
      directions: '',
      mapUrl: '',
      phone: '',
      email: '',
      serviceTimes: '',
      pastor: '',
      region: 'North America',
      country: '',
      status: 'active'
    })
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Branches</h1>
          <p className="text-gray-400">Manage ministry branches worldwide</p>
        </div>
        <button
          onClick={handleAddNew}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
        >
          <Plus className="h-5 w-5" />
          <span>Add Branch</span>
        </button>
      </div>

      {/* Search and Filter */}
      <div className="card-gradient p-4 rounded-2xl border border-heaven-gold/20">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search branches..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold appearance-none"
            >
              <option value="all" className="bg-heaven-dark">All Regions</option>
              <option value="North America" className="bg-heaven-dark">North America</option>
              <option value="Europe" className="bg-heaven-dark">Europe</option>
              <option value="Africa" className="bg-heaven-dark">Africa</option>
              <option value="Asia" className="bg-heaven-dark">Asia</option>
              <option value="Oceania" className="bg-heaven-dark">Oceania</option>
            </select>
          </div>
        </div>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBranches.map((branch) => (
          <div key={branch.id} className="card-gradient p-6 rounded-2xl border border-heaven-gold/20">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-white mb-1">{branch.name}</h3>
                <span className="text-heaven-gold text-sm">{branch.country}</span>
              </div>
              <span className="px-3 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">
                {branch.status}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-heaven-gold flex-shrink-0 mt-0.5" />
                <span className="text-gray-300 text-sm">{branch.address}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-heaven-gold flex-shrink-0" />
                <span className="text-gray-300 text-sm">{branch.phone}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-heaven-gold flex-shrink-0" />
                <span className="text-gray-300 text-sm">{branch.email}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-heaven-gold/20">
              <p className="text-gray-400 text-sm mb-3">
                <span className="text-heaven-gold">Pastor:</span> {branch.pastor}
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(branch)}
                  className="flex-1 py-2 bg-heaven-purple/20 text-purple-300 rounded-lg hover:bg-heaven-purple/30 transition-all flex items-center justify-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(branch.id)}
                  className="flex-1 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all flex items-center justify-center space-x-2"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredBranches.length === 0 && (
        <div className="card-gradient p-12 rounded-2xl border border-heaven-gold/20 text-center">
          <MapPin className="h-16 w-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No branches found matching your search.</p>
        </div>
      )}

      {/* Modal for Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card-gradient p-8 rounded-2xl border border-heaven-gold/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editingBranch ? 'Edit Branch' : 'Add New Branch'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Branch Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  required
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
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Directions / Landmarks</label>
                <textarea
                  name="directions"
                  value={formData.directions}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  placeholder="e.g. From the main road, turn left at the blue gate. The church is the second building on the right, next to the market."
                />
                <p className="text-gray-500 text-xs mt-1">Shown on the public branch card so visitors can find the location easily.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Google Maps Link (optional)</label>
                <input
                  type="url"
                  name="mapUrl"
                  value={formData.mapUrl}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-heaven-gold"
                  placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/place/..."
                />
                <p className="text-gray-500 text-xs mt-1">Paste the exact share link from Google Maps for precise pin location. If empty, directions are generated from the address.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Pastor</label>
                <input
                  type="text"
                  name="pastor"
                  value={formData.pastor}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Region</label>
                  <select
                    name="region"
                    value={formData.region}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  >
                    <option value="North America" className="bg-heaven-dark">North America</option>
                    <option value="Europe" className="bg-heaven-dark">Europe</option>
                    <option value="Africa" className="bg-heaven-dark">Africa</option>
                    <option value="Asia" className="bg-heaven-dark">Asia</option>
                    <option value="Oceania" className="bg-heaven-dark">Oceania</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Service Times</label>
                <textarea
                  name="serviceTimes"
                  value={formData.serviceTimes}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                  placeholder="Sunday: 9:00 AM & 11:00 AM&#10;Wednesday: 7:00 PM"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white/10 border border-heaven-gold/30 rounded-lg text-white focus:outline-none focus:border-heaven-gold"
                >
                  <option value="active" className="bg-heaven-dark">Active</option>
                  <option value="inactive" className="bg-heaven-dark">Inactive</option>
                </select>
              </div>
              <div className="flex space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 border border-heaven-gold text-heaven-gold font-semibold rounded-lg hover:bg-heaven-gold/10 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-gold text-heaven-dark font-semibold rounded-lg hover:opacity-90 transition-all"
                >
                  {editingBranch ? 'Update' : 'Create'} Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminBranches
