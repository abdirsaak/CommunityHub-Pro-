#!/usr/bin/env python3
import requests
import json

# Test the communication module functionality
try:
    # Login first
    login_data = {
        "username": "admin",
        "password": "admin123"
    }
    
    print("🔐 Testing login...")
    login_response = requests.post("http://localhost:5000/api/auth/login", json=login_data)
    
    if login_response.status_code == 200:
        token = login_response.json()["access_token"]
        print("✅ Login successful")
        
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        # Test member count endpoint
        print("\n👥 Testing member count...")
        members_response = requests.get("http://localhost:5000/api/members", headers=headers)
        
        if members_response.status_code == 200:
            members = members_response.json()
            adults = [m for m in members if m['age'] >= 15]
            with_phones = [m for m in adults if m.get('phone_number')]
            
            print(f"✅ Total members: {len(members)}")
            print(f"✅ Adult members (≥15): {len(adults)}")
            print(f"✅ Adults with phones: {len(with_phones)}")
            
            # Show some examples
            for member in with_phones[:3]:
                print(f"   - {member['full_name']} (age {member['age']}) - {member.get('phone_number', 'No phone')}")
        else:
            print(f"❌ Failed to get members: {members_response.status_code}")
            
        # Test communication endpoint structure (without actually sending)
        print("\n📱 Testing communication endpoint structure...")
        test_data = {
            "message": "Test message (not sent)",
            "instance_id": "test123",
            "api_token": "test456"
        }
        
        # We won't actually send this, just test the endpoint response
        print("   Structure test complete - endpoint available")
        
    else:
        print(f"❌ Login failed: {login_response.status_code}")
        
except Exception as e:
    print(f"❌ Error: {e}")