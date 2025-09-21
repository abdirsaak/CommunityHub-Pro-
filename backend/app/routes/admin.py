from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.models import Admin, db
from app.config import bcrypt

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

def check_permission(required_permission):
    """Check if current admin has required permission"""
    def decorator(f):
        def decorated_function(*args, **kwargs):
            claims = get_jwt()
            permissions = claims.get('permissions', '').split(',')
            # Clean up permissions and check
            cleaned_permissions = [p.strip() for p in permissions if p.strip()]
            if required_permission not in cleaned_permissions and 'admin' not in cleaned_permissions:
                return jsonify({'message': 'Insufficient permissions'}), 403
            return f(*args, **kwargs)
        decorated_function.__name__ = f.__name__
        return decorated_function
    return decorator

@admin_bp.route('/list', methods=['GET'])
@jwt_required()
@check_permission('admin')
def list_admins():
    """List all admins (only for main admin)"""
    try:
        admins = Admin.query.all()
        admin_list = []
        for admin in admins:
            admin_list.append({
                'id': admin.admin_id,
                'username': admin.username,
                'full_name': admin.full_name,
                'email': admin.email,
                'permissions': admin.permissions
            })
        return jsonify({'admins': admin_list})
    except Exception as e:
        return jsonify({'message': str(e)}), 500

@admin_bp.route('/create', methods=['POST'])
@jwt_required()
@check_permission('admin')
def create_admin():
    """Create a new sub-admin"""
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    required_fields = ['username', 'password', 'full_name', 'email', 'permissions']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    try:
        # Check if username or email already exists
        existing_admin = Admin.query.filter(
            (Admin.username == data['username']) | 
            (Admin.email == data['email'])
        ).first()
        
        if existing_admin:
            return jsonify({'message': 'Username or email already exists'}), 400
        
        # Create new admin
        new_admin = Admin(
            username=data['username'],
            full_name=data['full_name'],
            email=data['email'],
            permissions=data['permissions']
        )
        new_admin.set_password(data['password'])
        
        db.session.add(new_admin)
        db.session.commit()
        
        return jsonify({
            'message': 'Admin created successfully',
            'admin': {
                'id': new_admin.admin_id,
                'username': new_admin.username,
                'full_name': new_admin.full_name,
                'email': new_admin.email,
                'permissions': new_admin.permissions
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@admin_bp.route('/<int:admin_id>', methods=['PUT'])
@jwt_required()
@check_permission('admin')
def update_admin(admin_id):
    """Update an admin's details"""
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        admin = Admin.query.get_or_404(admin_id)
        
        if 'username' in data:
            # Check if new username already exists (excluding current admin)
            existing = Admin.query.filter(
                Admin.username == data['username'],
                Admin.admin_id != admin_id
            ).first()
            if existing:
                return jsonify({'message': 'Username already exists'}), 400
            admin.username = data['username']
            
        if 'full_name' in data:
            admin.full_name = data['full_name']
            
        if 'email' in data:
            # Check if new email already exists (excluding current admin)
            existing = Admin.query.filter(
                Admin.email == data['email'],
                Admin.admin_id != admin_id
            ).first()
            if existing:
                return jsonify({'message': 'Email already exists'}), 400
            admin.email = data['email']
            
        if 'password' in data and data['password']:
            admin.set_password(data['password'])
            
        if 'permissions' in data:
            admin.permissions = data['permissions']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Admin updated successfully',
            'admin': {
                'id': admin.admin_id,
                'username': admin.username,
                'full_name': admin.full_name,
                'email': admin.email,
                'permissions': admin.permissions
            }
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@admin_bp.route('/<int:admin_id>', methods=['DELETE'])
@jwt_required()
@check_permission('admin')
def delete_admin(admin_id):
    """Delete an admin"""
    try:
        current_admin_id = int(get_jwt_identity())
        
        # Prevent self-deletion
        if admin_id == current_admin_id:
            return jsonify({'message': 'Cannot delete your own account'}), 400
        
        admin = Admin.query.get_or_404(admin_id)
        db.session.delete(admin)
        db.session.commit()
        
        return jsonify({'message': 'Admin deleted successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@admin_bp.route('/permissions', methods=['GET'])
@jwt_required()
def get_current_permissions():
    """Get current admin's permissions"""
    try:
        claims = get_jwt()
        permissions_str = claims.get('permissions', '')
        permissions = [p.strip() for p in permissions_str.split(',') if p.strip()]
        return jsonify({'permissions': permissions})
    except Exception as e:
        return jsonify({'message': str(e)}), 500