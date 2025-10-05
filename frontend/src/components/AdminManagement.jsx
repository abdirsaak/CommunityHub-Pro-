import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { authFetch, getAuthToken } from '../utils/auth'

const AdminManagement = () => {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [adminToDelete, setAdminToDelete] = useState(null)
  const [editingAdmin, setEditingAdmin] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    pagePermissions: {
      dashboard: 'read',
      members: 'read',
      properties: 'read',
      contributions: 'none',
      'member-report': 'none', // Added member-report permission
      communication: 'none',
      admin: 'none'
    }
  })

  const navigate = useNavigate()
  const token = getAuthToken()

  const pages = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'members', label: 'Members Management' },
    { id: 'properties', label: 'Properties Management' },
    { id: 'contributions', label: 'Contributions' },
    { id: 'member-report', label: 'Payment Report' }, // Added payment report page
    { id: 'communication', label: 'Communication' },
    { id: 'admin', label: 'Admin Management' }
  ]

  const permissionLevels = [
    { value: 'none', label: 'No Access' },
    { value: 'read', label: 'Read Only' },
    { value: 'write', label: 'Read & Write' },
    { value: 'full_access', label: 'Full Access' }
  ]

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    try {
      const response = await authFetch('http://localhost:5000/api/admin/list', {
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      const url = editingAdmin 
        ? `http://localhost:5000/api/admin/${editingAdmin.admin_id || editingAdmin.id}`
        : 'http://localhost:5000/api/admin/create'
      
      const method = editingAdmin ? 'PUT' : 'POST'

      // Convert page permissions to the new permission format
      const permissions = []
      Object.entries(formData.pagePermissions).forEach(([page, level]) => {
        if (level !== 'none') {
          permissions.push(`${page}:${level}`)
        }
      })

      const submitData = {
        ...formData,
        permissions: permissions.join(',')
      }

      if (editingAdmin && !submitData.password) {
        delete submitData.password
      }

      const response = await authFetch(url, {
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
        pagePermissions: {
          dashboard: 'read',
          members: 'read',
          properties: 'read',
          contributions: 'none',
          'member-report': 'none', // Added member-report permission
          communication: 'none',
          admin: 'none'
        }
      })
      fetchAdmins()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to save admin')
    }
  }

  const handleEdit = (admin) => {
    console.log('Editing admin:', admin) // Debug log
    // Convert current permissions string to page permissions object
    const pagePermissions = {
      dashboard: 'none',
      members: 'none',
      properties: 'none',
      contributions: 'none',
      'member-report': 'none', // Added member-report permission
      communication: 'none',
      admin: 'none'
    }

    if (admin.permissions) {
      admin.permissions.split(',').forEach(perm => {
        const [page, level] = perm.split(':')
        if (page && level) {
          pagePermissions[page] = level
        }
      })
    }

    setEditingAdmin(admin)
    setFormData({
      username: admin.username,
      password: '',
      full_name: admin.full_name,
      email: admin.email,
      pagePermissions
    })
    setShowCreateForm(true)
    setError('')
  }

  const handleDelete = (admin) => {
    setAdminToDelete(admin)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!adminToDelete) return

    try {
      const response = await fetch(`http://localhost:5000/api/admin/${adminToDelete.admin_id || adminToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to delete admin')
      }

      setSuccess('Administrator deleted successfully')
      fetchAdmins()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to delete admin')
    } finally {
      setShowDeleteModal(false)
      setAdminToDelete(null)
    }
  }

  const formatPermissions = (permissionString) => {
    return permissionString.split(',').map(perm => {
      const [page, level] = perm.split(':')
      return `${page} (${level})`
    }).join(', ')
  }

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>

  return (
    <>
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Administrator Management</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Create New Admin
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">{success}</div>}

      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[800px] shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingAdmin ? 'Edit Admin' : 'Create New Admin'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      name="password"
                      required={!editingAdmin}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={editingAdmin ? '(Leave blank to keep current)' : ''}
                    />
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-lg font-medium mb-3">Page Permissions</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {pages.map(page => (
                      <div key={page.id} className="border p-3 rounded-md">
                        <label className="block text-sm font-medium text-gray-700 mb-2">{page.label}</label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={formData.pagePermissions[page.id]}
                          onChange={(e) => {
                            const newPagePermissions = {
                              ...formData.pagePermissions,
                              [page.id]: e.target.value
                            }
                            setFormData(prev => ({
                              ...prev,
                              pagePermissions: newPagePermissions
                            }))
                          }}
                        >
                          {permissionLevels.map(level => (
                            <option key={level.value} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false)
                      setEditingAdmin(null)
                      setFormData({
                        username: '',
                        password: '',
                        full_name: '',
                        email: '',
                        pagePermissions: {
                          dashboard: 'read',
                          members: 'read',
                          properties: 'read',
                          contributions: 'none',
                          communication: 'none',
                          admin: 'none'
                        }
                      })
                    }}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                  >
                    {editingAdmin ? 'Update Admin' : 'Create Admin'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Confirm Delete
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete administrator <strong>{adminToDelete?.full_name}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-center space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setAdminToDelete(null)
                  }}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {admins.map(admin => (
              <tr key={admin.admin_id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  {admin.full_name}
                  {admin.is_main_admin && (
                    <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      Main Admin
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{admin.username}</td>
                <td className="px-6 py-4 whitespace-nowrap">{admin.email}</td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    {admin.is_main_admin ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Full System Access
                      </span>
                    ) : (
                      formatPermissions(admin.permissions)
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {!admin.is_main_admin ? (
                    <>
                      <button 
                        onClick={() => handleEdit(admin)}
                        className="text-indigo-600 hover:text-indigo-900 mr-3"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(admin)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <span className="text-gray-500 italic text-sm">
                      Main Administrator
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </>
  )
}

export default AdminManagement