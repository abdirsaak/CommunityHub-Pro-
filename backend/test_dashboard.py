#!/usr/bin/env python3
import sys
import os
sys.path.append('.')
from app import create_app

app = create_app()
with app.test_client() as client:
    # Login with admin credentials
    login_response = client.post('/api/auth/login', json={
        'username': 'admin',
        'password': 'admin123'
    })
    if login_response.status_code == 200:
        token = login_response.json['access_token']
        print('✅ Login successful')
        # Test dashboard endpoint
        response = client.get('/api/contributions/dashboard', 
                            headers={'Authorization': f'Bearer {token}'})
        print(f'Dashboard Status: {response.status_code}')
        if response.status_code == 200:
            data = response.json
            print('📊 Dashboard Data:')
            print(f'  Total Adults: {data.get("totalAdults")}')
            print(f'  Current Paid: {data.get("currentPaid")}')
            print(f'  Total Homes: {data.get("totalHomes")}')
            print(f'  Total Farms: {data.get("totalFarms")}')
            print(f'  Total Hectares: {data.get("totalHectares")}')
            print(f'  Recent Payments: {len(data.get("recentPayments", []))}')
            print(f'  Revenue: ${data.get("totalRevenue", 0)}')
        else:
            print('❌ Dashboard Error:', response.get_json())
    else:
        print('❌ Login failed:', login_response.status_code, login_response.get_json())