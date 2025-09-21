import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  
  const API_BASE_URL = 'http://localhost:5000'

  const getFirstAvailablePage = (permissions) => {
    const pageRoutes = [
      { permission: 'dashboard', route: '/' },
      { permission: 'members', route: '/members' },
      { permission: 'properties', route: '/properties' },
      { permission: 'contributions', route: '/contributions' },
      { permission: 'communication', route: '/communication' },
      { permission: 'admin', route: '/admin' }
    ]

    const userPermissions = permissions.split(',').map(p => p.trim())
    
    // If user has admin permission, they can access everything, default to dashboard
    if (userPermissions.includes('admin')) {
      return '/'
    }
    
    // Find first available page based on permissions
    for (const page of pageRoutes) {
      if (userPermissions.includes(page.permission)) {
        return page.route
      }
    }
    
    // Fallback to dashboard if no specific permissions found
    return '/'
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
      console.log('Login response:', data)
      
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('admin', JSON.stringify(data.admin))
      
      console.log('Token stored:', data.access_token.substring(0, 20) + '...')
      
      // Call the parent component's login handler
      if (onLogin) {
        console.log('Calling onLogin handler')
        onLogin()
      }
      
      // Redirect to first available page based on permissions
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
            Sign in to Tribal Management System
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
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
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