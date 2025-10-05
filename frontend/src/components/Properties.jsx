import { useState, useEffect } from 'react'
import axios from 'axios'
import { authFetch, getAuthToken } from '../utils/auth'

const Properties = () => {
  const [properties, setProperties] = useState([])
  const [members, setMembers] = useState([])
  const [formData, setFormData] = useState({
    member_id: '',
    property_type: 'Home',
    location: '',
    width: '',
    length: '',
    acre: '',
    description: ''
  })
  const [calculatedArea, setCalculatedArea] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewingProperty, setViewingProperty] = useState(null)
  const [deletingProperty, setDeletingProperty] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [userPermissions, setUserPermissions] = useState([])
  const [canWrite, setCanWrite] = useState(false)

  const token = getAuthToken()

  useEffect(() => {
    checkUserPermissions()
    fetchProperties()
    fetchMembers()
  }, [])

  const checkUserPermissions = async () => {
    try {
      const response = await authFetch('http://localhost:5000/api/admin/permissions', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setUserPermissions(data.permissions)
        
        // Check if user can write to properties
        const hasWriteAccess = data.permissions.some(p => {
          if (p === 'admin') return true
          if (p.includes(':')) {
            const [page, level] = p.split(':')
            return page === 'properties' && (level === 'write' || level === 'full_access')
          }
          return false
        })
        setCanWrite(hasWriteAccess)
        console.log('Properties write access:', hasWriteAccess)
      }
    } catch (err) {
      console.error('Failed to fetch permissions:', err)
    }
  }

  const fetchProperties = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/properties', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setProperties(response.data)
    } catch (err) {
      setError('Failed to fetch properties')
    } finally {
      setLoading(false)
    }
  }

  const fetchMembers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/members', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMembers(response.data)
    } catch (err) {
      console.error('Failed to fetch members')
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear width, length, and acre when switching property types
    if (name === 'property_type') {
      if (value === 'Home') {
        setFormData(prev => ({
          ...prev,
          acre: ''
        }))
        setCalculatedArea(0)
      } else if (value === 'Farm') {
        // When switching to Farm, set width and length to default values if acre is empty
        // This prevents empty string errors in the database
        setFormData(prev => ({
          ...prev,
          width: prev.acre ? Math.sqrt(parseFloat(prev.acre) * 10000).toString() : '100',
          length: prev.acre ? Math.sqrt(parseFloat(prev.acre) * 10000).toString() : '100'
        }))
      }
    }

    // Calculate total square meters for farms (hectares)
    if (name === 'acre' && formData.property_type === 'Farm') {
      const hectares = parseFloat(value) || 0
      const squareMeters = hectares * 10000 // 1 hectare = 10,000 square meters
      setCalculatedArea(squareMeters)
      
      // Calculate width and height for square farm (√area = side length)
      const sideLength = Math.sqrt(squareMeters)
      setFormData(prev => ({
        ...prev,
        [name]: value,
        width: sideLength.toString(),
        length: sideLength.toString()
      }))
      return // Exit early since we already updated formData
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const isUpdate = editingId !== null
      
      if (editingId) {
        await axios.put(`http://localhost:5000/api/properties/${editingId}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } else {
        await axios.post('http://localhost:5000/api/properties', formData, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      
      // Reset form and close both forms
      setEditingId(null)
      setAdding(false)
      
      setFormData({
        member_id: '',
        property_type: 'Home',
        location: '',
        width: '',
        length: '',
        acre: '',
        description: ''
      })
      setCalculatedArea(0)
      
      // Show success message
      if (isUpdate) {
        setSuccessMessage('Si sax ayad ugu bedeshay property ka')
      } else {
        setSuccessMessage('Si sax ayad ugu dartay property ka')
      }
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage('')
      }, 3000)
      
      fetchProperties()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save property')
    }
  }

  const handleEdit = (property) => {
    setEditingId(property.id)
    // Calculate area for farms when editing
    if (property.property_type === 'Farm' && property.acre) {
      const hectares = parseFloat(property.acre) || 0
      const squareMeters = hectares * 10000
      setCalculatedArea(squareMeters)
      
      // Calculate width and height for display (even though hidden)
      const sideLength = Math.sqrt(squareMeters)
      setFormData({
        member_id: property.member_id,
        property_type: property.property_type,
        location: property.location || '',
        width: sideLength.toString(),
        length: sideLength.toString(),
        acre: property.acre || '',
        description: property.description || ''
      })
    } else {
      setCalculatedArea(0)
      setFormData({
        member_id: property.member_id,
        property_type: property.property_type,
        location: property.location || '',
        width: property.width || '',
        length: property.length || '',
        acre: property.acre || '',
        description: property.description || ''
      })
    }
    
    setAdding(true)
  }

  const handleDelete = async (id) => {
    setDeletingProperty(properties.find(p => p.id === id))
  }

  const confirmDelete = async () => {
    if (!deletingProperty) return
    
    try {
      await axios.delete(`http://localhost:5000/api/properties/${deletingProperty.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      setSuccessMessage('Si sax ayad u tirtay property ka')
      setTimeout(() => {
        setSuccessMessage('')
      }, 3000)
      
      fetchProperties()
    } catch (err) {
      setError('Failed to delete property')
    } finally {
      setDeletingProperty(null)
    }
  }

  const cancelDelete = () => {
    setDeletingProperty(null)
  }

  const closeAddModal = () => {
    setAdding(false)
    setEditingId(null)
    setCalculatedArea(0)
    setFormData({
      member_id: '',
      property_type: 'Home',
      location: '',
      width: '',
      length: '',
      acre: '',
      description: ''
    })
  }

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Properties Management</h1>
        {!adding && !editingId && canWrite && (
          <button
            onClick={() => setAdding(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
          >
            Add New Property
          </button>
        )}
        {!canWrite && (
          <div className="text-sm text-gray-500 italic">
            Read-only access: You can view but not modify properties
          </div>
        )}
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {successMessage && <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">{successMessage}</div>}

      {/* Add/Edit Property Modal */}
      {adding && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">{editingId ? 'Edit Property' : 'Add New Property'}</h2>
                <button
                  onClick={closeAddModal}
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Member</label>
                  <select
                    name="member_id"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.member_id}
                    onChange={handleInputChange}
                  >
                    <option value="">Select Member</option>
                    {members.map(member => (
                      <option key={member.id} value={member.id}>
                        {member.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Property Type</label>
                  <select
                    name="property_type"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.property_type}
                    onChange={handleInputChange}
                  >
                    <option value="Home">Home</option>
                    <option value="Farm">Farm</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    name="location"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.location}
                    onChange={handleInputChange}
                  />
                </div>
                {formData.property_type === 'Home' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Width (meters)</label>
                      <input
                        type="number"
                        name="width"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.width}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Length (meters)</label>
                      <input
                        type="number"
                        name="length"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.length}
                        onChange={handleInputChange}
                      />
                    </div>
                  </>
                )}
                {formData.property_type === 'Farm' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hectares</label>
                      <input
                        type="number"
                        name="acre"
                        step="0.01"
                        required={formData.property_type === 'Farm'}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.acre}
                        onChange={handleInputChange}
                        placeholder="Enter hectares (e.g., 2.5)"
                      />
                      <p className="text-xs text-gray-500 mt-1">1 hectare = 100m × 100m = 10,000 square meters</p>
                    </div>
                    {calculatedArea > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Square Meters</label>
                        <div className="w-full px-3 py-2 bg-blue-50 border border-blue-200 rounded-md text-blue-900 font-medium">
                          {calculatedArea.toLocaleString()} square meters
                        </div>
                        <p className="text-xs text-blue-600 mt-1">
                          {formData.acre} hectare{parseFloat(formData.acre) !== 1 ? 's' : ''} = {calculatedArea.toLocaleString()} m²
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Calculated as: {Math.sqrt(calculatedArea).toFixed(2)}m × {Math.sqrt(calculatedArea).toFixed(2)}m square
                        </p>
                      </div>
                    )}
                  </>
                )}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    name="description"
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.description}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="md:col-span-2 flex space-x-3">
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                  >
                    {editingId ? 'Update Property' : 'Add Property'}
                  </button>
                  <button
                    type="button"
                    onClick={closeAddModal}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                </div>
              </form>
              {error && <div className="mt-4 text-red-600 text-sm">{error}</div>}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Width (m)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Height (m)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Area</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {properties.map((property) => (
              <tr key={property.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {property.member_name || members.find(m => m.id === property.member_id)?.full_name || 'Unknown'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {property.property_type}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {property.location}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {property.width ? parseFloat(property.width).toFixed(2) : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {property.length ? parseFloat(property.length).toFixed(2) : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {property.width && property.length ? (
                    <div>
                      <span className="font-medium">
                        {(parseFloat(property.width) * parseFloat(property.length)).toLocaleString()} m²
                      </span>
                      {property.property_type === 'Farm' && property.acre && (
                        <div className="text-xs text-gray-400">
                          ({property.acre} hectares)
                        </div>
                      )}
                    </div>
                  ) : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  <button
                    onClick={() => setViewingProperty(property)}
                    className="text-blue-600 hover:text-blue-900"
                    title="View Details"
                  >
                    👁️ View
                  </button>
                  {canWrite && (
                    <>
                      <button
                        onClick={() => handleEdit(property)}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(property.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Property View Modal */}
      {viewingProperty && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Property Details</h2>
              <button
                onClick={() => setViewingProperty(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ×
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Member Name</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">
                    {viewingProperty.member_name || members.find(m => m.id === viewingProperty.member_id)?.full_name || 'Unknown'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Property Type</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingProperty.property_type}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Location</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingProperty.location || 'Not provided'}</p>
                </div>
                
                {viewingProperty.property_type === 'Home' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Width (meters)</label>
                      <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingProperty.width || 'Not provided'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Length (meters)</label>
                      <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingProperty.length || 'Not provided'}</p>
                    </div>
                    
                    {viewingProperty.width && viewingProperty.length && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Total Area</label>
                        <p className="mt-1 text-sm text-gray-900 bg-blue-50 border border-blue-200 p-2 rounded font-medium text-blue-900">
                          {(parseFloat(viewingProperty.width) * parseFloat(viewingProperty.length)).toLocaleString()} square meters
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
              
              <div className="space-y-4">
                {viewingProperty.property_type === 'Farm' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Hectares</label>
                      <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingProperty.acre || 'Not provided'}</p>
                    </div>
                    
                    {viewingProperty.acre && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Total Square Meters</label>
                        <p className="mt-1 text-sm text-gray-900 bg-blue-50 border border-blue-200 p-2 rounded font-medium text-blue-900">
                          {(parseFloat(viewingProperty.acre) * 10000).toLocaleString()} square meters
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          {viewingProperty.acre} hectare{parseFloat(viewingProperty.acre) !== 1 ? 's' : ''} = {(parseFloat(viewingProperty.acre) * 10000).toLocaleString()} m²
                        </p>
                      </div>
                    )}
                  </>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded min-h-[80px]">{viewingProperty.description || 'No description provided'}</p>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end space-x-3">
              {canWrite && (
                <button
                  onClick={() => {
                    setViewingProperty(null)
                    handleEdit(viewingProperty)
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                >
                  Edit Property
                </button>
              )}
              <button
                onClick={() => setViewingProperty(null)}
                className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProperty && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">Xaqiiji Tirista</h3>
                <p className="text-sm text-gray-500">Ficilkan lama celin karo</p>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Ma rabtaa inad tirirtid property kan?</span>
              </p>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Nooca:</span> {deletingProperty.property_type}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Goobta:</span> {deletingProperty.location || 'Not specified'}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Milkiilaha:</span> {deletingProperty.member_name || members.find(m => m.id === deletingProperty.member_id)?.full_name || 'Unknown'}
                </p>
              </div>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
              >
                Haa, Tirtir
              </button>
              <button
                onClick={cancelDelete}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md font-medium transition-colors"
              >
                Maya, Jooji
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Properties