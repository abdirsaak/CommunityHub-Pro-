import { useState, useEffect } from 'react'
import { getAuthToken, isTokenExpiredByPayload } from '../utils/auth'

const TokenTest = () => {
  const [tokenInfo, setTokenInfo] = useState(null)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    const token = getAuthToken()
    if (token) {
      try {
        const decoded = JSON.parse(atob(token.split('.')[1]))
        setTokenInfo(decoded)
        
        // Check if token is expired
        const expired = isTokenExpiredByPayload(token)
        setIsExpired(expired)
      } catch (error) {
        console.error('Error decoding token:', error)
      }
    }
  }, [])

  if (!tokenInfo) {
    return <div>No token found</div>
  }

  const currentTime = Math.floor(Date.now() / 1000)
  const timeUntilExpiration = tokenInfo.exp - currentTime

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold mb-4">Token Information</h1>
      
      <div className="bg-white shadow rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Token Details</h2>
          <p><strong>Issued At:</strong> {new Date(tokenInfo.iat * 1000).toLocaleString()}</p>
          <p><strong>Expires At:</strong> {new Date(tokenInfo.exp * 1000).toLocaleString()}</p>
          <p><strong>Identity:</strong> {tokenInfo.identity}</p>
          <p><strong>Permissions:</strong> {tokenInfo.permissions}</p>
        </div>
        
        <div>
          <h2 className="text-lg font-semibold">Expiration Status</h2>
          <p><strong>Current Time:</strong> {new Date(currentTime * 1000).toLocaleString()}</p>
          <p><strong>Time Until Expiration:</strong> {Math.floor(timeUntilExpiration / 60)} minutes, {timeUntilExpiration % 60} seconds</p>
          <p className={isExpired ? "text-red-600 font-bold" : "text-green-600 font-bold"}>
            Token Status: {isExpired ? "EXPIRED" : "VALID"}
          </p>
        </div>
      </div>
    </div>
  )
}

export default TokenTest