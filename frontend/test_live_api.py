#!/usr/bin/env python3
import requests
import json

# Test live dashboard API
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
        
        # Test dashboard endpoint
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        print("📊 Testing dashboard API...")
        dashboard_response = requests.get("http://localhost:5000/api/contributions/dashboard", headers=headers)
        
        if dashboard_response.status_code == 200:
            data = dashboard_response.json()
            print("✅ Dashboard API working!")
            print(f"   Total Homes: {data.get('totalHomes')}")
            print(f"   Total Farms: {data.get('totalFarms')}")
            print(f"   Total Hectares: {data.get('totalHectares')}")
            print(f"   Recent Payments: {len(data.get('recentPayments', []))}")
            print(f"   Total Revenue: ${data.get('totalRevenue')}")
            print("\n📋 Full Response:")
            print(json.dumps(data, indent=2))
        else:
            print(f"❌ Dashboard API failed: {dashboard_response.status_code}")
            print(dashboard_response.text)
    else:
        print(f"❌ Login failed: {login_response.status_code}")
        print(login_response.text)
        
except requests.exceptions.ConnectionError:
    print("❌ Cannot connect to backend server at http://localhost:5000")
    print("Make sure the backend server is running!")
except Exception as e:
    print(f"❌ Error: {e}")