from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.models import Member, db
from sqlalchemy.exc import IntegrityError
import os
import logging
from werkzeug.utils import secure_filename

members_bp = Blueprint('members', __name__, url_prefix='/api/members')

# Configure logging
logger = logging.getLogger(__name__)

# Create upload folder if not exists
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@members_bp.route('', methods=['OPTIONS'])
@members_bp.route('/', methods=['OPTIONS'])
def handle_options():
    """Handle preflight OPTIONS requests"""
    response = jsonify({'status': 'ok'})
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

@members_bp.route('/', methods=['GET'])
@jwt_required()
def get_members():
    members = Member.query.all()
    return jsonify([{
        'id': m.member_id,
        'full_name': m.full_name,
        'age': m.age,
        'email': m.email,
        'phone_number': m.phone_number,
        'address': m.address,
        'occupation_type': m.occupation_type,
        'relationship_status': m.relationship_status,
        'education_status': m.education_status,
        'member_image_url': m.member_image_url,
        'join_date': m.join_date.isoformat() if m.join_date else None,
        'country': m.country,
        'gender': m.gender,
        'preferred_payment_amount': m.preferred_payment_amount
    } for m in members])

@members_bp.route('/', methods=['POST'])
@jwt_required()
def add_member():
    logger.info("Starting member creation process")
    
    # Check if request is JSON or FormData
    content_type = request.content_type or ''
    is_json_request = 'application/json' in content_type
    
    if is_json_request:
        logger.info("Processing JSON request")
        data = request.json or {}
        image_file = None
        image_url = None
    else:
        logger.info("Processing FormData request")
        data = request.form
        image_file = request.files.get('image')
        image_url = None
        
        if image_file and allowed_file(image_file.filename):
            filename = secure_filename(image_file.filename)
            # Replace spaces with underscores and clean the full name
            clean_name = data.get('full_name', 'member').replace(' ', '_')
            filename = f"{clean_name}_{filename}"
            image_path = os.path.join(UPLOAD_FOLDER, filename)
            image_file.save(image_path)
            image_url = f"/uploads/{filename}"
            logger.info(f"Image saved to: {image_path}")
    
    logger.info(f"Received data: {dict(data)}")
    logger.info(f"Content-Type: {content_type}")
    logger.info(f"Is JSON request: {is_json_request}")
    logger.info(f"Received image file: {image_file.filename if image_file else 'None'}")

    if not data:
        logger.error("No input data provided")
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        # Handle empty email field
        email = data.get('email')
        if email and email.strip() == '':
            email = None
        
        # Handle different data access methods
        if is_json_request:
            full_name = data.get('full_name')
            age = data.get('age')
            phone_number = data.get('phone_number')
            address = data.get('address')
            occupation_type = data.get('occupation_type')
            relationship_status = data.get('relationship_status')
            education_status = data.get('education_status')
            country = data.get('country', 'Somali')  # Default to Somali
            gender = data.get('gender')
            preferred_payment_amount = data.get('preferred_payment_amount')
        else:
            full_name = data.get('full_name')
            age = int(data.get('age', 0)) if data.get('age') else 0
            phone_number = data.get('phone_number')
            address = data.get('address')
            occupation_type = data.get('occupation_type')
            relationship_status = data.get('relationship_status')
            education_status = data.get('education_status')
            country = data.get('country', 'Somali')  # Default to Somali
            gender = data.get('gender')
            preferred_payment_amount = data.get('preferred_payment_amount')
        
        logger.info(f"Creating member with data: full_name={full_name}, age={age}, email={email}")
            
        new_member = Member(
            full_name=full_name,
            age=int(age) if age else 0,
            email=email,
            phone_number=phone_number or None,
            address=address or None,
            occupation_type=occupation_type or None,
            relationship_status=relationship_status or None,
            education_status=education_status or None,
            country=country,
            gender=gender or None,
            member_image_url=image_url,
            has_paid=False,
            preferred_payment_amount=float(preferred_payment_amount) if preferred_payment_amount else None
        )
        
        logger.info("Member object created, adding to database...")
        db.session.add(new_member)
        db.session.commit()
        logger.info(f"Member added successfully with ID: {new_member.member_id}")
        
        return jsonify({
            'message': 'Member added successfully',
            'member': {
                'id': new_member.member_id,
                'full_name': new_member.full_name,
                'age': new_member.age,
                'email': new_member.email,
                'phone_number': new_member.phone_number,
                'address': new_member.address,
                'occupation_type': new_member.occupation_type,
                'relationship_status': new_member.relationship_status,
                'education_status': new_member.education_status,
                'member_image_url': new_member.member_image_url,
                'join_date': new_member.join_date.isoformat() if new_member.join_date else None,
                'country': new_member.country,
                'gender': new_member.gender,
                'preferred_payment_amount': new_member.preferred_payment_amount
            }
        }), 201
    except IntegrityError as e:
        db.session.rollback()
        logger.error(f"IntegrityError during member creation: {str(e)}")
        return jsonify({'message': 'Emailka ama number hori ayuu ujiraa.'}), 400
    except Exception as e:
        db.session.rollback()
        logger.error(f"Unexpected error during member creation: {str(e)}")
        return jsonify({'message': str(e)}), 500

