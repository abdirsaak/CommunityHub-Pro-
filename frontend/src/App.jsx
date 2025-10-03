import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Dashboard from './components/Dashboard'
import Login from './components/Login'
import Members from './components/Members'
import Properties from './components/Properties'
import Contributions from './components/Contributions'
import Communication from './components/Communication'
import Profile from './components/Profile'
import AdminManagement from './components/AdminManagement'
import Navigation from './components/Navigation'
import TokenTest from './components/TokenTest'
import MemberPaymentReport from './components/MemberPaymentReport'
import { startTokenExpirationCheck, stopTokenExpirationCheck, getAuthToken } from './utils/auth'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Check authentication status on app load
  useEffect(() => {
    const token = getAuthToken()
    if (token) {
      // Verify token is valid by making a test API call
      fetch('http://localhost:5000/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(response => {
        if (response.ok) {
          setIsAuthenticated(true)
          // Start periodic token expiration checking
          startTokenExpirationCheck()
        } else {
          // Token is invalid, remove it
          localStorage.removeItem('token')
          localStorage.removeItem('admin')
          setIsAuthenticated(false)
        }
      })
      .catch(() => {
        // Network error or invalid token
        localStorage.removeItem('token')
        localStorage.removeItem('admin')
        setIsAuthenticated(false)
      })
      .finally(() => {
        setIsLoading(false)
      })
    } else {
      setIsLoading(false)
    }
    
    // Cleanup function to stop token checking when component unmounts
    return () => {
      stopTokenExpirationCheck()
    }
  }, [])

  const getFirstAvailablePage = (permissions) => {
    // Handle null/undefined/empty permissions gracefully
    if (!permissions) {
      console.log('No permissions found, defaulting to profile')
      return '/profile'
    }

    const userPermissions = permissions.split(',').map(p => p.trim())
    
    console.log('Finding first available page for permissions:', userPermissions)
    
    // Check for admin permission (full access to everything)
    if (userPermissions.some(p => p === 'admin' || p.startsWith('admin:'))) {
      console.log('Admin access detected, routing to dashboard')
      return '/'
    }
    
    // Priority order for first page: dashboard > members > properties > contributions > communication
    const pageOrder = ['dashboard', 'members', 'properties', 'contributions', 'communication']
    
    for (const page of pageOrder) {
      // Check if user has any permission for this page (read, write, or full_access)
      if (userPermissions.some(p => {
        if (p.includes(':')) {
          const [pageName, level] = p.split(':')
          return pageName === page && level !== 'none'
        }
        return p === page
      })) {
        console.log(`First available page found: /${page === 'dashboard' ? '' : page}`)
        return page === 'dashboard' ? '/' : `/${page}`
      }
    }
    
    console.log('No page permissions found, defaulting to profile')
    return '/profile'
  }

  const ProtectedRoute = ({ children, requiredPermission = null }) => {
    if (isLoading) {
      return <div className="flex justify-center items-center h-screen">Loading...</div>
    }
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />
    }
    
    // If a specific permission is required, check it
    if (requiredPermission) {
      const admin = JSON.parse(localStorage.getItem('admin') || '{}')
      const permissions = admin.permissions ? admin.permissions.split(',').map(p => p.trim()) : []
      
      // Debug logging
      console.log('Checking permissions:', {
        requiredPermission,
        userPermissions: permissions
      })

      // Helper function to check if user has permission for a page
      const hasPagePermission = (page) => {
        // Check for admin permission (full access)
        if (permissions.some(p => p === 'admin' || p.startsWith('admin:'))) {
          return true
        }
        
        // Check for page-specific permissions in page:level format
        return permissions.some(p => {
          if (p.includes(':')) {
            const [permPage, level] = p.split(':')
            return permPage === page && level !== 'none'
          }
          // Handle old format permissions
          return p === page
        })
      }

      // Check if user has permission for the required page
      if (hasPagePermission(requiredPermission)) {
        console.log(`Access granted to ${requiredPermission}`)
        return children
      }

      console.log('Permission denied, redirecting to first available page')
      const firstPage = getFirstAvailablePage(admin.permissions)
      return <Navigate to={firstPage} replace />
    }
    
    return children
  }

  const handleLogin = () => {
    setIsAuthenticated(true)
    // Start periodic token expiration checking after login
    startTokenExpirationCheck()
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    localStorage.removeItem('token')
    localStorage.removeItem('admin')
    // Stop periodic token expiration checking after logout
    stopTokenExpirationCheck()
  }

  return (
    <Router>
      {isAuthenticated && <Navigation onLogout={handleLogout} />}
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated ? 
            (() => {
              const admin = JSON.parse(localStorage.getItem('admin') || '{}')
              const firstPage = getFirstAvailablePage(admin.permissions)
              return <Navigate to={firstPage} replace />
            })() : 
            <Login onLogin={handleLogin} />
          } 
        />
        <Route 
          path="/" 
          element={
            <ProtectedRoute requiredPermission="dashboard">
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/members" 
          element={
            <ProtectedRoute requiredPermission="members">
              <Members />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/properties" 
          element={
            <ProtectedRoute requiredPermission="properties">
              <Properties />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/contributions" 
          element={
            <ProtectedRoute requiredPermission="contributions">
              <Contributions />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/member-report" 
          element={
            <ProtectedRoute requiredPermission="contributions">
              <MemberPaymentReport />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/communication" 
          element={
            <ProtectedRoute requiredPermission="communication">
              <Communication />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute requiredPermission="admin">
              <AdminManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/token-test" 
          element={
            <ProtectedRoute>
              <TokenTest />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="*" 
          element={
            (() => {
              const admin = JSON.parse(localStorage.getItem('admin') || '{}')
              const firstPage = getFirstAvailablePage(admin.permissions)
              return <Navigate to={firstPage} replace />
            })()
          } 
        />
      </Routes>
    </Router>
  )
}

export default App