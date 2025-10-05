import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { authFetch, stopTokenExpirationCheck } from '../utils/auth'

const Navigation = ({ onLogout }) => {
  const navigate = useNavigate()
  const admin = JSON.parse(localStorage.getItem('admin') || '{}')
  const [permissions, setPermissions] = useState([])
  const token = localStorage.getItem('token')

  useEffect(() => {
    // Get current permissions from backend
    const fetchPermissions = async () => {
      try {
        const response = await authFetch('http://localhost:5000/api/admin/permissions', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.ok) {
          const data = await response.json()
          setPermissions(data.permissions)
        }
        // authFetch will automatically handle 401 responses
      } catch (err) {
        console.error('Failed to fetch permissions:', err)
      }
    }
    
    if (token) {
      fetchPermissions()
    }
  }, [])

  // Debug: Log permissions for troubleshooting
  useEffect(() => {
    if (permissions.length > 0) {
      console.log('Current permissions:', permissions)
      console.log('hasPermission("members"):', hasPermission('members'))
      console.log('hasPermission("dashboard"):', hasPermission('dashboard'))
      console.log('hasPermission("admin"):', hasPermission('admin'))
    }
  }, [])

  // Check if user has permission for a specific page
  const hasPermission = (page) => {
    // Check if user has admin permission (full access)
    if (permissions.some(perm => perm === 'admin' || perm.includes('admin:'))) {
      return true
    }
    
    // Check for page-specific permissions in page:level format
    return permissions.some(perm => {
      if (perm.includes(':')) {
        const [permPage, level] = perm.split(':')
        return permPage === page && level !== 'none'
      }
      // Handle old format permissions
      return perm === page
    })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('admin')
    stopTokenExpirationCheck()
    if (onLogout) {
      onLogout()
    }
    // Don't navigate here since the App component handles navigation
  }

  return (
    <nav className="bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="text-white text-xl font-bold w-full">
              CommunityHub Pro
            </Link>
            <div className="ml-8 flex space-x-4">
              {hasPermission('dashboard') && (
                <Link to="/" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Dashboard
                </Link>
              )}
              {hasPermission('members') && (
                <Link to="/members" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Members
                </Link>
              )}
              {hasPermission('properties') && (
                <Link to="/properties" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Properties
                </Link>
              )}
              {hasPermission('contributions') && (
                <Link to="/contributions" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Contributions
                </Link>
              )}
              {hasPermission('member-report') && (
                <Link to="/member-report" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Payment Report
                </Link>
              )}
              {hasPermission('communication') && (
                <Link to="/communication" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Communication
                </Link>
              )}
              <Link to="/profile" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                Profile
              </Link>
              {hasPermission('admin') && (
                <Link to="/admin" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                  Admin
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center">
            <span className="text-gray-300 mr-4">Hi, {admin.full_name}</span>
            <button 
              onClick={onLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navigation