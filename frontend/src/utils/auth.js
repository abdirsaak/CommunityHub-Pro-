/**
 * Authentication utility functions
 */

// Variable to store the token expiration check interval
let tokenCheckInterval = null;

/**
 * Check if the response indicates token expiration
 * @param {Response} response - The fetch response object
 * @returns {boolean} - True if token has expired
 */
export const isTokenExpired = (response) => {
  return response.status === 401;
};

/**
 * Handle token expiration by clearing auth data and redirecting to login
 */
export const handleTokenExpiration = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('admin');
  // Redirect to login page
  window.location.href = '/login';
};

/**
 * Enhanced fetch function that automatically handles token expiration
 * @param {string} url - The URL to fetch
 * @param {object} options - Fetch options
 * @returns {Promise<Response>} - The fetch response
 */
export const authFetch = async (url, options = {}) => {
  const response = await fetch(url, options);
  
  if (isTokenExpired(response)) {
    handleTokenExpiration();
  }
  
  return response;
};

/**
 * Get the authentication token from localStorage
 * @returns {string|null} - The token or null if not found
 */
export const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Get the admin data from localStorage
 * @returns {object} - The admin data or empty object if not found
 */
export const getAdminData = () => {
  return JSON.parse(localStorage.getItem('admin') || '{}');
};

/**
 * Check if user is authenticated
 * @returns {boolean} - True if user is authenticated
 */
export const isAuthenticated = () => {
  return !!getAuthToken();
};

/**
 * Decode JWT token to get expiration time
 * @param {string} token - JWT token
 * @returns {object|null} - Decoded token payload or null if invalid
 */
export const decodeToken = (token) => {
  try {
    if (!token) return null;
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
};

/**
 * Check if token is expired based on its payload
 * @param {string} token - JWT token
 * @returns {boolean} - True if token is expired
 */
export const isTokenExpiredByPayload = (token) => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) return true;
  
  // Get current time in seconds
  const currentTime = Math.floor(Date.now() / 1000);
  
  // Check if token is expired (with 30 second buffer)
  return decoded.exp < currentTime + 30;
};

/**
 * Start periodic token expiration checking
 */
export const startTokenExpirationCheck = () => {
  // Clear any existing interval
  if (tokenCheckInterval) {
    clearInterval(tokenCheckInterval);
  }
  
  // Check token expiration every 30 seconds
  tokenCheckInterval = setInterval(() => {
    const token = getAuthToken();
    
    // If no token, stop checking
    if (!token) {
      clearInterval(tokenCheckInterval);
      return;
    }
    
    // Check if token is expired
    if (isTokenExpiredByPayload(token)) {
      console.log('Token expired, logging out...');
      handleTokenExpiration();
    }
  }, 30000); // Check every 30 seconds
};

/**
 * Stop periodic token expiration checking
 */
export const stopTokenExpirationCheck = () => {
  if (tokenCheckInterval) {
    clearInterval(tokenCheckInterval);
    tokenCheckInterval = null;
  }
};