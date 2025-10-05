import requests
import json

# Test the API endpoints
BASE_URL = "http://localhost:5000"

def test_api():
    try:
        # Test the test endpoint first
        print("Testing /test endpoint...")
        response = requests.get(f"{BASE_URL}/test")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
        
        # Test the members endpoint (this will fail without auth, but we can see the CORS headers)
        print("Testing /api/members endpoint (without auth)...")
        response = requests.get(f"{BASE_URL}/api/members")
        print(f"Status: {response.status_code}")
        print(f"CORS headers: {dict(response.headers)}")
        if response.status_code == 401:
            print("Expected 401 Unauthorized (no auth token provided)")
        else:
            print(f"Response: {response.json()}")
        print()
        
        print("API test completed!")
        
    except Exception as e:
        print(f"Error testing API: {e}")

if __name__ == "__main__":
    test_api()