from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.models import Member, Property, Contribution, db
from sqlalchemy import func

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/api/dashboard')

@dashboard_bp.route('/metrics', methods=['GET'])
@jwt_required()
def get_metrics():
    total_members = db.session.query(func.count(Member.member_id)).scalar()
    total_properties = db.session.query(func.count(Property.property_id)).scalar()
    total_homes = db.session.query(func.count(Property.property_id)).filter_by(property_type='Home').scalar()
    total_farms = db.session.query(func.count(Property.property_id)).filter_by(property_type='Farm').scalar()
    total_acreage = db.session.query(func.sum(Property.acre)).filter_by(property_type='Farm').scalar() or 0
    
    # Contribution summary
    total_adults = db.session.query(func.count(Member.member_id)).filter(Member.age >= 15).scalar()
    paid_count = db.session.query(func.count(Member.member_id)).filter(Member.age >= 15, Member.has_paid == True).scalar()
    not_paid_count = total_adults - paid_count
    
    return jsonify({
        'total_members': total_members,
        'total_properties': total_properties,
        'total_homes': total_homes,
        'total_farms': total_farms,
        'total_acreage': float(total_acreage),
        'contribution_summary': {
            'total_adults': total_adults,
            'paid_count': paid_count,
            'not_paid_count': not_paid_count
        }
    })