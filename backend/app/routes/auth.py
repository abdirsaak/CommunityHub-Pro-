from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models import Admin, db
from app.config import bcrypt

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'message': 'Username and password are required'}), 400
    
    admin = Admin.query.filter_by(username=username).first()
    if admin and admin.check_password(password):
        # If is_main_admin is True, add 'admin' to permissions if not already present
        permissions = admin.permissions.split(',')
        if admin.is_main_admin and 'admin' not in permissions:
            permissions.append('admin')
            admin.permissions = ','.join(permissions)
            db.session.commit()

        access_token = create_access_token(identity=str(admin.admin_id), additional_claims={'permissions': admin.permissions})
        return jsonify({
            'access_token': access_token,
            'admin': {
                'id': admin.admin_id,
                'username': admin.username,
                'full_name': admin.full_name,
                'email': admin.email,
                'permissions': admin.permissions,
                'is_main_admin': admin.is_main_admin
            }
        })
    return jsonify({'message': 'Invalid username or password'}), 401

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    admin_id = int(get_jwt_identity())
    admin = Admin.query.get(admin_id)
    if not admin:
        return jsonify({'message': 'Admin not found'}), 404
        
    # Create a new access token with updated permissions
    new_access_token = create_access_token(
        identity=str(admin.admin_id), 
        additional_claims={'permissions': admin.permissions}
    )
    
    return jsonify({
        'admin': {
            'id': admin.admin_id,
            'username': admin.username,
            'full_name': admin.full_name,
            'email': admin.email,
            'permissions': admin.permissions
        },
        'access_token': new_access_token
    })

@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    admin_id = int(get_jwt_identity())
    admin = Admin.query.get_or_404(admin_id)
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        if 'full_name' in data:
            admin.full_name = data['full_name']
        if 'email' in data:
            admin.email = data['email']
        if 'password' in data and data['password']:
            admin.set_password(data['password'])
        if 'permissions' in data:
            admin.permissions = data['permissions']
        
        db.session.commit()
        
        # Create a new access token with the updated permissions
        new_access_token = create_access_token(
            identity=str(admin.admin_id),
            additional_claims={'permissions': admin.permissions}
        )
        
        return jsonify({
            'message': 'Profile updated successfully',
            'admin': {
                'id': admin.admin_id,
                'username': admin.username,
                'full_name': admin.full_name,
                'email': admin.email,
                'permissions': admin.permissions
            },
            'access_token': new_access_token  # Include the new token in the response
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500