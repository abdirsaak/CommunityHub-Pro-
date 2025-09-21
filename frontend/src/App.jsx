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

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Check authentication status on app load
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      // Verify token is valid by making a test API call
      fetch('http://localhost:5000/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(response => {
        if (response.ok) {
          setIsAuthenticated(true)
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
  }, [])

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
      const permissions = admin.permissions ? admin.permissions.split(',') : []
      
      if (!permissions.includes(requiredPermission) && !permissions.includes('admin')) {
        return (
          <div className="flex justify-center items-center h-screen text-red-600">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
              <p>You don't have permission to access this page.</p>
              <Navigate to="/" replace />
            </div>
          </div>
        )
      }
    }
    
    return children
  }

  const handleLogin = () => {
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    localStorage.removeItem('token')
    localStorage.removeItem('admin')
  }

  return (
    <Router>
      {isAuthenticated && <Navigation onLogout={handleLogout} />}
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated ? 
            <Navigate to="/" replace /> : 
            <Login onLogin={handleLogin} />
          } 
        />
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
