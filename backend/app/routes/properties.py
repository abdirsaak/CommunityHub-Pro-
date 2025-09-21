from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.models import Property, Member, db
from sqlalchemy.exc import IntegrityError

properties_bp = Blueprint('properties', __name__, url_prefix='/api/properties')

@properties_bp.route('/', methods=['GET'])
@jwt_required()
def get_properties():
    properties = Property.query.join(Member).all()
    return jsonify([{
        'id': p.property_id,
        'member_id': p.member_id,
        'member_name': Member.query.get(p.member_id).full_name,
        'property_type': p.property_type,
        'location': p.location,
        'width': p.width,
        'length': p.length,
        'acre': p.acre,
        'description': p.description
    } for p in properties])

@properties_bp.route('/<int:member_id>', methods=['GET'])
@jwt_required()
def get_member_properties(member_id):
    member = Member.query.get_or_404(member_id)
    properties = Property.query.filter_by(member_id=member_id).all()
    return jsonify([{
        'id': p.property_id,
        'property_type': p.property_type,
        'location': p.location,
        'width': p.width,
        'length': p.length,
        'acre': p.acre,
        'description': p.description
    } for p in properties])

@properties_bp.route('/', methods=['POST'])
@jwt_required()
def add_property():
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    member_id = data.get('member_id')
    if not Member.query.get(member_id):
        return jsonify({'message': 'Member not found'}), 404
    
    try:
        new_property = Property(
            member_id=member_id,
            property_type=data['property_type'],
            location=data.get('location'),
            width=float(data.get('width')) if data.get('width') and data.get('width').strip() else None,
            length=float(data.get('length')) if data.get('length') and data.get('length').strip() else None,
            acre=float(data.get('acre')) if data.get('acre') and data.get('acre').strip() else None,
            description=data.get('description')
        )
        
        db.session.add(new_property)
        db.session.commit()
        
        return jsonify({
            'message': 'Property added successfully',
            'property': {
                'id': new_property.property_id,
                'member_id': new_property.member_id,
                'property_type': new_property.property_type,
                'location': new_property.location,
                'width': new_property.width,
                'length': new_property.length,
                'acre': new_property.acre,
                'description': new_property.description
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@properties_bp.route('/<int:property_id>', methods=['PUT'])
@jwt_required()
def update_property(property_id):
    property = Property.query.get_or_404(property_id)
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        property.property_type = data.get('property_type', property.property_type)
        property.location = data.get('location', property.location)
        property.width = float(data.get('width')) if data.get('width') and data.get('width').strip() else None
        property.length = float(data.get('length')) if data.get('length') and data.get('length').strip() else None
        property.acre = float(data.get('acre')) if data.get('acre') and data.get('acre').strip() else None
        property.description = data.get('description', property.description)
        
        db.session.commit()
        return jsonify({
            'message': 'Property updated successfully',
            'property': {
                'id': property.property_id,
                'member_id': property.member_id,
                'property_type': property.property_type,
                'location': property.location,
                'width': property.width,
                'length': property.length,
                'acre': property.acre,
                'description': property.description
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@properties_bp.route('/<int:property_id>', methods=['DELETE'])
@jwt_required()
def delete_property(property_id):
    property = Property.query.get_or_404(property_id)
    try:
        db.session.delete(property)
        db.session.commit()
        return jsonify({'message': 'Property deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500