#!/usr/bin/env python3
"""
Test script to verify member creation functionality
"""

import requests
import json

# Configuration
BASE_URL = "http://localhost:5000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
MEMBERS_URL = f"{BASE_URL}/api/members"

def test_member_creation():
    """Test the member creation functionality"""
    
    # Step 1: Login to get access token
    login_data = {
        "username": "admin",
        "password": "admin123"
    }
    
    try:
        print("Step 1: Logging in...")
        login_response = requests.post(LOGIN_URL, json=login_data)
        
        if login_response.status_code != 200:
            print(f"Login failed: {login_response.status_code}")
            print(f"Response: {login_response.text}")
            return False
            
        token = login_response.json()['access_token']
        print("✓ Login successful")
        
        # Step 2: Create a test member
        headers = {
            'Authorization': f'Bearer {token}',
        }
        
        member_data = {
            'full_name': 'Test Member',
            'age': '25',
            'email': 'test@example.com',
            'phone_number': '+1234567890',
            'address': '123 Main St',
            'occupation_type': 'Farmer',
            'has_paid': 'false'
        }
        
        print("Step 2: Creating test member...")
        create_response = requests.post(MEMBERS_URL, data=member_data, headers=headers)
        
        if create_response.status_code != 201:
            print(f"Member creation failed: {create_response.status_code}")
            print(f"Response: {create_response.text}")
            return False
            
        created_member = create_response.json()
        print("✓ Member created successfully")
        print(f"Member ID: {created_member['member']['id']}")
        
        # Step 3: Verify member was created by fetching all members
        print("Step 3: Fetching all members...")
        fetch_response = requests.get(MEMBERS_URL, headers=headers)
        
        if fetch_response.status_code != 200:
            print(f"Failed to fetch members: {fetch_response.status_code}")
            return False
            
        members = fetch_response.json()
        print(f"✓ Found {len(members)} members")
        
        # Find our test member
        test_member = None
        for member in members:
            if member['full_name'] == 'Test Member':
                test_member = member
                break
                
        if test_member:
            print("✓ Test member found in database")
            print(f"Member details: {json.dumps(test_member, indent=2)}")
            
            # Step 4: Clean up - delete test member
            print("Step 4: Cleaning up test member...")
            delete_response = requests.delete(f"{MEMBERS_URL}/{test_member['id']}", headers=headers)
            
            if delete_response.status_code == 200:
                print("✓ Test member deleted successfully")
            else:
                print(f"Failed to delete test member: {delete_response.status_code}")
                
        else:
            print("✗ Test member not found in database")
            return False
            
        print("\n✓ All tests passed!")
        return True
        
    except requests.exceptions.ConnectionError:
        print("✗ Connection error: Make sure the backend server is running on localhost:5000")
        return False
    except Exception as e:
        print(f"✗ Unexpected error: {str(e)}")
        return False

if __name__ == '__main__':
    print("Testing Member Creation Functionality")
    print("=" * 40)
    success = test_member_creation()
    exit(0 if success else 1)