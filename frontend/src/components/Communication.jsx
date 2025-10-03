import { useState, useEffect } from 'react'
import axios from 'axios'
import { authFetch, getAuthToken } from '../utils/auth'

const Communication = () => {
  const [message, setMessage] = useState('')
  const [instanceId, setInstanceId] = useState('')
  const [apiToken, setApiToken] = useState('')
  const [formattedMessages, setFormattedMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [savedInstanceId, setSavedInstanceId] = useState('')
  const [savedApiToken, setSavedApiToken] = useState('')
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [connectionTesting, setConnectionTesting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState('')
  const [memberCount, setMemberCount] = useState(0)
  const [membersLoading, setMembersLoading] = useState(false)

  const token = getAuthToken()

  // Load saved settings on component mount
  useEffect(() => {
    const saved = localStorage.getItem('ultramsg_settings')
    if (saved) {
      const settings = JSON.parse(saved)
      setSavedInstanceId(settings.instanceId || '')
      setSavedApiToken(settings.apiToken || '')
      setInstanceId(settings.instanceId || '')
      setApiToken(settings.apiToken || '')
    }
  }, [])

  // Save UltraMsg settings
  const saveSettings = async () => {
    setSettingsLoading(true)
    try {
      const settings = { instanceId, apiToken }
      localStorage.setItem('ultramsg_settings', JSON.stringify(settings))
      setSavedInstanceId(instanceId)
      setSavedApiToken(apiToken)
      setSuccess('Settings saved successfully!')
      setShowSettings(false)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to save settings')
      setTimeout(() => setError(''), 3000)
    } finally {
      setSettingsLoading(false)
    }
  }

  // Get member count
  const getMemberCount = async () => {
    setMembersLoading(true)
    try {
      const response = await axios.get('http://localhost:5000/api/members', {
        headers: { Authorization: `Bearer ${token}` }
      })
      const adults = response.data.filter(member => member.age >= 15)
      setMemberCount(adults.length)
      setSuccess(`Found ${adults.length} adult members eligible for messaging`)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to fetch member count')
      setTimeout(() => setError(''), 3000)
    } finally {
      setMembersLoading(false)
    }
  }

  // Test UltraMsg connection
  const testConnection = async () => {
    if (!savedInstanceId || !savedApiToken) {
      setError('Please save your UltraMsg settings first')
      setTimeout(() => setError(''), 3000)
      return
    }

    setConnectionTesting(true)
    setConnectionStatus('Testing connection...')
    
    try {
      // Use backend API to test connection to avoid CORS issues
      const response = await authFetch('http://localhost:5000/api/communication/test-connection', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          instance_id: savedInstanceId,
          api_token: savedApiToken
        })
      })
      
      const data = await response.json()
      
      if (response.ok && data.status === 'success') {
        setConnectionStatus('✅ Connection successful! UltraMsg instance is active.')
        setSuccess('UltraMsg connection test passed!')
      } else {
        setConnectionStatus('❌ Connection failed. Please check your Instance ID and API Token.')
        setError(data.message || 'UltraMsg connection test failed')
      }
    } catch (err) {
      setConnectionStatus('❌ Connection error. Please check your internet connection and settings.')
      setError('Connection test failed: ' + err.message)
    } finally {
      setConnectionTesting(false)
      setTimeout(() => {
        setConnectionStatus('')
        setSuccess('')
        setError('')
      }, 5000)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!savedInstanceId || !savedApiToken) {
      setError('Please configure and save your UltraMsg settings first')
      setTimeout(() => setError(''), 3000)
      return
    }
    
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await axios.post('http://localhost:5000/api/communication/whatsapp/bulk', {
        message,
        instance_id: savedInstanceId,
        api_token: savedApiToken
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      setFormattedMessages(response.data.results)
      setSuccess(`Bulk WhatsApp sent: ${response.data.sent_count}/${response.data.total} successful`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send messages')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Communication Module</h1>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm"
          >
            ⚙️ Settings
          </button>
          <button
            onClick={getMemberCount}
            disabled={membersLoading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-md text-sm"
          >
            {membersLoading ? 'Loading...' : '👥 Get Members'}
          </button>
          <button
            onClick={testConnection}
            disabled={connectionTesting}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-md text-sm"
          >
            {connectionTesting ? 'Testing...' : '🔌 Test Connection'}
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">UltraMsg Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">UltraMsg Instance ID</label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your UltraMsg Instance ID"
                value={instanceId}
                onChange={(e) => setInstanceId(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">UltraMsg API Token</label>
              <input
                type="password"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your UltraMsg API Token"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
              />
            </div>
          </div>
          <div className="flex space-x-3 mt-4">
            <button
              onClick={saveSettings}
              disabled={settingsLoading || !instanceId || !apiToken}
              className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-md text-sm"
            >
              {settingsLoading ? 'Saving...' : 'Save Settings'}
            </button>
            <button
              onClick={() => setShowSettings(false)}
              className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm"
            >
              Cancel
            </button>
          </div>
          {savedInstanceId && savedApiToken && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-700">
                ✅ Settings saved! Instance: {savedInstanceId.substring(0, 8)}... 
              </p>
            </div>
          )}
        </div>
      )}

      {/* Status Messages */}
      {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">{success}</div>}
      {connectionStatus && (
        <div className={`mb-4 p-3 rounded ${connectionStatus.includes('✅') ? 'bg-green-100 border border-green-400 text-green-700' : 'bg-red-100 border border-red-400 text-red-700'}`}>
          {connectionStatus}
        </div>
      )}
      {memberCount > 0 && (
        <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded">
          👥 Total adult members available for messaging: <strong>{memberCount}</strong>
        </div>
      )}      
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Send Bulk WhatsApp Message via UltraMsg</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea
              rows="4"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter the message to send to all members..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>
          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={loading || !savedInstanceId || !savedApiToken}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-md"
            >
              {loading ? 'Sending...' : 'Send Bulk Messages'}
            </button>
            {(!savedInstanceId || !savedApiToken) && (
              <span className="text-sm text-gray-500 flex items-center">
                ⚠️ Please configure your UltraMsg settings first
              </span>
            )}
          </div>
        </form>
      </div>

      {formattedMessages.length > 0 && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <h2 className="text-xl font-semibold p-4 bg-gray-50 border-b border-gray-200">Send Results ({formattedMessages.length})</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Member Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {formattedMessages.map((msg, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {msg.member}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {msg.phone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        msg.status === 'sent' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {msg.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-md">
                      {msg.error ? <div className="text-red-600">{msg.error}</div> : 'Sent successfully'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Communication