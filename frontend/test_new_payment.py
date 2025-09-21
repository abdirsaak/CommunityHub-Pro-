#!/usr/bin/env python3
import requests
import json

# Test adding a new payment and checking relative time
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
        
        # Add a new payment
        print("💰 Adding new payment...")
        payment_data = {
            "member_id": 12,  # ABDIRISAK NUR
            "amount": 25.0
        }
        
        add_response = requests.post("http://localhost:5000/api/contributions/", 
                                   json=payment_data, headers=headers)
        
        if add_response.status_code == 201:
            print("✅ New payment added successfully!")
            print(f"Payment details: {add_response.json()}")
            
            # Now test dashboard to see if the new payment shows up with proper time
            print("\n📊 Testing dashboard with new payment...")
            dashboard_response = requests.get("http://localhost:5000/api/contributions/dashboard", headers=headers)
            
            if dashboard_response.status_code == 200:
                data = dashboard_response.json()
                print("✅ Dashboard updated!")
                print("Recent Payments:")
                for i, payment in enumerate(data.get('recentPayments', [])[:3]):  # Show top 3
                    print(f"  {i+1}. ${payment['amount']} - {payment['payment_date']} - {payment['member_name']}")
            else:
                print(f"❌ Dashboard failed: {dashboard_response.status_code}")
        else:
            print(f"❌ Failed to add payment: {add_response.status_code}")
            print(add_response.text)
    else:
        print(f"❌ Login failed: {login_response.status_code}")
        
except Exception as e:
    print(f"❌ Error: {e}")