@members_bp.route('/<int:member_id>', methods=['OPTIONS'])
def handle_member_options(member_id):
    """Handle preflight OPTIONS requests for individual members"""
    response = jsonify({'status': 'ok'})
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

@members_bp.route('/<int:member_id>', methods=['GET'])
@jwt_required()
def get_member(member_id):
    member = Member.query.get_or_404(member_id)
    return jsonify({
        'id': member.member_id,
        'full_name': member.full_name,
        'age': member.age,
        'email': member.email,
        'phone_number': member.phone_number,
        'address': member.address,
        'occupation_type': member.occupation_type,
        'relationship_status': member.relationship_status,
        'education_status': member.education_status,
        'member_image_url': member.member_image_url,
        'join_date': member.join_date.isoformat() if member.join_date else None,
        'country': member.country,
        'gender': member.gender,
        'preferred_payment_amount': member.preferred_payment_amount
    })

@members_bp.route('/<int:member_id>', methods=['PUT'])
@jwt_required()
def update_member(member_id):
    member = Member.query.get_or_404(member_id)
    data = request.form
    image_file = request.files.get('image')
    image_url = member.member_image_url

    if image_file and allowed_file(image_file.filename):
        filename = secure_filename(image_file.filename)
        # Replace spaces with underscores and clean the full name
        clean_name = member.full_name.replace(' ', '_')
        filename = f"{clean_name}_{filename}"
        image_path = os.path.join(UPLOAD_FOLDER, filename)
        image_file.save(image_path)
        image_url = f"/uploads/{filename}"

    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        for key, value in data.items():
            if key == 'full_name':
                member.full_name = value
            elif key == 'age':
                member.age = int(value)
            elif key == 'email':
                # Handle empty email field
                member.email = value.strip() if value and value.strip() else None
            elif key == 'phone_number':
                member.phone_number = value if value else None
            elif key == 'address':
                member.address = value if value else None
            elif key == 'occupation_type':
                member.occupation_type = value if value else None
            elif key == 'relationship_status':
                member.relationship_status = value if value else None
            elif key == 'education_status':
                member.education_status = value if value else None
            elif key == 'country':
                member.country = value if value else 'Somali'  # Default to Somali
            elif key == 'gender':
                member.gender = value if value else None
            elif key == 'preferred_payment_amount':
                member.preferred_payment_amount = float(value) if value else None
            # has_paid field removed per requirements
        
        member.member_image_url = image_url
        
        db.session.commit()
        return jsonify({
            'message': 'Member updated successfully',
            'member': {
                'id': member.member_id,
                'full_name': member.full_name,
                'age': member.age,
                'email': member.email,
                'phone_number': member.phone_number,
                'address': member.address,
                'occupation_type': member.occupation_type,
                'relationship_status': member.relationship_status,
                'education_status': member.education_status,
                'member_image_url': member.member_image_url,
                'has_paid': bool(member.has_paid),
                'join_date': member.join_date.isoformat() if member.join_date else None,
                'country': member.country,
                'gender': member.gender,
                'preferred_payment_amount': member.preferred_payment_amount
            }
        })
    except IntegrityError:
        db.session.rollback()
        return jsonify({'message': 'Emailka ama number hori ayuu ujiraa.'}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@members_bp.route('/<int:member_id>', methods=['DELETE'])
@jwt_required()
def delete_member(member_id):
    member = Member.query.get_or_404(member_id)
    try:
        db.session.delete(member)
        db.session.commit()
        return jsonify({'message': 'Member deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500