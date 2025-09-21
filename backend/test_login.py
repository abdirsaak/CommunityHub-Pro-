#!/usr/bin/env python3
"""
Test login functionality from frontend perspective
"""

import requests
import json

def test_frontend_login():
    """Test the login API from frontend perspective"""
    
    API_BASE_URL = "http://127.0.0.1:5000"
    
    print("Testing Frontend Login Functionality")
    print("=" * 40)
    
    try:
        # Test login
        login_data = {
            "username": "admin",
            "password": "admin123"
        }
        
        print("Step 1: Testing login API...")
        response = requests.post(f"{API_BASE_URL}/api/auth/login", 
                               json=login_data,
                               headers={'Content-Type': 'application/json'})
        
        if response.status_code == 200:
            data = response.json()
            print("✓ Login successful!")
            print(f"Token received: {data['access_token'][:50]}...")
            print(f"Admin: {data['admin']['full_name']} ({data['admin']['username']})")
            
            # Test profile endpoint with token
            token = data['access_token']
            print("\nStep 2: Testing profile endpoint...")
            
            profile_response = requests.get(f"{API_BASE_URL}/api/auth/profile",
                                          headers={'Authorization': f'Bearer {token}'})
            
            if profile_response.status_code == 200:
                profile_data = profile_response.json()
                print("✓ Profile endpoint working!")
                print(f"Profile: {profile_data['admin']['full_name']}")
            else:
                print(f"✗ Profile endpoint failed: {profile_response.status_code}")
                print(f"Response: {profile_response.text}")
            
        else:
            print(f"✗ Login failed: {response.status_code}")
            print(f"Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("✗ Connection error: Backend server not running")
    except Exception as e:
        print(f"✗ Error: {str(e)}")

if __name__ == '__main__':
    test_frontend_login()