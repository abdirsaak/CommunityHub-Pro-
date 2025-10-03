import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startTokenExpirationCheck } from '../utils/auth'

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  
  const API_BASE_URL = 'http://localhost:5000'

  const getFirstAvailablePage = (permissions) => {
    // Handle null/undefined/empty permissions gracefully
    if (!permissions) {
      console.log('No permissions found, defaulting to profile')
      return '/profile'
    }

    const userPermissions = permissions.split(',').map(p => p.trim())
    
    console.log('Finding first available page for permissions:', userPermissions)
    
    // Full access users get dashboard as home
    if (userPermissions.includes('full_access')) {
      console.log('Full access user detected, routing to dashboard')
      return '/'
    }
    
    // Write access users get dashboard as home
    if (userPermissions.includes('write')) {
      console.log('Write access user detected, routing to dashboard')
      return '/'
    }
    
    // Read access users get dashboard
    if (userPermissions.includes('read')) {
      console.log('Read access user detected, routing to dashboard')
      return '/'
    }
    
    console.log('No matching permission level found, defaulting to profile')
    return '/profile'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('Login attempt:', { username, password: '***' })
    console.log('API URL:', `${API_BASE_URL}/api/auth/login`)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username,
          password
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Login failed')
      }
      
      const data = await response.json()
      console.log('Login response:', {
        ...data,
        access_token: data.access_token ? data.access_token.substring(0, 20) + '...' : undefined
      })
      
      // Store authentication data
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('admin', JSON.stringify(data.admin))
      
      console.log('Stored admin data:', {
        storedAdmin: JSON.parse(localStorage.getItem('admin') || '{}'),
        permissions: data.admin.permissions
      })
      
      // Start periodic token expiration checking
      startTokenExpirationCheck()
      
      // Call the parent component's login handler
      if (onLogin) {
        console.log('Calling onLogin handler')
        onLogin()
      }
      
      // Determine redirect target and log
      console.log('Determining redirect page with permissions:', data.admin.permissions)
      const firstPage = getFirstAvailablePage(data.admin.permissions || '')
      console.log('Redirecting to:', firstPage)
      navigate(firstPage)
    } catch (err) {
      console.error('Login error:', err)
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to CommunityHub Pro
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="username" className="sr-only">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="appearance-none mt-4 rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="text-red-600 text-sm text-center">{error}</div>}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Login