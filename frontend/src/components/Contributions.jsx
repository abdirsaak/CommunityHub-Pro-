import { useState, useEffect } from 'react'
import axios from 'axios'
import { Tab } from '@headlessui/react'

const ResetCycleForm = ({ onConfirm, onCancel }) => {
  const [resetForm, setResetForm] = useState({
    reason: '',
    effective_date: new Date().toISOString().split('T')[0],
    notes: ''
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm(resetForm)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Reason for Reset *
        </label>
        <select
          value={resetForm.reason}
          onChange={(e) => setResetForm({...resetForm, reason: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        >
          <option value="">Select reason...</option>
          <option value="New Cycle">New Payment Cycle</option>
          <option value="Manual Reset">Manual Reset</option>
          <option value="System Maintenance">System Maintenance</option>
          <option value="Error Correction">Error Correction</option>
          <option value="Policy Change">Policy Change</option>
        </select>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Effective Date
        </label>
        <input
          type="date"
          value={resetForm.effective_date}
          onChange={(e) => setResetForm({...resetForm, effective_date: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Additional Notes
        </label>
        <textarea
          value={resetForm.notes}
          onChange={(e) => setResetForm({...resetForm, notes: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows="3"
          placeholder="Add any additional notes about this reset..."
        />
      </div>
      
      <div className="flex space-x-3 mt-6">
        <button
          type="submit"
          className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          Confirm Reset
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

const Contributions = () => {
  const [adults, setAdults] = useState([])
  const [summary, setSummary] = useState({ total_adults: 0, paid_count: 0, not_paid_count: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [paymentConfig, setPaymentConfig] = useState({ cycle_days: 30, cycle_unit: 'days', last_reset_date: null })
  const [showConfig, setShowConfig] = useState(false)
  const [newCycleDays, setNewCycleDays] = useState(30)
  const [cycleUnit, setCycleUnit] = useState('days')
  const [filteredAdults, setFilteredAdults] = useState([])
  const [timeRemaining, setTimeRemaining] = useState('')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [paymentForm, setPaymentForm] = useState({
    amount: 100,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'Cash',
    notes: ''
  })
  const [showResetModal, setShowResetModal] = useState(false)
  const [dateFilter, setDateFilter] = useState({
    fromDate: '',
    toDate: '',
    enabled: false
  })

  const token = localStorage.getItem('token')

  useEffect(() => {
    fetchPaymentConfig()
    fetchSummary()
    fetchAdults()
    
    // Set up automatic checking every 30 seconds
    const interval = setInterval(() => {
      checkAutomaticReset()
    }, 30000) // Check every 30 seconds
    
    return () => clearInterval(interval)
  }, [])

  const fetchPaymentConfig = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/contributions/config', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPaymentConfig(response.data)
      setNewCycleDays(response.data.cycle_days)
      setCycleUnit(response.data.cycle_unit || 'days')
    } catch (err) {
      console.error('Failed to fetch payment config')
    }
  }

  const fetchSummary = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/contributions/summary', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSummary(response.data)
    } catch (err) {
      console.error('Failed to fetch summary')
    }
  }

  const fetchAdults = async () => {
    try {
      let params = {}
      
      if (dateFilter.enabled && dateFilter.fromDate && dateFilter.toDate) {
        params.from_date = dateFilter.fromDate
        params.to_date = dateFilter.toDate
      }
      
      const response = await axios.get('http://localhost:5000/api/contributions/members/adult', {
        headers: { Authorization: `Bearer ${token}` },
        params: params
      })
      setAdults(response.data)
      setFilteredAdults(response.data)
    } catch (err) {
      setError('Failed to fetch adult members')
    } finally {
      setLoading(false)
    }
  }

  const handlePay = async (memberId) => {
    const member = adults.find(m => m.id === memberId)
    setSelectedMember(member)
    setPaymentForm({
      amount: 100,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'Cash',
      notes: ''
    })
    setShowPaymentModal(true)
  }

  const submitPayment = async () => {
    if (!selectedMember) return
    
    try {
      const response = await axios.post(`http://localhost:5000/api/contributions/pay/${selectedMember.id}`, {
        amount: paymentForm.amount,
        payment_date: paymentForm.payment_date,
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSuccess(`Payment recorded for ${selectedMember.full_name}: $${paymentForm.amount}`)
      setShowPaymentModal(false)
      setSelectedMember(null)
      fetchAdults()
      fetchSummary()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment')
      setTimeout(() => setError(''), 3000)
    }
  }

  const updatePaymentConfig = async () => {
    try {
      const response = await axios.put('http://localhost:5000/api/contributions/config', {
        cycle_days: newCycleDays,
        cycle_unit: cycleUnit
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPaymentConfig(response.data)
      setSuccess(`Payment cycle updated to ${newCycleDays} ${cycleUnit}`)
      setShowConfig(false)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to update payment configuration')
      setTimeout(() => setError(''), 3000)
    }
  }

  const resetAllMembers = async () => {
    setShowResetModal(true)
  }

  const confirmResetCycle = async (resetData) => {
    try {
      const response = await axios.post('http://localhost:5000/api/contributions/reset-cycle', resetData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSuccess(response.data.message)
      setShowResetModal(false)
      fetchAdults()
      fetchSummary()
      fetchPaymentConfig()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Failed to reset payment cycle')
      setTimeout(() => setError(''), 3000)
    }
  }

  const checkAutomaticReset = async () => {
    try {
      const response = await axios.post('http://localhost:5000/api/contributions/check-reset', {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.data.reset_performed) {
        setSuccess(response.data.message)
        fetchAdults()
        fetchSummary()
        fetchPaymentConfig()
        setTimeout(() => setSuccess(''), 3000)
      }
    } catch (err) {
      console.error('Failed to check automatic reset')
    }
  }

  const calculateTimeRemaining = () => {
    if (!paymentConfig.last_reset_date) {
      setTimeRemaining('No reset configured')
      return
    }
    
    const now = new Date()
    const lastReset = new Date(paymentConfig.last_reset_date)
    const unit = paymentConfig.cycle_unit || 'days'
    const interval = paymentConfig.cycle_days
    
    let nextReset
    if (unit === 'minutes') {
      nextReset = new Date(lastReset.getTime() + interval * 60 * 1000)
    } else if (unit === 'hours') {
      nextReset = new Date(lastReset.getTime() + interval * 60 * 60 * 1000)
    } else {
      nextReset = new Date(lastReset.getTime() + interval * 24 * 60 * 60 * 1000)
    }
    
    const timeDiff = nextReset.getTime() - now.getTime()
    
    if (timeDiff <= 0) {
      setTimeRemaining('Reset overdue - checking...')
      checkAutomaticReset()
      return
    }
    
    if (unit === 'minutes') {
      const minutes = Math.floor(timeDiff / (60 * 1000))
      const seconds = Math.floor((timeDiff % (60 * 1000)) / 1000)
      setTimeRemaining(`${minutes}m ${seconds}s`)
    } else if (unit === 'hours') {
      const hours = Math.floor(timeDiff / (60 * 60 * 1000))
      const minutes = Math.floor((timeDiff % (60 * 60 * 1000)) / (60 * 1000))
      setTimeRemaining(`${hours}h ${minutes}m`)
    } else {
      const days = Math.floor(timeDiff / (24 * 60 * 60 * 1000))
      const hours = Math.floor((timeDiff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
      setTimeRemaining(`${days}d ${hours}h`)
    }
  }

  // Filter adults when filters change
  useEffect(() => {
    if (dateFilter.enabled && dateFilter.fromDate && dateFilter.toDate) {
      fetchAdults()
    } else {
      setFilteredAdults(adults)
    }
  }, [dateFilter])

  // Update time remaining every second
  useEffect(() => {
    calculateTimeRemaining()
    const interval = setInterval(calculateTimeRemaining, 1000)
    return () => clearInterval(interval)
  }, [paymentConfig])

  // Check for automatic reset every time component loads
  useEffect(() => {
    if (paymentConfig.cycle_days && paymentConfig.last_reset_date) {
      checkAutomaticReset()
    }
  }, [paymentConfig])

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>

  const displayedAdults = dateFilter.enabled ? filteredAdults : adults
  const paidMembers = displayedAdults.filter(m => m.has_paid)
  const notPaidMembers = displayedAdults.filter(m => !m.has_paid)

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Contribution Management</h1>
        <div className="flex items-center space-x-3">
          {paymentConfig.last_reset_date && (
            <div className="bg-blue-50 px-3 py-2 rounded-lg">
              <span className="text-sm font-medium text-blue-700">
                Next reset in: <span className="font-bold">{timeRemaining}</span>
              </span>
            </div>
          )}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm"
          >
            ⚙️ Settings
          </button>
          <button
            onClick={resetAllMembers}
            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md text-sm"
          >
            🔄 Reset Cycle
          </button>
        </div>
      </div>

      {/* Payment Configuration Panel */}
      {showConfig && (
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Payment Cycle Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Cycle Interval
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={newCycleDays}
                  onChange={(e) => setNewCycleDays(parseInt(e.target.value))}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter interval"
                />
                <select
                  value={cycleUnit}
                  onChange={(e) => setCycleUnit(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                For testing, use minutes (e.g., 2 minutes). For production, use days (e.g., 30 days).
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Configuration
              </label>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Cycle:</span> {paymentConfig.cycle_days} {paymentConfig.cycle_unit || 'days'}
                </p>
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Last Reset:</span>{' '}
                  {paymentConfig.last_reset_date
                    ? new Date(paymentConfig.last_reset_date).toLocaleString()
                    : 'Never'
                  }
                </p>
                {paymentConfig.last_reset_date && (
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">Next Reset:</span>{' '}
                    {(() => {
                      const lastReset = new Date(paymentConfig.last_reset_date);
                      const unit = paymentConfig.cycle_unit || 'days';
                      const interval = paymentConfig.cycle_days;
                      let nextReset;
                      
                      if (unit === 'minutes') {
                        nextReset = new Date(lastReset.getTime() + interval * 60 * 1000);
                      } else if (unit === 'hours') {
                        nextReset = new Date(lastReset.getTime() + interval * 60 * 60 * 1000);
                      } else {
                        nextReset = new Date(lastReset.getTime() + interval * 24 * 60 * 60 * 1000);
                      }
                      
                      return nextReset.toLocaleString();
                    })()
                    }
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="flex space-x-3 mt-4">
            <button
              onClick={updatePaymentConfig}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm"
            >
              Save Configuration
            </button>
            <button
              onClick={() => {
                setShowConfig(false)
                setNewCycleDays(paymentConfig.cycle_days)
              }}
              className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Summary</h2>
          <div className="flex items-center space-x-4">
            {/* Date Range Filter */}
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Date Range Filter:</label>
              <input
                type="date"
                value={dateFilter.fromDate}
                onChange={(e) => {
                  setDateFilter({...dateFilter, fromDate: e.target.value, enabled: true})
                }}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="From date"
              />
              <span className="text-gray-500">to</span>
              <input
                type="date"
                value={dateFilter.toDate}
                onChange={(e) => {
                  setDateFilter({...dateFilter, toDate: e.target.value, enabled: true})
                }}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="To date"
              />
              {(dateFilter.fromDate || dateFilter.toDate) && (
                <button
                  onClick={() => {
                    setDateFilter({ fromDate: '', toDate: '', enabled: false })
                    setFilteredAdults(adults)
                    fetchAdults()
                  }}
                  className="px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-sm"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-900">{dateFilter.enabled ? displayedAdults.length : summary.total_adults}</div>
            <div className="text-sm text-gray-500">
              Total Adults (≥15)
              {dateFilter.enabled && dateFilter.fromDate && dateFilter.toDate ? ` - ${dateFilter.fromDate} to ${dateFilter.toDate}` : ''}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">{paidMembers.length}</div>
            <div className="text-sm text-gray-500">
              Paid
              {dateFilter.enabled && dateFilter.fromDate && dateFilter.toDate ? ` - ${dateFilter.fromDate} to ${dateFilter.toDate}` : ''}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-red-600">{notPaidMembers.length}</div>
            <div className="text-sm text-gray-500">
              Not Paid
              {dateFilter.enabled && dateFilter.fromDate && dateFilter.toDate ? ` - ${dateFilter.fromDate} to ${dateFilter.toDate}` : ''}
            </div>
          </div>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">{success}</div>}

      {/* Payment Modal */}
      {showPaymentModal && selectedMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Record Payment for {selectedMember.full_name}
              </h3>
              <button
                onClick={() => {
                  setShowPaymentModal(false)
                  setSelectedMember(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter amount"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentForm.payment_date}
                  onChange={(e) => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Mobile Money">Mobile Money</option>
                  <option value="Check">Check</option>
                  <option value="Credit Card">Credit Card</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  placeholder="Add any notes about this payment..."
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={submitPayment}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Record Payment
              </button>
              <button
                onClick={() => {
                  setShowPaymentModal(false)
                  setSelectedMember(null)
                }}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Cycle Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Reset Payment Cycle
              </h3>
              <button
                onClick={() => setShowResetModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-4">
                This will reset all adult members to "Not Paid" status and start a new payment cycle.
              </p>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Warning
                    </h3>
                    <div className="mt-1 text-sm text-yellow-700">
                      <p>This action cannot be undone. All current payment records will remain, but member status will be reset.</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <ResetCycleForm onConfirm={confirmResetCycle} onCancel={() => setShowResetModal(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <Tab.Group>
          <Tab.List className="flex space-x-1 bg-blue-900 p-1">
            <Tab className="w-full py-2.5 text-sm font-medium leading-5 text-blue-100 rounded-lg focus:outline-none focus:ring-2 ring-offset-2 ring-offset-blue-500 ring-white ring-opacity-60 hover:bg-white/[0.12] hover:text-white">
              Paid Members ({paidMembers.length})
            </Tab>
            <Tab className="w-full py-2.5 text-sm font-medium leading-5 text-blue-100 rounded-lg focus:outline-none focus:ring-2 ring-offset-2 ring-offset-blue-500 ring-white ring-opacity-60 hover:bg-white/[0.12] hover:text-white">
              Not Paid Members ({notPaidMembers.length})
            </Tab>
          </Tab.List>
          <Tab.Panels className="mt-2">
            <Tab.Panel className="p-3">
              {paidMembers.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No paid members</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {paidMembers.map((member) => (
                        <tr key={member.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{member.full_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.age}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.phone_number}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{member.address}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Tab.Panel>
            <Tab.Panel className="p-3">
              {notPaidMembers.length === 0 ? (
                <p className="text-gray-500 text-center py-8">All members have paid</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {notPaidMembers.map((member) => (
                        <tr key={member.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{member.full_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.age}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.phone_number}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{member.address}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => handlePay(member.id)}
                              className="bg-green-600 hover:bg-green-700 text-white px-4 py-1 rounded text-xs"
                            >
                              Pay
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>
    </div>
  )
}

export default Contributions