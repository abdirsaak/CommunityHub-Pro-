import { useState, useEffect } from 'react'
import axios from 'axios'
import { authFetch, getAuthToken } from '../utils/auth'

const MemberPaymentReport = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedMember, setSelectedMember] = useState(null)
  const [memberReport, setMemberReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const token = getAuthToken()

  // Function to format relative time (e.g., "2 hours ago", "5 minutes ago")
  const formatRelativeTime = (dateString) => {
    if (!dateString) return 'N/A'
    
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''} ago`
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60)
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`
    }
    
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 30) {
      return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`
    }
    
    const diffInMonths = Math.floor(diffInDays / 30)
    if (diffInMonths < 12) {
      return `${diffInMonths} month${diffInMonths !== 1 ? 's' : ''} ago`
    }
    
    const diffInYears = Math.floor(diffInMonths / 12)
    return `${diffInYears} year${diffInYears !== 1 ? 's' : ''} ago`
  }

  const searchMembers = async () => {
    if (!searchTerm.trim()) {
      setSearchResults([])
      return
    }

    try {
      setLoading(true)
      const response = await axios.get(`http://localhost:5000/api/contributions/search-members?query=${encodeURIComponent(searchTerm)}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSearchResults(response.data)
    } catch (err) {
      setError('Failed to search members')
      console.error('Search error:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchMemberReport = async (memberId, year = selectedYear) => {
    try {
      setLoading(true)
      const response = await axios.get(`http://localhost:5000/api/contributions/member-report/${memberId}?year=${year}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMemberReport(response.data)
      setSelectedMember(response.data.member)
      setSearchResults([]) // Clear search results
      setSearchTerm('') // Clear search term
    } catch (err) {
      setError('Failed to fetch member report')
      console.error('Report error:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const formatCoveragePeriod = (contribution) => {
    if (contribution.coverage_start_date && contribution.coverage_end_date) {
      return `${formatDate(contribution.coverage_start_date)} to ${formatDate(contribution.coverage_end_date)}`
    } else if (contribution.coverage_months > 1) {
      return `${contribution.coverage_months} months`
    } else {
      return '1 month'
    }
  }

  const resetSearch = () => {
    setSearchTerm('')
    setSearchResults([])
    setSelectedMember(null)
    setMemberReport(null)
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Member Payment Report</h1>
        <p className="text-gray-600">Search for a member to view their payment history and coverage details</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
          <button 
            onClick={() => setError('')}
            className="float-right text-red-500 hover:text-red-700"
          >
            &times;
          </button>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {success}
          <button 
            onClick={() => setSuccess('')}
            className="float-right text-green-500 hover:text-green-700"
          >
            &times;
          </button>
        </div>
      )}

      {/* Search Section */}
      <div className="bg-white shadow rounded-lg p-6 mb-88">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-grow">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
              Search Member by Name
            </label>
            <input
              type="text"
              id="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchMembers()}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter member's full name..."
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={searchMembers}
              disabled={loading || !searchTerm.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
            {selectedMember && (
              <button
                onClick={resetSearch}
                className="ml-2 px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400"
              >
                New Search
              </button>
            )}
          </div>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 border border-gray-200 rounded-md">
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-700">Search Results</h3>
            </div>
            <div className="divide-y divide-gray-200 max-h-60 overflow-y-auto">
              {searchResults.map((member) => (
                <div 
                  key={member.id} 
                  className="px-4 py-3 hover:bg-gray-50 cursor-pointer flex justify-between items-center"
                  onClick={() => fetchMemberReport(member.id)}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{member.full_name}</p>
                    <p className="text-xs text-gray-500">{member.phone_number || 'No phone number'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">{member.payment_count} payments</p>
                    <p className="text-xs font-medium text-green-600">${member.total_paid.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Member Report */}
      {memberReport && (
        <div className="bg-white shadow rounded-lg overflow-hidden mt-0">
          {/* Member Info Header */}
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{memberReport.member.full_name}</h2>
                <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Age: {memberReport.member.age}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                    </svg>
                    {memberReport.member.email || 'No email'}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    {memberReport.member.address || 'No address'}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Occupation: {memberReport.member.occupation_type || 'N/A'}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Education: {memberReport.member.education_status || 'N/A'}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Relationship: {memberReport.member.relationship_status || 'N/A'}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Country: {memberReport.member.country || 'N/A'}
                  </div>
                </div>
              </div>
              <div className="mt-4 md:mt-0">
                <div className="flex space-x-4">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-500">Total Payments</p>
                    <p className="text-lg font-bold text-gray-900">{memberReport.statistics.total_payments}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-500">Total Paid</p>
                    <p className="text-lg font-bold text-green-600">${memberReport.statistics.total_paid.toFixed(2)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-500">Avg Payment</p>
                    <p className="text-lg font-bold text-blue-600">${memberReport.statistics.average_payment.toFixed(2)}</p>
                  </div> 
                  {/* Financial Summary */}
                  {memberReport.financial_summary && (
                    <>
                      <div className="text-center">
                        <p className="text-sm font-medium text-gray-500">Expected Annual</p>
                        <p className="text-lg font-bold text-gray-900">
                          ${memberReport.financial_summary.expected_annual_amount.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-gray-500">Amount Remaining</p>
                        <p className={`text-lg font-bold ${memberReport.financial_summary.remaining_amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          ${memberReport.financial_summary.remaining_amount.toFixed(2)}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Year Selection */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Payment History</h3>
              <div className="flex items-center space-x-2">
                <label htmlFor="year-select" className="text-sm font-medium text-gray-700">
                  Select Year:
                </label>
                <select
                  id="year-select"
                  value={selectedYear}
                  onChange={(e) => {
                    const year = parseInt(e.target.value);
                    setSelectedYear(year);
                    fetchMemberReport(selectedMember.id, year);
                  }}
                  className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                >
                  {/* Generate options for the last 5 years and next 2 years */}
                  {Array.from({ length: 8 }, (_, i) => {
                    const year = new Date().getFullYear() - 5 + i;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>

          {/* Payment History */}
          <div className="px-6 py-4">
            {memberReport.contributions.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No payments</h3>
                <p className="mt-1 text-sm text-gray-500">This member has not made any payments yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coverage</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {memberReport.contributions.map((contribution) => (
                      <tr key={contribution.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(contribution.payment_date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {contribution.payment_date ? formatRelativeTime(contribution.payment_date) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          ${contribution.amount.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {contribution.payment_method}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {contribution.coverage_months} month(s)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            contribution.payment_status === 'Paid' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {contribution.payment_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                          {contribution.notes || 'No notes'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Financial Summary Section */}
      {memberReport && memberReport.financial_summary && (
        <div className="bg-white shadow rounded-lg p-6 mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Financial Summary for {memberReport.target_year}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-blue-700">Expected Annual Payment</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">
                ${memberReport.financial_summary.expected_annual_amount.toFixed(2)}
              </div>
              <div className="text-xs text-blue-600 mt-1">
                Based on ${memberReport.member.preferred_payment_amount || 0} × 12 months
              </div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-green-700">Amount Paid This Year</div>
              <div className="text-2xl font-bold text-green-900 mt-1">
                ${memberReport.financial_summary.total_paid.toFixed(2)}
              </div>
              <div className="text-xs text-green-600 mt-1">
                {memberReport.statistics.total_payments} payment(s) made
              </div>
            </div>
            
            <div className={`p-4 rounded-lg ${memberReport.financial_summary.remaining_amount > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
              <div className={`text-sm font-medium ${memberReport.financial_summary.remaining_amount > 0 ? 'text-red-700' : 'text-green-700'}`}>
                Amount Remaining
              </div>
              <div className={`text-2xl font-bold mt-1 ${memberReport.financial_summary.remaining_amount > 0 ? 'text-red-900' : 'text-green-900'}`}>
                ${memberReport.financial_summary.remaining_amount.toFixed(2)}
              </div>
              <div className={`text-xs mt-1 ${memberReport.financial_summary.remaining_amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {memberReport.financial_summary.remaining_amount > 0 
                  ? `${((memberReport.financial_summary.remaining_amount / memberReport.financial_summary.expected_annual_amount) * 100).toFixed(1)}% of annual payment` 
                  : 'All payments completed for this year'}
              </div>
            </div>
          </div>
          
          {/* Progress Visualization */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Payment Progress</span>
              <span>
                {memberReport.financial_summary.total_paid > 0 
                  ? ((memberReport.financial_summary.total_paid / memberReport.financial_summary.expected_annual_amount) * 100).toFixed(1) 
                  : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div 
                className="bg-green-600 h-4 rounded-full" 
                style={{ 
                  width: `${Math.min((memberReport.financial_summary.total_paid / memberReport.financial_summary.expected_annual_amount) * 100, 100)}%` 
                }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Paid and Remaining Months Section */}
      {memberReport && (
        <div className="bg-white shadow rounded-lg p-6 mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Payment Status by Month for {memberReport.target_year || selectedYear}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Paid Months */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-md font-medium text-green-700">Months Paid</h4>
                <span className="text-sm text-gray-500">
                  {memberReport.paid_months ? memberReport.paid_months.length : 0} of 12 months
                </span>
              </div>
              {memberReport.paid_months && memberReport.paid_months.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {memberReport.paid_months.map((month, index) => (
                    <span 
                      key={index} 
                      className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium"
                    >
                      {month}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No months paid yet</p>
              )}
            </div>
            
            {/* Remaining Months */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-md font-medium text-red-700">Months Remaining</h4>
                <span className="text-sm text-gray-500">
                  {memberReport.remaining_months ? memberReport.remaining_months.length : 0} of 12 months
                </span>
              </div>
              {memberReport.remaining_months && memberReport.remaining_months.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {memberReport.remaining_months.map((month, index) => (
                    <span 
                      key={index} 
                      className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium"
                    >
                      {month}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">All months paid for this year!</p>
              )}
            </div>
          </div>
          
          {/* Summary */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center mb-2">
              <div className="text-sm text-gray-600">
                Total months paid: <span className="font-medium">{memberReport.paid_months ? memberReport.paid_months.length : 0}</span>
              </div>
              <div className="text-sm text-gray-600">
                Months remaining: <span className="font-medium">{memberReport.remaining_months ? memberReport.remaining_months.length : 0}</span>
              </div>
              <div className="text-sm text-gray-600">
                Completion: <span className="font-medium">
                  {memberReport.paid_months && memberReport.remaining_months 
                    ? Math.round((memberReport.paid_months.length / 12) * 100) 
                    : 0}%
                </span>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-green-600 h-2.5 rounded-full" 
                style={{ width: `${memberReport.paid_months && memberReport.remaining_months ? Math.round((memberReport.paid_months.length / 12) * 100) : 0}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {!selectedMember && !memberReport && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">How to use this report</h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc pl-5 space-y-1">
                  <li>Enter a member's full name in the search box above</li>
                  <li>Select a member from the search results to view their payment history</li>
                  <li>The report shows all payments made by the member, including coverage periods</li>
                  <li>Members who pay for multiple months will have coverage dates displayed</li>
                  <li>Use the year dropdown to view payment status for any specific year</li>
                  <li>The report shows which months have been paid and which months remain for the selected year</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MemberPaymentReport