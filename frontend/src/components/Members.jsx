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
    education_status: '',
    country: 'Somali',
    gender: ''  // Add gender field
  })
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [userPermissions, setUserPermissions] = useState([])
  const [canWrite, setCanWrite] = useState(false)
  const [deletingMember, setDeletingMember] = useState(null)
  const [viewingMember, setViewingMember] = useState(null)
  const [connectionTest, setConnectionTest] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [memberToDelete, setMemberToDelete] = useState(null)

  // Payment amount states
  const [paymentAmounts, setPaymentAmounts] = useState([])
  const [selectedAmount, setSelectedAmount] = useState('')
  const [showAmountModal, setShowAmountModal] = useState(false)
  const [newAmountForm, setNewAmountForm] = useState({ amount: '', description: '', is_default: false })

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
  
  // Fetch payment amounts
  const fetchPaymentAmounts = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/contributions/payment-amounts`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPaymentAmounts(response.data)
      
      // Set default amount if available
      const defaultAmount = response.data.find(pa => pa.is_default)
      if (defaultAmount) {
        setSelectedAmount(defaultAmount.amount.toString())
      } else if (response.data.length > 0) {
        setSelectedAmount(response.data[0].amount.toString())
      }
    } catch (err) {
      console.error('Failed to fetch payment amounts:', err)
    }
  }

  // Cleanup old entries in localStorage (older than 30 days)
  const cleanupOldPaymentAmounts = () => {
    try {
      const memberPayments = JSON.parse(localStorage.getItem('memberPaymentAmounts') || '{}');
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      let updated = false;
      for (const memberId in memberPayments) {
        const entry = memberPayments[memberId];
        if (entry.timestamp) {
          const entryDate = new Date(entry.timestamp);
          if (entryDate < thirtyDaysAgo) {
            delete memberPayments[memberId];
            updated = true;
          }
        }
      }
      
      if (updated) {
        localStorage.setItem('memberPaymentAmounts', JSON.stringify(memberPayments));
      }
    } catch (err) {
      console.error('Error cleaning up old payment amounts:', err);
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
    fetchPaymentAmounts() // Fetch payment amounts when component loads
    cleanupOldPaymentAmounts() // Clean up old entries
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
    
    // Validate payment amount is selected
    if (!selectedAmount) {
      setError('Please select a payment amount')
      return
    }

    // Try both FormData and JSON approaches
    let success = false
    let newMemberData = null;
    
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
        education_status: '',
        country: 'Somali',
        gender: ''  // Reset gender field
      })
      setSelectedAmount('') // Reset payment amount selection
      setSelectedImage(null)
      setImagePreview(null)
      
      // Show success message
      if (isUpdate) {
        setSuccessMessage('Si sax ayad ugu bedeshay member ka')
      } else {
        setSuccessMessage('Si sax ayad ugu dartay member ka. Payment amount selected: $' + selectedAmount)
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
      
      // Add preferred payment amount to the form data
      if (selectedAmount) {
        submitData.append('preferred_payment_amount', selectedAmount)
      }
      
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
      
      // Store the selected payment amount for this member in localStorage
      // This will persist the payment amount selection for future use
      if (!editingId && selectedAmount && responseData.member) {
        // For new members, store in the new format
        const memberPaymentData = {
          memberId: responseData.member.id,
          amount: selectedAmount,
          timestamp: new Date().toISOString()
        };
        
        // Get existing payment amounts from localStorage
        const existingPayments = JSON.parse(localStorage.getItem('memberPaymentAmounts') || '{}');
        
        // Add or update this member's payment amount
        existingPayments[responseData.member.id] = memberPaymentData;
        
        // Save back to localStorage
        localStorage.setItem('memberPaymentAmounts', JSON.stringify(existingPayments));
        
        // Also store for immediate use in Contributions page
        localStorage.setItem('newMemberForPayment', JSON.stringify({
          member: responseData.member,
          amount: selectedAmount
        }));
      } else if (editingId && selectedAmount) {
        // For existing members being updated, also update their payment amount
        const memberPaymentData = {
          memberId: editingId,
          amount: selectedAmount,
          timestamp: new Date().toISOString()
        };
        
        // Get existing payment amounts from localStorage
        const existingPayments = JSON.parse(localStorage.getItem('memberPaymentAmounts') || '{}');
        
        // Add or update this member's payment amount
        existingPayments[editingId] = memberPaymentData;
        
        // Save back to localStorage
        localStorage.setItem('memberPaymentAmounts', JSON.stringify(existingPayments));
      }
      
      return true
      
    } catch (err) {
      console.error('=== FormData Submission Failed ===')
      console.error('Error type:', err.name)
      console.error('Error message:', err.message)
      console.error('Full error:', err)
      
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        console.error('Network fetch failure detected')
        setError('Network error with FormData approach. Please check your connection.')
      } else if (err.name === 'SyntaxError') {
        console.error('JSON parsing error - server may have returned non-JSON response')
        setError('Server response error. Please check server logs.')
      } else {
        console.error('Other error type:', err.name)
        setError(err.message || 'Failed to submit member data')
      }
      return false
    }
  }
  
  const tryJsonSubmission = async () => {
    try {
      console.log('=== Starting JSON Submission ===')
      console.log('Trying JSON axios approach...')
      console.log('Token:', token ? token.substring(0, 20) + '...' : 'No token')
      
      const requestUrl = editingId ? `${API_BASE_URL}/api/members/${editingId}` : `${API_BASE_URL}/api/members`
      const method = editingId ? 'put' : 'post'
      
      console.log('Request details:')
      console.log('- URL:', requestUrl)
      console.log('- Method:', method)
      console.log('- Data:', formData)
      
      // Add preferred payment amount to the data
      const requestData = {
        ...formData,
        preferred_payment_amount: selectedAmount
      };
      
      const response = await axios({
        method: method,
        url: requestUrl,
        data: requestData,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      console.log('JSON member saved successfully:', response.data)
      console.log('=== JSON Submission Successful ===')
      
      // Store the selected payment amount for this member in localStorage
      // This will persist the payment amount selection for future use
      if (!editingId && selectedAmount && response.data.member) {
        // For new members, store in the new format
        const memberPaymentData = {
          memberId: response.data.member.id,
          amount: selectedAmount,
          timestamp: new Date().toISOString()
        };
        
        // Get existing payment amounts from localStorage
        const existingPayments = JSON.parse(localStorage.getItem('memberPaymentAmounts') || '{}');
        
        // Add or update this member's payment amount
        existingPayments[response.data.member.id] = memberPaymentData;
        
        // Save back to localStorage
        localStorage.setItem('memberPaymentAmounts', JSON.stringify(existingPayments));
        
        // Also store for immediate use in Contributions page
        localStorage.setItem('newMemberForPayment', JSON.stringify({
          member: response.data.member,
          amount: selectedAmount
        }));
      } else if (editingId && selectedAmount) {
        // For existing members being updated, also update their payment amount
        const memberPaymentData = {
          memberId: editingId,
          amount: selectedAmount,
          timestamp: new Date().toISOString()
        };
        
        // Get existing payment amounts from localStorage
        const existingPayments = JSON.parse(localStorage.getItem('memberPaymentAmounts') || '{}');
        
        // Add or update this member's payment amount
        existingPayments[editingId] = memberPaymentData;
        
        // Save back to localStorage
        localStorage.setItem('memberPaymentAmounts', JSON.stringify(existingPayments));
      }
      
      return true
      
    } catch (err) {
      console.error('=== JSON Submission Failed ===')
      console.error('Error:', err)
      
      if (err.code === 'ERR_NETWORK') {
        console.error('Network error detected')
        setError('Network error with JSON approach. Please check your connection.')
      } else {
        const errorMessage = err.response?.data?.message || 'Failed to submit member data'
        console.error('Server error:', errorMessage)
        setError(errorMessage)
      }
      return false
    }
  }

  const handleEdit = (member) => {
    setEditingId(member.id)
    setFormData({
      full_name: member.full_name || '',
      age: member.age || '',
      email: member.email || '',
      phone_number: member.phone_number || '',
      address: member.address || '',
      occupation_type: member.occupation_type || '',
      relationship_status: member.relationship_status || '',
      education_status: member.education_status || '',
      country: member.country || 'Somali',
      gender: member.gender || ''  // Add gender field
    })
    setImagePreview(member.member_image_url ? getImageUrl(member.member_image_url) : null)
    setAdding(true)
  }

  const handleDelete = async (member) => {
    setMemberToDelete(member)
    setShowDeleteConfirm(true)
  }

  const confirmDelete = async () => {
    if (!memberToDelete) return

    setDeletingMember(memberToDelete.id)
    setShowDeleteConfirm(false)
    
    try {
      await axios.delete(`${API_BASE_URL}/api/members/${memberToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSuccessMessage('Member deleted successfully')
      setTimeout(() => setSuccessMessage(''), 3000)
      await fetchMembers()
    } catch (err) {
      console.error('Delete error:', err)
      setError(err.response?.data?.message || 'Failed to delete member')
    } finally {
      setDeletingMember(null)
      setMemberToDelete(null)
    }
  }

  const cancelDelete = () => {
    setShowDeleteConfirm(false)
    setMemberToDelete(null)
  }

  const handleView = (member) => {
    setViewingMember(member)
  }

  const closeModal = () => {
    setViewingMember(null)
  }

  const closeAddModal = () => {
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
      education_status: '',
      country: 'Somali',
      gender: ''  // Reset gender field
    })
    setSelectedAmount('') // Reset payment amount selection
    setSelectedImage(null)
    setImagePreview(null)
  }

  const testConnection = async () => {
    try {
      setConnectionTest('Testing...')
      const response = await fetch(`${API_BASE_URL}/test`)
      if (response.ok) {
        setConnectionTest('Connection successful!')
      } else {
        setConnectionTest(`Connection failed: ${response.status} ${response.statusText}`)
      }
    } catch (err) {
      setConnectionTest(`Connection failed: ${err.message}`)
    }
  }

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
    </div>
  )

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Members</h1>
        <div className="flex space-x-2">
          <button 
            onClick={testConnection}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1 rounded text-sm"
          >
            Test Connection
          </button>
          {canWrite && (
            <button 
              onClick={() => {
                setAdding(true)
                setEditingId(null)
                setFormData({
                  full_name: '',
                  age: '',
                  email: '',
                  phone_number: '',
                  address: '',
                  occupation_type: '',
                  relationship_status: '',
                  education_status: '',
                  country: 'Somali',
                  gender: ''  // Initialize gender field
                })
                setSelectedImage(null)
                setImagePreview(null)
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
            >
              Add Member
            </button>
          )}
        </div>
      </div>

      {connectionTest && (
        <div className={`mb-4 p-3 rounded ${connectionTest.includes('successful') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {connectionTest}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          {successMessage}
        </div>
      )}

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search by name or phone number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Add Member Modal */}
      {adding && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">
                  {editingId ? 'Edit Member' : 'Add New Member'}
                </h2>
                <button 
                  onClick={closeAddModal}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleSubmit} encType="multipart/form-data">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      name="full_name"
                      required
                      value={formData.full_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Age *</label>
                    <input
                      type="number"
                      name="age"
                      required
                      min="1"
                      value={formData.age}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                    <select
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Somali">Somali</option>
                      <option value="Europe/America">Europe/America</option>
                      <option value="Africa">Africa</option>
                      <option value="Asia">Asia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                    <select
                      name="occupation_type"
                      value={formData.occupation_type}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Occupation</option>
                      <option value="Work">Work</option>
                      <option value="Unwork">Unwork</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Relationship Status</label>
                    <select
                      name="relationship_status"
                      value={formData.relationship_status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Status</option>
                      <option value="Married">Married</option>
                      <option value="Single">Single</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Education Status</label>
                    <select
                      name="education_status"
                      value={formData.education_status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Education</option>
                      <option value="Not Educated">Not Educated</option>
                      <option value="School">School</option>
                      <option value="Bachelor">Bachelor</option>
                      <option value="Master">Master</option>
                      <option value="PhD">PhD</option>
                    </select>
                  </div>
                  
                  {/* Payment Amount Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount *</label>
                    <div className="flex space-x-2">
                      <select
                        value={selectedAmount}
                        onChange={(e) => setSelectedAmount(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="">Select Amount</option>
                        {paymentAmounts.map((pa) => (
                          <option key={pa.id} value={pa.amount}>
                            ${pa.amount} - {pa.description}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowAmountModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-md text-sm"
                        title="Add New Amount"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Member Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {imagePreview && (
                    <div className="mt-2">
                      <img src={imagePreview} alt="Preview" className="h-32 w-32 object-cover rounded-md" />
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={closeAddModal}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                  >
                    {editingId ? 'Update Member' : 'Add Member'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Payment Amount Modal */}
      {showAmountModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Add New Payment Amount</h3>
                <button 
                  onClick={() => setShowAmountModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                addPaymentAmount();
              }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newAmountForm.amount}
                    onChange={(e) => setNewAmountForm({...newAmountForm, amount: e.target.value === '' ? '' : parseFloat(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter amount"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <input
                    type="text"
                    value={newAmountForm.description}
                    onChange={(e) => setNewAmountForm({...newAmountForm, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Standard Contribution"
                    required
                  />
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_default"
                    checked={newAmountForm.is_default}
                    onChange={(e) => setNewAmountForm({...newAmountForm, is_default: e.target.checked})}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_default" className="ml-2 block text-sm text-gray-700">
                    Set as Default
                  </label>
                </div>
                
                <div className="flex justify-end space-x-2 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowAmountModal(false)}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md"
                  >
                    Add Amount
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Country</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    {searchTerm ? 'No members found matching your search' : 'No members found'}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => (
                  <tr key={member.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {member.member_image_url && (
                          <img 
                            src={getImageUrl(member.member_image_url)} 
                            alt={member.full_name} 
                            className="h-10 w-10 rounded-full object-cover mr-3"
                          />
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900">{member.full_name}</div>
                          {member.email && (
                            <div className="text-sm text-gray-500">{member.email}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.age}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.phone_number}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.country}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.gender}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.preferred_payment_amount ? `$${member.preferred_payment_amount}` : 'Not set'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleView(member)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        View
                      </button>
                      {canWrite && (
                        <>
                          <button
                            onClick={() => handleEdit(member)}
                            className="text-indigo-600 hover:text-indigo-900 mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(member)}
                            disabled={deletingMember === member.id}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50"
                          >
                            {deletingMember === member.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewingMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">Member Details</h3>
                <button 
                  onClick={closeModal}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {viewingMember.member_image_url && (
                  <div className="mb-4">
                    <img 
                      src={getImageUrl(viewingMember.member_image_url)} 
                      alt={viewingMember.full_name} 
                      className="h-48 w-48 object-cover rounded-md mx-auto"
                    />
                  </div>
                )}
                
                <div>
                  <div className="mb-2">
                    <span className="font-medium">Full Name:</span> {viewingMember.full_name}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Age:</span> {viewingMember.age}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Email:</span> {viewingMember.email || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Phone:</span> {viewingMember.phone_number || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Address:</span> {viewingMember.address || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Country:</span> {viewingMember.country}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Gender:</span> {viewingMember.gender || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Occupation:</span> {viewingMember.occupation_type || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Relationship Status:</span> {viewingMember.relationship_status || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Education Status:</span> {viewingMember.education_status || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Join Date:</span> {viewingMember.join_date ? new Date(viewingMember.join_date).toLocaleDateString() : 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="font-medium">Preferred Payment Amount:</span> {viewingMember.preferred_payment_amount ? `$${viewingMember.preferred_payment_amount}` : 'Not set'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && memberToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Confirm Delete</h3>
              <button 
                onClick={cancelDelete}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mb-4">
              <p className="mb-4">Ma hubtaa inaad tirtirto memberkan?</p>
              <div className="bg-gray-50 p-4 rounded-md">
                <div className="flex items-center mb-2">
                  {memberToDelete.member_image_url && (
                    <img 
                      src={getImageUrl(memberToDelete.member_image_url)} 
                      alt={memberToDelete.full_name} 
                      className="h-12 w-12 rounded-full object-cover mr-3"
                    />
                  )}
                  <div>
                    <div className="font-medium">{memberToDelete.full_name}</div>
                    <div className="text-sm text-gray-600">Age: {memberToDelete.age}</div>
                  </div>
                </div>
                <div className="text-sm">
                  <div><span className="font-medium">Phone:</span> {memberToDelete.phone_number || 'N/A'}</div>
                  <div><span className="font-medium">Email:</span> {memberToDelete.email || 'N/A'}</div>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={cancelDelete}
                className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md"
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
      )}
    </div>
  )
}

export default Members