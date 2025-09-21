from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.models import Member
import requests

communication_bp = Blueprint('communication', __name__, url_prefix='/api/communication')

@communication_bp.route('/members/phones', methods=['GET'])
@jwt_required()
def get_member_phones():
    members = Member.query.filter(Member.phone_number.isnot(None)).all()
    phones = [m.phone_number for m in members]
    return jsonify({'phones': phones, 'count': len(phones)})

@communication_bp.route('/whatsapp/bulk', methods=['POST'])
@jwt_required()
def bulk_whatsapp():
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    message = data.get('message')
    instance_id = data.get('instance_id')
    api_token = data.get('api_token')
    
    if not message or not instance_id or not api_token:
        return jsonify({'message': 'Message, instance_id, and api_token are required'}), 400
    
    # Get adult members (age >= 15) with phones
    members = Member.query.filter(Member.phone_number.isnot(None), Member.age >= 15).all()
    if not members:
        return jsonify({'message': 'No members with phone numbers found'}), 404
    
    sent_count = 0
    results = []
    
    for member in members:
        phone = member.phone_number.replace('+', '')  # Clean phone number
        url = f"https://api.ultramsg.com/{instance_id}/messages/chat"
        
        payload = {
            "token": api_token,
            "to": phone,
            "body": f"Dear {member.full_name}, {message}"
        }
        
        try:
            response = requests.post(url, data=payload)
            if response.status_code == 200:
                sent_count += 1
                results.append({'phone': phone, 'status': 'sent', 'member': member.full_name})
            else:
                results.append({'phone': phone, 'status': 'failed', 'error': response.text, 'member': member.full_name})
        except Exception as e:
            results.append({'phone': phone, 'status': 'error', 'error': str(e), 'member': member.full_name})
    
    return jsonify({
        'message': f'Bulk WhatsApp sent to {sent_count}/{len(members)} members',
        'sent_count': sent_count,
        'total': len(members),
        'results': results
    })

@communication_bp.route('/test-connection', methods=['POST'])
@jwt_required()
def test_ultramsg_connection():
    """Test UltraMsg API connection by calling info endpoint"""
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    instance_id = data.get('instance_id')
    api_token = data.get('api_token')
    
    if not instance_id or not api_token:
        return jsonify({'message': 'Instance ID and API token are required'}), 400
    
    try:
        # Test with UltraMsg API to get instance info
        test_url = f"https://api.ultramsg.com/{instance_id}/info"
        headers = {
            'Authorization': f'Bearer {api_token}',
            'Content-Type': 'application/json'
        }
        
        response = requests.get(test_url, headers=headers, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            return jsonify({
                'status': 'success',
                'message': 'Connection successful! UltraMsg instance is active.',
                'instance_info': data
            })
        else:
            return jsonify({
                'status': 'failed',
                'message': 'Connection failed. Please check your Instance ID and API Token.',
                'error': response.text
            }), 400
            
    except requests.exceptions.Timeout:
        return jsonify({
            'status': 'error',
            'message': 'Connection timeout. Please check your internet connection.'
        }), 408
    except requests.exceptions.RequestException as e:
        return jsonify({
            'status': 'error',
            'message': f'Connection error: {str(e)}'
        }), 500
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Unexpected error: {str(e)}'
        }), 500