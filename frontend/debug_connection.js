// Debug script to test frontend-backend connection
// Copy and paste this in the browser console (F12) to test the connection

console.log("=== Testing Frontend-Backend Connection ===");

// Test 1: Check if backend is reachable
console.log("Test 1: Testing basic connection...");
fetch('http://localhost:5000/api/auth/login', {
  method: 'OPTIONS',
  headers: {
    'Content-Type': 'application/json',
  }
})
.then(response => {
  console.log('✓ CORS preflight successful:', response.status);
  return response;
})
.catch(error => {
  console.error('✗ CORS preflight failed:', error);
});

// Test 2: Test login functionality
console.log("Test 2: Testing login...");
fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    username: 'admin',
    password: 'admin123'
  })
})
.then(response => response.json())
.then(data => {
  console.log('✓ Login successful:', data);
  const token = data.access_token;
  
  // Test 3: Test member creation
  console.log("Test 3: Testing member creation...");
  const formData = new FormData();
  formData.append('full_name', 'Console Test User');
  formData.append('age', '30');
  formData.append('email', 'console@test.com');
  formData.append('has_paid', 'false');
  
  return fetch('http://localhost:5000/api/members', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });
})
.then(response => {
  if (response.ok) {
    return response.json();
  } else {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
})
.then(data => {
  console.log('✓ Member creation successful:', data);
  
  // Clean up - delete the test member
  const memberId = data.member.id;
  const token = localStorage.getItem('token');
  
  return fetch(`http://localhost:5000/api/members/${memberId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
})
.then(response => {
  if (response.ok) {
    console.log('✓ Test member deleted successfully');
  }
  console.log("=== All tests completed successfully! ===");
})
.catch(error => {
  console.error('✗ Test failed:', error);
  console.error('Error details:', error.message);
});

// Additional debugging information
console.log("Current location:", window.location.href);
console.log("Local token:", localStorage.getItem('token'));
console.log("Backend URL being used: http://localhost:5000");
console.log("Frontend URL: http://localhost:5174");