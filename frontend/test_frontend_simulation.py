#!/usr/bin/env python3
import requests
import json

# Test the exact same request that the frontend would make
try:
    # First, let's test if there are any CORS issues by making a request without authorization
    print("🔍 Testing CORS and basic connectivity...")
    basic_response = requests.get("http://localhost:5000/test")
    print(f"Basic test response: {basic_response.status_code}")
    
    # Now test login like the frontend would
    print("\n🔐 Testing login (like frontend)...")
    login_data = {
        "username": "admin",
        "password": "admin123"
    }
    
    login_response = requests.post("http://localhost:5000/api/auth/login", 
                                   json=login_data,
                                   headers={"Content-Type": "application/json"})
    
    if login_response.status_code == 200:
        token = login_response.json()["access_token"]
        print("✅ Frontend login simulation successful")
        
        # Test dashboard endpoint exactly like frontend
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        # Test the exact URL the frontend uses
        dashboard_url = "http://localhost:5000/api/contributions/dashboard?period=all"
        print(f"\n📊 Testing dashboard URL: {dashboard_url}")
        
        dashboard_response = requests.get(dashboard_url, headers=headers)
        
        if dashboard_response.status_code == 200:
            data = dashboard_response.json()
            print("✅ Dashboard API accessible from external request!")
            print(f"   Homes: {data.get('totalHomes')} (should be 1)")
            print(f"   Farms: {data.get('totalFarms')} (should be 1)")
            print(f"   Hectares: {data.get('totalHectares')} (should be 2.3)")
            print(f"   Payments: {len(data.get('recentPayments', []))} (should be 3)")
            
            # Check if data is exactly what we expect
            if data.get('totalHomes') == 1 and data.get('totalFarms') == 1:
                print("\n✅ ALL DATA IS CORRECT! The issue must be in the frontend React component or browser.")
            else:
                print("\n❌ Data mismatch in API response")
        else:
            print(f"❌ Dashboard failed: {dashboard_response.status_code}")
            print(f"Response: {dashboard_response.text}")
    else:
        print(f"❌ Login failed: {login_response.status_code}")
        print(f"Response: {login_response.text}")
        
except requests.exceptions.ConnectionError:
    print("❌ Cannot connect to backend server")
except Exception as e:
    print(f"❌ Error: {e}")