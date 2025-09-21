import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const AdminManagement = () => {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    permissions: 'dashboard,members'
  })
  const navigate = useNavigate()

  const token = localStorage.getItem('token')

  const pagePermissions = [
    { value: 'dashboard', label: 'Dashboard' },
    { value: 'members', label: 'Members' },
    { value: 'properties', label: 'Properties' },
    { value: 'contributions', label: 'Contributions' },
    { value: 'communication', label: 'Communication' },
    { value: 'admin', label: 'Admin Management' }
  ]

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/list', {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (!response.ok) {
        if (response.status === 403) {
          setError('You do not have permission to access admin management')
          return
        }
        throw new Error('Failed to fetch admins')
      }
      
      const data = await response.json()
      setAdmins(data.admins)
    } catch (err) {
      setError(err.message || 'Failed to fetch admins')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handlePermissionChange = (permission) => {
    const currentPermissions = formData.permissions.split(',').filter(p => p.trim())
    if (currentPermissions.includes(permission)) {
      // Remove permission
      const updatedPermissions = currentPermissions.filter(p => p !== permission)
      setFormData(prev => ({
        ...prev,
        permissions: updatedPermissions.join(',')
      }))
    } else {
      // Add permission
      const updatedPermissions = [...currentPermissions, permission]
      setFormData(prev => ({
        ...prev,
        permissions: updatedPermissions.join(',')
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      const url = editingAdmin 
        ? `http://localhost:5000/api/admin/${editingAdmin.id}`
        : 'http://localhost:5000/api/admin/create'
      
      const method = editingAdmin ? 'PUT' : 'POST'
      
      const submitData = { ...formData }
      if (editingAdmin && !submitData.password) {
        delete submitData.password
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submitData)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to save admin')
      }
      
      const data = await response.json()
      setSuccess(data.message)
      setShowCreateForm(false)
      setEditingAdmin(null)
      setFormData({
        username: '',
        password: '',
        full_name: '',
        email: '',
        permissions: 'dashboard,members'
      })
      fetchAdmins()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to save admin')
    }
  }

  const handleEdit = (admin) => {
    setEditingAdmin(admin)
    setFormData({
      username: admin.username,
      password: '',
      full_name: admin.full_name,
      email: admin.email,
      permissions: admin.permissions
    })
    setShowCreateForm(true)
  }

  const handleDelete = async (adminId) => {
    if (!confirm('Are you sure you want to delete this admin?')) {
      return
    }

    try {
      const response = await fetch(`http://localhost:5000/api/admin/${adminId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to delete admin')
      }
      
      setSuccess('Admin deleted successfully')
      fetchAdmins()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to delete admin')
    }
  }

  const resetForm = () => {
    setShowCreateForm(false)
    setEditingAdmin(null)
    setFormData({
      username: '',
      password: '',
      full_name: '',
      email: '',
      permissions: 'dashboard,members'
    })
    setError('')
  }

  const getPermissionsList = (permissions) => {
    return permissions.split(',').map(p => {
      const permission = pagePermissions.find(perm => perm.value === p.trim())
      return permission ? permission.label : p.trim()
    }).join(', ')
  }

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Admin Management</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Create New Admin
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">{success}</div>}

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingAdmin ? 'Edit Admin' : 'Create New Admin'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                  <input
                    type="text"
                    name="username"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.username}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password {editingAdmin && '(leave blank to keep current)'}
                  </label>
                  <input
                    type="password"
                    name="password"
                    required={!editingAdmin}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.password}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    name="full_name"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.full_name}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Page Permissions</label>
                  <div className="space-y-2">
                    {pagePermissions.map(permission => (
                      <label key={permission.value} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={formData.permissions.split(',').includes(permission.value)}
                          onChange={() => handlePermissionChange(permission.value)}
                          className="mr-2"
                        />
                        <span className="text-sm text-gray-700">{permission.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    {editingAdmin ? 'Update Admin' : 'Create Admin'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Admins Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Admin Details
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Permissions
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {admins.map((admin) => (
              <tr key={admin.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{admin.full_name}</div>
                    <div className="text-sm text-gray-500">@{admin.username}</div>
                    <div className="text-sm text-gray-500">{admin.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    {getPermissionsList(admin.permissions)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button
                    onClick={() => handleEdit(admin)}
                    className="text-blue-600 hover:text-blue-900 mr-3"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(admin.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {admins.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No admins found
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminManagement