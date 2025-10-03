import { useState, useEffect } from 'react'
import axios from 'axios'
import { authFetch, getAuthToken } from '../utils/auth'

const Members = () => {
  const [members, setMembers] = useState([])
  const [filteredMembers, setFilteredMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    full_name: '',
    age: '',
    email: '',
    phone_number: '',
    address: '',
    occupation_type: '',
    relationship_status: '',
    education_status: ''
  })
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [userPermissions, setUserPermissions] = useState([])
  const [canWrite, setCanWrite] = useState(false)
  const [deletingMember, setDeletingMember] = useState(null)
  const [viewingMember, setViewingMember] = useState(null)
  const [connectionTest, setConnectionTest] = useState('')

  const API_BASE_URL = 'http://localhost:5000'
  const FALLBACK_URLS = ['http://localhost:5000']
  const token = getAuthToken()

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null
    if (imageUrl.startsWith('http')) return imageUrl
    // Handle URL encoding for spaces and special characters
    const encodedUrl = imageUrl.split('/').map(segment => encodeURIComponent(segment)).join('/')
    return `${API_BASE_URL}${encodedUrl}`
  }
  
  const robustFetch = async (endpoint, options) => {
    const urls = FALLBACK_URLS.map(baseUrl => `${baseUrl}${endpoint}`)
    
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i]
      console.log(`Trying URL ${i + 1}/${urls.length}: ${url}`)
      
      try {
        const response = await authFetch(url, options)
        console.log(`✓ Success with ${url}`)
        return response
      } catch (error) {
        console.log(`✗ Failed with ${url}:`, error.message)
        if (i === urls.length - 1) {
          // Last URL failed, throw the error
          throw error
        }
        // Continue to next URL
      }
    }
  }
  
  useEffect(() => {
    if (!token) {
      setError('No authentication token found. Please login again.')
      return
    }
    console.log('Token found:', token ? 'Yes (length: ' + token.length + ')' : 'No')
    
    // Check user permissions
    checkUserPermissions()
    fetchMembers()
  }, [])

  useEffect(() => {
    // Filter members based on search term (name or phone)
    let filtered = members
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(member => 
        (member.full_name && member.full_name.toLowerCase().includes(term)) ||
        (member.phone_number && member.phone_number.includes(term))
      )
    }
    
    setFilteredMembers(filtered)
  }, [members, searchTerm])

  const checkUserPermissions = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/permissions', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setUserPermissions(data.permissions)
        
        // Check if user can write to members
        const hasWriteAccess = data.permissions.some(p => {
          if (p === 'admin') return true
          if (p.includes(':')) {
            const [page, level] = p.split(':')
            return page === 'members' && (level === 'write' || level === 'full_access')
          }
          return false
        })
        setCanWrite(hasWriteAccess)
        console.log('Members write access:', hasWriteAccess)
      }
    } catch (err) {
      console.error('Failed to fetch permissions:', err)
    }
  }

  const fetchMembers = async () => {
    try {
      setError('')
      const response = await axios.get(`${API_BASE_URL}/api/members`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMembers(response.data)
      console.log('Members fetched successfully:', response.data.length, 'members')
    } catch (err) {
      console.error('Error fetching members:', err)
      const errorMessage = err.response?.data?.message || 'Failed to fetch members'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    console.log('Starting member submission...')
    console.log('Current token:', token)
    console.log('Backend URL:', `${API_BASE_URL}/api/members`)

    // Validate required fields
    if (!formData.full_name.trim()) {
      setError('Full name is required')
      return
    }
    if (!formData.age || formData.age < 1) {
      setError('Valid age is required')
      return
    }

    // Try both FormData and JSON approaches
    let success = false
    
    // Method 1: Try FormData (for file uploads)
    if (selectedImage || !success) {
      console.log('Attempting FormData approach...')
      
      const submitData = new FormData()
      Object.keys(formData).forEach(key => {
        if (formData[key] !== '' && formData[key] !== null) {
          submitData.append(key, formData[key])
          console.log(`Added to FormData: ${key} = ${formData[key]}`)
        }
      })
      if (selectedImage) {
        submitData.append('image', selectedImage)
        console.log('Added image to FormData:', selectedImage.name)
      }
      
      console.log('About to call tryFormDataSubmission...')
      try {
        success = await tryFormDataSubmission(submitData)
        console.log('FormData submission result:', success)
      } catch (error) {
        console.error('FormData submission threw error:', error)
        success = false
      }
    }
    
    // Method 2: Try JSON approach (fallback)
    if (!success && !selectedImage) {
      console.log('FormData failed, trying JSON approach...')
      success = await tryJsonSubmission()
    }
    
    if (success) {
      // Reset form and refresh data
      const isUpdate = editingId !== null
      
      setEditingId(null)
      setAdding(false)
      
      setFormData({
        full_name: '',
        age: '',
        email: '',
        phone_number: '',
        address: '',
        occupation_type: '',
        relationship_status: '',
        education_status: ''
      })
      setSelectedImage(null)
      setImagePreview(null)
      
      // Show success message
      if (isUpdate) {
        setSuccessMessage('Si sax ayad ugu bedeshay member ka')
      } else {
        setSuccessMessage('Si sax ayad ugu dartay member ka')
      }
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage('')
      }, 3000)
      
      await fetchMembers()
    }
  }
  
  const tryFormDataSubmission = async (submitData) => {
    try {
      console.log('=== Starting FormData Submission ===')
      console.log('Trying FormData fetch API...')
      console.log('Token:', token ? token.substring(0, 20) + '...' : 'No token')
      
      const requestUrl = editingId ? `${API_BASE_URL}/api/members/${editingId}` : `${API_BASE_URL}/api/members`
      const method = editingId ? 'PUT' : 'POST'
      
      console.log('Request details:')
      console.log('- URL:', requestUrl)
      console.log('- Method:', method)
      console.log('- FormData keys:', Array.from(submitData.keys()))
      
      const fetchOptions = {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: submitData
      }
      
      console.log('Fetch options prepared:', {
        method: fetchOptions.method,
        headers: fetchOptions.headers,
        bodyType: typeof fetchOptions.body
      })
      
      console.log('About to make FormData fetch request...')
      
      // Add timeout to prevent hanging
      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        console.log('Fetch request timeout after 30 seconds')
        controller.abort()
      }, 30000)
      
      const response = await fetch(requestUrl, {
        ...fetchOptions,
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      console.log('Fetch request completed!')
      
      console.log('Response received:')
      console.log('- Status:', response.status)
      console.log('- Status Text:', response.statusText)
      console.log('- OK:', response.ok)
      console.log('- Headers:', Object.fromEntries(response.headers.entries()))
      
      if (!response.ok) {
        console.log('Response not OK, reading error text...')
        const errorText = await response.text()
        console.error('FormData error response:', errorText)
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }
      
      console.log('Response OK, parsing JSON...')
      const responseData = await response.json()
      console.log('FormData member saved successfully:', responseData)
      console.log('=== FormData Submission Successful ===')
      return true
      
    } catch (err) {
      console.error('=== FormData Submission Failed ===')
      console.error('Error type:', err.name)
      console.error('Error message:', err.message)
      console.error('Full error:', err)
      
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        console.error('Network fetch failure detected')
        setError('Network error with FormData approach. Will try alternative method.')
      } else if (err.name === 'SyntaxError') {
        console.error('JSON parsing error - server may have returned non-JSON response')
        setError('Server response error. Please check server logs.')
      } else {
        console.error('Other error type:', err.name)
        setError('FormData submission error: ' + err.message)
      }
      return false
    }
  }
  
  const tryJsonSubmission = async () => {
    try {
      console.log('Trying JSON fetch API...')
      
      const requestUrl = editingId ? `${API_BASE_URL}/api/members/${editingId}` : `${API_BASE_URL}/api/members`
      const method = editingId ? 'PUT' : 'POST'
      
      // Convert form data to JSON (no file upload in this method)
      const jsonData = {
        full_name: formData.full_name,
        age: parseInt(formData.age),
        email: formData.email || null,
        phone_number: formData.phone_number || null,
        address: formData.address || null,
        occupation_type: formData.occupation_type || null,
        has_paid: formData.has_paid
      }
      
      console.log('JSON data:', jsonData)
      
      const response = await fetch(requestUrl, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(jsonData)
      })
      
      console.log('JSON Response:')
      console.log('- Status:', response.status)
      console.log('- Status Text:', response.statusText)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('JSON error response:', errorText)
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }
      
      const responseData = await response.json()
      console.log('JSON member saved successfully:', responseData)
      return true
      
    } catch (err) {
      console.error('JSON submission failed:', err)
      setError('Failed to save member: ' + err.message)
      return false
    }
  }

  const handleEdit = (member) => {
    setEditingId(member.id)
    setFormData({
      full_name: member.full_name,
      age: member.age,
      email: member.email || '',
      phone_number: member.phone_number || '',
      address: member.address || '',
      occupation_type: member.occupation_type || '',
      relationship_status: member.relationship_status || '',
      education_status: member.education_status || ''
    })
    setImagePreview(getImageUrl(member.member_image_url))
    setAdding(true)
  }

  const handleAddNewClick = () => {
    setEditingId(null)
    setFormData({
      full_name: '',
      age: '',
      email: '',
      phone_number: '',
      address: '',
      occupation_type: '',
      relationship_status: '',
      education_status: ''
    })
    setSelectedImage(null)
    setImagePreview(null)
    setAdding(true)
  }

  const handleCancel = () => {
    setAdding(false)
    setEditingId(null)
    setFormData({
      full_name: '',
      age: '',
      email: '',
      phone_number: '',
      address: '',
      occupation_type: '',
      relationship_status: '',
      education_status: ''
    })
    setSelectedImage(null)
    setImagePreview(null)
  }

  const handleDelete = async (id) => {
    setDeletingMember(filteredMembers.find(m => m.id === id))
  }

  const confirmDelete = async () => {
    if (!deletingMember) return
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/members/${deletingMember.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (response.ok) {
        setSuccessMessage('Si sax ayad u tirtay member ka')
        setTimeout(() => {
          setSuccessMessage('')
        }, 3000)
        fetchMembers()
      } else {
        setError('Failed to delete member')
      }
    } catch (err) {
      setError('Failed to delete member')
    } finally {
      setDeletingMember(null)
    }
  }

  const cancelDelete = () => {
    setDeletingMember(null)
  }

  
  const testConnection = async () => {
    setConnectionTest('Testing connection...')
    try {
      // Test 1: Simple test endpoint
      console.log('Testing basic connectivity to:', `${API_BASE_URL}/test`)
      const testResponse = await fetch(`${API_BASE_URL}/test`, {
        method: 'GET'
      })
      
      if (testResponse.ok) {
        const testData = await testResponse.json()
        setConnectionTest('✓ Basic connection successful! Testing API...')
        
        // Test 2: Login endpoint
        const loginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'admin', password: 'admin123' })
        })
        
        if (loginResponse.ok) {
          const loginData = await loginResponse.json()
          setConnectionTest('✓ Backend and API working perfectly!')
          
          // Test 3: Member endpoint
          const testToken = loginData.access_token
          const membersResponse = await fetch(`${API_BASE_URL}/api/members`, {
            headers: { 'Authorization': `Bearer ${testToken}` }
          })
          
          if (membersResponse.ok) {
            setConnectionTest('✓ All endpoints working! Member creation should work now.')
          } else {
            setConnectionTest('✗ Members API failed: ' + membersResponse.status)
          }
        } else {
          setConnectionTest('✗ Login API failed: ' + loginResponse.status)
        }
      } else {
        setConnectionTest('✗ Basic connection failed: ' + testResponse.status + ' - ' + testResponse.statusText)
      }
    } catch (err) {
      setConnectionTest('✗ Connection test failed: ' + err.message)
      console.error('Connection test error:', err)
    }
  }

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Members Management</h1>
        {canWrite && (
          <div className="flex space-x-3">
            <button
              onClick={async () => {
                console.log('Testing basic connectivity...')
                setConnectionTest('Testing connectivity...')
                
                for (const baseUrl of FALLBACK_URLS) {
                  try {
                    console.log(`Testing ${baseUrl}/test...`)
                    const response = await fetch(`${baseUrl}/test`)
                    if (response.ok) {
                      const data = await response.json()
                      console.log(`✓ ${baseUrl} works:`, data)
                      setConnectionTest(`✓ ${baseUrl} is accessible!`)
                      return
                    } else {
                      console.log(`✗ ${baseUrl} returned ${response.status}`)
                    }
                  } catch (error) {
                    console.log(`✗ ${baseUrl} failed:`, error.message)
                  }
                }
                setConnectionTest('✗ All URLs failed - backend not accessible')
              }}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm"
            >
              Test URLs
            </button>
            <button
              onClick={() => {
                console.log('Direct test button clicked')
                // Test direct FormData submission
                const testSubmission = async () => {
                  try {
                    const testToken = localStorage.getItem('token')
                    const testData = new FormData()
                    testData.append('full_name', 'Button Test User')
                    testData.append('age', '30')
                    testData.append('email', 'buttontest@example.com')
                    testData.append('has_paid', 'false')
                    
                    console.log('Making direct test request with robust fetch...')
                    const response = await robustFetch('/api/members', {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${testToken}` },
                      body: testData
                    })
                    
                    console.log('Direct button test result:', response.status, response.ok)
                    if (response.ok) {
                      const data = await response.json()
                      console.log('Direct button test SUCCESS:', data)
                      setConnectionTest('✓ Direct button test worked!')
                      // Clean up
                      fetch(`${API_BASE_URL}/api/members/${data.member.id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${testToken}` }
                      })
                    } else {
                      console.log('Direct button test FAILED')
                      setConnectionTest('✗ Direct button test failed: ' + response.status)
                    }
                  } catch (err) {
                    console.error('Direct button test ERROR:', err)
                    setConnectionTest('✗ Direct button test error: ' + err.message)
                  }
                }
                testSubmission()
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm"
            >
              Test Direct Submit
            </button>
            <button
              onClick={handleAddNewClick}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add New Member
            </button>
          </div>
        )}
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Search Input */}
      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Search by Name or Phone</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter name or phone number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Add/Edit Member Modal */}
      {adding && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingId ? 'Edit Member' : 'Add New Member'}
              </h2>
              <button
                onClick={handleCancel}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Age *</label>
                <input
                  type="number"
                  name="age"
                  required
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.age}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  name="phone_number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.phone_number}
                  onChange={handleInputChange}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea
                  name="address"
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.address}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occupation Type</label>
                <select
                  name="occupation_type"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.occupation_type}
                  onChange={handleInputChange}
                >
                  <option value="">Select Occupation Type</option>
                  <option value="Employed">Employed</option>
                  <option value="Non employed">Non employed</option>
                  <option value="Farmer">Farmer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Relationship Status</label>
                <select
                  name="relationship_status"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.relationship_status}
                  onChange={handleInputChange}
                >
                  <option value="">Select Relationship Status</option>
                  <option value="Married">Married</option>
                  <option value="Unmarried">Unmarried</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Education Status</label>
                <select
                  name="education_status"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.education_status}
                  onChange={handleInputChange}
                >
                  <option value="">Select Education Status</option>
                  <option value="Bachelor">Bachelor</option>
                  <option value="Master">Master</option>
                  <option value="PHD">PHD</option>
                  <option value="School">School</option>
                  <option value="Not educated">Not educated</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Member Image</label>
                <input
                  type="file"
                  name="image"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {imagePreview && (
                  <div className="mt-2">
                    <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded" />
                  </div>
                )}
              </div>
              <div className="md:col-span-2 flex space-x-3">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                >
                  {editingId ? 'Update Member' : 'Add Member'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Image</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredMembers.map((member) => (
              <tr key={member.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {member.full_name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {member.age}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {member.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {member.phone_number}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {member.address}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    member.has_paid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {member.has_paid ? 'Paid' : 'Not Paid'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {member.member_image_url ? (
                    <img src={getImageUrl(member.member_image_url)} alt="Member" className="w-12 h-12 object-cover rounded" />
                  ) : (
                    'No Image'
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  <button
                    onClick={() => setViewingMember(member)}
                    className="text-blue-600 hover:text-blue-900"
                    title="View Details"
                  >
                    👁️ View
                  </button>
                  {canWrite && (
                    <>
                      <button
                        onClick={() => handleEdit(member)}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(member.id)}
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

      {/* Member View Modal */}
      {viewingMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Member Details</h2>
              <button
                onClick={() => setViewingMember(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ×
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Member Image */}
              <div className="flex justify-center">
                {viewingMember.member_image_url ? (
                  <img 
                    src={getImageUrl(viewingMember.member_image_url)} 
                    alt={viewingMember.full_name}
                    className="w-48 h-48 object-cover rounded-lg border"
                  />
                ) : (
                  <div className="w-48 h-48 bg-gray-200 rounded-lg border flex items-center justify-center">
                    <span className="text-gray-500">No Image</span>
                  </div>
                )}
              </div>
              
              {/* Member Information */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Full Name</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.full_name}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Age</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.age}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.email || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.phone_number || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.address || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Occupation Type</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.occupation_type || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Relationship Status</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.relationship_status || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Education Status</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">{viewingMember.education_status || 'Not provided'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Payment Status</label>
                  <p className="mt-1">
                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                      viewingMember.has_paid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {viewingMember.has_paid ? 'Paid' : 'Not Paid'}
                    </span>
                  </p>
                </div>
                
                {viewingMember.registration_date && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Registration Date</label>
                    <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">
                      {new Date(viewingMember.registration_date).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setViewingMember(null)
                  handleEdit(viewingMember)
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
              >
                Edit Member
              </button>
              <button
                onClick={() => setViewingMember(null)}
                className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingMember && (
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
                <span className="font-semibold">Ma rabtaa inad tirirtid memberkan?</span>
              </p>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Magaca:</span> {deletingMember.full_name}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Da'da:</span> {deletingMember.age} sanno
                </p>
                {deletingMember && deletingMember.email && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Email:</span> {deletingMember.email}
                  </p>
                )}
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

export default Members