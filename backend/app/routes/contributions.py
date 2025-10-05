from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Contribution, Member, Property, PaymentConfig, PaymentAmount, db
from sqlalchemy import func, or_
from datetime import datetime, timedelta
from flask_cors import cross_origin
from dateutil.relativedelta import relativedelta

contributions_bp = Blueprint('contributions', __name__, url_prefix='/api/contributions')

@contributions_bp.route('/', methods=['GET'])
@jwt_required()
def get_contributions():
    contributions = Contribution.query.all()
    return jsonify([{
        'id': c.contribution_id,
        'member_id': c.member_id,
        'amount': c.amount,
        'payment_date': c.payment_date.isoformat() if c.payment_date else None,
        'payment_status': c.payment_status,
        'admin_id': c.admin_id
    } for c in contributions])

@contributions_bp.route('/', methods=['POST'])
@jwt_required()
def add_contribution():
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    member_id = data.get('member_id')
    member = Member.query.get_or_404(member_id)
    admin_id = int(get_jwt_identity())
    
    # Update has_paid for the member
    member.has_paid = True
    
    try:
        new_contribution = Contribution(
            member_id=member_id,
            amount=data['amount'],
            payment_date=data.get('payment_date') and datetime.strptime(data.get('payment_date'), '%Y-%m-%d') or datetime.now(),
            payment_status=data.get('payment_status', 'Paid'),
            admin_id=admin_id
        )
        
        db.session.add(new_contribution)
        db.session.commit()
        
        return jsonify({
            'message': 'Contribution added and payment status updated successfully',
            'contribution': {
                'id': new_contribution.contribution_id,
                'member_id': new_contribution.member_id,
                'amount': new_contribution.amount,
                'payment_date': new_contribution.payment_date.isoformat() if new_contribution.payment_date else None,
                'payment_status': new_contribution.payment_status,
                'admin_id': new_contribution.admin_id
            },
            'member': {
                'id': member.member_id,
                'full_name': member.full_name,
                'has_paid': bool(member.has_paid)
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/<int:contribution_id>', methods=['GET'])
@jwt_required()
def get_contribution(contribution_id):
    contribution = Contribution.query.get_or_404(contribution_id)
    return jsonify({
        'id': contribution.contribution_id,
        'member_id': contribution.member_id,
        'amount': contribution.amount,
        'payment_date': contribution.payment_date.isoformat() if contribution.payment_date else None,
        'payment_status': contribution.payment_status,
        'admin_id': contribution.admin_id
    })

@contributions_bp.route('/pay/<int:member_id>', methods=['POST'])
@jwt_required()
def pay_for_member(member_id):
    data = request.json or {}
    amount = data.get('amount', 100.0)
    payment_date = data.get('payment_date')
    payment_method = data.get('payment_method', 'Cash')
    notes = data.get('notes', '')
    coverage_months = data.get('coverage_months', 1)  # Default to 1 month
    coverage_start_date = data.get('coverage_start_date')
    coverage_end_date = data.get('coverage_end_date')
    admin_id = int(get_jwt_identity())
    
    member = Member.query.get_or_404(member_id)
    member.has_paid = True
    
    try:
        # Parse payment_date if provided, otherwise use current datetime
        parsed_date = None
        if payment_date:
            try:
                # If only date is provided, parse it and add current time
                date_obj = datetime.strptime(payment_date, '%Y-%m-%d').date()
                current_time = datetime.now().time()
                parsed_date = datetime.combine(date_obj, current_time)
            except ValueError:
                return jsonify({'message': 'Invalid date format. Use YYYY-MM-DD'}), 400
        else:
            # Use current datetime if no date provided
            parsed_date = datetime.now()
        
        # Parse coverage dates if provided
        parsed_coverage_start = None
        parsed_coverage_end = None
        
        if coverage_start_date:
            try:
                parsed_coverage_start = datetime.strptime(coverage_start_date, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'message': 'Invalid coverage start date format. Use YYYY-MM-DD'}), 400
        
        if coverage_end_date:
            try:
                parsed_coverage_end = datetime.strptime(coverage_end_date, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'message': 'Invalid coverage end date format. Use YYYY-MM-DD'}), 400
        
        # If no coverage dates provided but coverage_months > 1, calculate them
        if not parsed_coverage_start and not parsed_coverage_end and coverage_months > 1:
            parsed_coverage_start = parsed_date.date()
            # Calculate end date based on coverage months
            from dateutil.relativedelta import relativedelta
            parsed_coverage_end = parsed_coverage_start + relativedelta(months=coverage_months-1)
        
        # If only coverage start date is provided, calculate end date
        elif parsed_coverage_start and not parsed_coverage_end and coverage_months > 1:
            # Calculate end date based on coverage months from start date
            from dateutil.relativedelta import relativedelta
            parsed_coverage_end = parsed_coverage_start + relativedelta(months=coverage_months-1)
        
        # Calculate total amount based on coverage months
        total_amount = amount * coverage_months
        
        new_contribution = Contribution(
            member_id=member_id,
            amount=total_amount,
            payment_date=parsed_date,
            payment_status='Paid',
            payment_method=payment_method,
            notes=notes,
            admin_id=admin_id,
            coverage_months=coverage_months,
            coverage_start_date=parsed_coverage_start,
            coverage_end_date=parsed_coverage_end
        )
        
        db.session.add(new_contribution)
        db.session.commit()
        
        return jsonify({
            'message': f'Payment of ${total_amount} recorded successfully for {member.full_name} covering {coverage_months} month(s)',
            'contribution': {
                'id': new_contribution.contribution_id,
                'amount': new_contribution.amount,
                'payment_date': new_contribution.payment_date.isoformat() if new_contribution.payment_date else None,
                'payment_status': new_contribution.payment_status,
                'payment_method': payment_method,
                'notes': notes,
                'coverage_months': new_contribution.coverage_months,
                'coverage_start_date': new_contribution.coverage_start_date.isoformat() if new_contribution.coverage_start_date else None,
                'coverage_end_date': new_contribution.coverage_end_date.isoformat() if new_contribution.coverage_end_date else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/<int:contribution_id>', methods=['PUT'])
@jwt_required()
def update_contribution(contribution_id):
    contribution = Contribution.query.get_or_404(contribution_id)
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        contribution.amount = data.get('amount', contribution.amount)
        contribution.payment_date = data.get('payment_date', contribution.payment_date)
        contribution.payment_status = data.get('payment_status', contribution.payment_status)
        
        db.session.commit()
        return jsonify({
            'message': 'Contribution updated successfully',
            'contribution': {
                'id': contribution.contribution_id,
                'member_id': contribution.member_id,
                'amount': contribution.amount,
                'payment_date': contribution.payment_date.isoformat() if contribution.payment_date else None,
                'payment_status': contribution.payment_status,
                'admin_id': contribution.admin_id
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/<int:contribution_id>', methods=['DELETE'])
@jwt_required()
def delete_contribution(contribution_id):
    contribution = Contribution.query.get_or_404(contribution_id)
    try:
        db.session.delete(contribution)
        # Note: Do not revert has_paid here, as it might be based on latest payment
        db.session.commit()
        return jsonify({'message': 'Contribution deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/members/adult', methods=['GET'])
@jwt_required()
def get_adult_members():
    from_date = request.args.get('from_date')  # Expected format: 'YYYY-MM-DD'
    to_date = request.args.get('to_date')      # Expected format: 'YYYY-MM-DD'
    
    if from_date and to_date:
        # Filter contributions by date range
        try:
            from datetime import datetime
            start_date = datetime.strptime(from_date, '%Y-%m-%d').date()
            end_date = datetime.strptime(to_date, '%Y-%m-%d').date()
            
            from datetime import datetime, timedelta
            # Get adult members with their payment status for the specified date range
            adult_members = db.session.query(Member).filter(Member.age >= 15).all()
            
            # Get payment config
            config = db.session.query(PaymentConfig).first()
            if not config:
                config = PaymentConfig(cycle_days=30, cycle_unit='days')
            
            # Calculate cycle period
            now = datetime.utcnow()
            cycle_start = now - timedelta(days=config.cycle_days)
            
            result = []
            for member in adult_members:
                # Check if member has paid in current cycle
                latest_payment = db.session.query(Contribution).filter(
                    Contribution.member_id == member.member_id,
                    Contribution.payment_date >= cycle_start,
                    Contribution.payment_status == 'Paid'
                ).order_by(Contribution.payment_date.desc()).first()
                
                # Check if the payment also falls within the selected date range
                end_date_inclusive = end_date + timedelta(days=1)
                has_paid_in_range = db.session.query(Contribution).filter(
                    Contribution.member_id == member.member_id,
                    Contribution.payment_date >= start_date,
                    Contribution.payment_date < end_date_inclusive,
                    Contribution.payment_status == 'Paid'
                ).first() is not None

                # Member is considered paid if they have paid in the current cycle
                is_paid = latest_payment is not None
                
                result.append({
                    'id': member.member_id,
                    'full_name': member.full_name,
                    'age': member.age,
                    'email': member.email,
                    'phone_number': member.phone_number,
                    'address': member.address,
                    'occupation_type': member.occupation_type,
                    'relationship_status': member.relationship_status,
                    'education_status': member.education_status,
                    'country': member.country,  # Add country field
                    'gender': member.gender,  # Add gender field
                    'preferred_payment_amount': member.preferred_payment_amount,  # Add preferred payment amount
                    'has_paid': is_paid
                })
            
            return jsonify(result)
            
        except ValueError:
            return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    else:
        # Return all adult members with current payment status
        adult_members = Member.query.filter(Member.age >= 15).all()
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
            'country': m.country,  # Add country field
            'gender': m.gender,  # Add gender field
            'preferred_payment_amount': m.preferred_payment_amount,  # Add preferred payment amount
            'has_paid': bool(m.has_paid)
        } for m in adult_members])

@contributions_bp.route('/summary', methods=['GET'])
@jwt_required()
def contribution_summary():
    total_adults = db.session.query(func.count(Member.member_id)).filter(Member.age >= 15).scalar()
    paid_count = db.session.query(func.count(Member.member_id)).filter(Member.age >= 15, Member.has_paid == True).scalar()
    not_paid_count = total_adults - paid_count
    
    return jsonify({
        'total_adults': total_adults,
        'paid_count': paid_count,
        'not_paid_count': not_paid_count
    })

@contributions_bp.route('/config', methods=['GET'])
@jwt_required()
def get_payment_config():
    config = PaymentConfig.query.first()
    if not config:
        # Create default config if none exists
        config = PaymentConfig(cycle_days=30, cycle_unit='days')
        db.session.add(config)
        db.session.commit()
    
    return jsonify({
        'cycle_days': config.cycle_days,
        'cycle_unit': getattr(config, 'cycle_unit', 'days'),
        'last_reset_date': config.last_reset_date.isoformat() if config.last_reset_date else None
    })

@contributions_bp.route('/config', methods=['PUT'])
@jwt_required()
def update_payment_config():
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    config = PaymentConfig.query.first()
    if not config:
        config = PaymentConfig()
        db.session.add(config)
    
    try:
        config.cycle_days = data.get('cycle_days', config.cycle_days)
        config.cycle_unit = data.get('cycle_unit', 'days')
        db.session.commit()
        
        return jsonify({
            'message': f'Payment configuration updated to {config.cycle_days} {config.cycle_unit}',
            'cycle_days': config.cycle_days,
            'cycle_unit': config.cycle_unit,
            'last_reset_date': config.last_reset_date.isoformat() if config.last_reset_date else None
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/reset-cycle', methods=['POST'])
@jwt_required()
def reset_payment_cycle():
    data = request.json or {}
    reason = data.get('reason', 'Manual Reset')
    effective_date = data.get('effective_date')
    notes = data.get('notes', '')
    
    try:
        # Parse effective_date if provided
        parsed_date = None
        if effective_date:
            try:
                parsed_date = datetime.strptime(effective_date, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'message': 'Invalid date format. Use YYYY-MM-DD'}), 400
        
        # Reset all adult members to not paid
        adult_members = Member.query.filter(Member.age >= 15).all()
        for member in adult_members:
            member.has_paid = False
        
        # Update config with reset date
        config = PaymentConfig.query.first()
        if not config:
            config = PaymentConfig()
            db.session.add(config)
        
        config.last_reset_date = parsed_date if parsed_date else datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': f'Payment cycle reset successfully. {len(adult_members)} adult members set to "Not Paid" status.',
            'reset_count': len(adult_members),
            'reset_date': config.last_reset_date.isoformat(),
            'reason': reason,
            'notes': notes
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/check-reset', methods=['POST'])
@jwt_required()
def check_automatic_reset():
    try:
        config = PaymentConfig.query.first()
        if not config:
            return jsonify({'reset_performed': False, 'message': 'No payment configuration found'})
        
        if not config.last_reset_date:
            # First time setup - perform reset
            adult_members = Member.query.filter(Member.age >= 15).all()
            for member in adult_members:
                member.has_paid = False
            
            config.last_reset_date = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'reset_performed': True,
                'message': f'Initial payment cycle started. {len(adult_members)} adult members set to "Not Paid" status.',
                'reset_count': len(adult_members)
            })
        
        # Check if cycle time has passed based on unit
        now = datetime.utcnow()
        time_since_reset = now - config.last_reset_date
        cycle_unit = getattr(config, 'cycle_unit', 'days')
        
        if cycle_unit == 'minutes':
            time_passed = time_since_reset.total_seconds() / 60
            should_reset = time_passed >= config.cycle_days
            remaining = config.cycle_days - time_passed
        elif cycle_unit == 'hours':
            time_passed = time_since_reset.total_seconds() / 3600
            should_reset = time_passed >= config.cycle_days
            remaining = config.cycle_days - time_passed
        else:  # days
            time_passed = time_since_reset.days
            should_reset = time_passed >= config.cycle_days
            remaining = config.cycle_days - time_passed
        
        if should_reset:
            # Time to reset
            adult_members = Member.query.filter(Member.age >= 15).all()
            for member in adult_members:
                member.has_paid = False
            
            config.last_reset_date = now
            db.session.commit()
            
            return jsonify({
                'reset_performed': True,
                'message': f'Automatic payment cycle reset performed. {len(adult_members)} adult members set to "Not Paid" status after {config.cycle_days} {cycle_unit}.',
                'reset_count': len(adult_members),
                'time_passed': time_passed,
                'cycle_interval': f'{config.cycle_days} {cycle_unit}'
            })
        else:
            return jsonify({
                'reset_performed': False,
                'message': f'Next reset in {remaining:.1f} {cycle_unit}',
                'time_passed': time_passed,
                'cycle_interval': f'{config.cycle_days} {cycle_unit}'
            })
            
    except Exception as e:
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_data():
    try:
        period = request.args.get('period', 'all')
        
        # Calculate date range based on period
        end_date = datetime.utcnow().date()
        start_date = None
        
        if period == 'current_month':
            start_date = end_date.replace(day=1)
        elif period == 'last_month':
            if end_date.month == 1:
                start_date = end_date.replace(year=end_date.year-1, month=12, day=1)
                end_date_temp = end_date.replace(year=end_date.year-1, month=12, day=31)
            else:
                start_date = end_date.replace(month=end_date.month-1, day=1)
                # Get last day of previous month
                import calendar
                last_day = calendar.monthrange(end_date.year, end_date.month-1)[1]
                end_date_temp = end_date.replace(month=end_date.month-1, day=last_day)
            end_date = end_date_temp
        elif period == 'last_3_months':
            start_date = end_date.replace(day=1) - timedelta(days=90)
        elif period == 'last_6_months':
            start_date = end_date.replace(day=1) - timedelta(days=180)
        elif period == 'current_year':
            start_date = end_date.replace(month=1, day=1)
        
        # Basic counts
        total_members = db.session.query(func.count(Member.member_id)).scalar()
        total_adults = db.session.query(func.count(Member.member_id)).filter(Member.age >= 15).scalar()
        current_paid = db.session.query(func.count(Member.member_id)).filter(
            Member.age >= 15, Member.has_paid == True
        ).scalar()
        current_not_paid = total_adults - current_paid
        
        # Gender statistics for adults
        total_male_adults = db.session.query(func.count(Member.member_id)).filter(
            Member.age >= 15, Member.gender == 'Male'
        ).scalar() or 0
        total_female_adults = db.session.query(func.count(Member.member_id)).filter(
            Member.age >= 15, Member.gender == 'Female'
        ).scalar() or 0
        
        # Occupation statistics
        total_employed = db.session.query(func.count(Member.member_id)).filter(
            Member.occupation_type == 'Employed'
        ).scalar() or 0
        total_not_employed = db.session.query(func.count(Member.member_id)).filter(
            Member.occupation_type == 'Non employed'
        ).scalar() or 0
        total_farmers = db.session.query(func.count(Member.member_id)).filter(
            Member.occupation_type == 'Farmer'
        ).scalar() or 0
        
        # Education statistics
        total_educated = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status.isnot(None),
            Member.education_status != 'Not educated'
        ).scalar() or 0
        total_bachelors = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status == 'Bachelor'
        ).scalar() or 0
        total_masters = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status == 'Master'
        ).scalar() or 0
        total_phds = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status == 'PHD'
        ).scalar() or 0
        total_schooled = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status == 'School'
        ).scalar() or 0
        total_not_educated = db.session.query(func.count(Member.member_id)).filter(
            Member.education_status == 'Not educated'
        ).scalar() or 0
        
        # Historical payment data
        if start_date:
            historical_query = db.session.query(func.count(Contribution.contribution_id)).filter(
                Contribution.payment_date >= start_date,
                Contribution.payment_date <= end_date,
                Contribution.payment_status == 'Paid'
            )
            revenue_query = db.session.query(func.sum(Contribution.amount)).filter(
                Contribution.payment_date >= start_date,
                Contribution.payment_date <= end_date,
                Contribution.payment_status == 'Paid'
            )
        else:
            historical_query = db.session.query(func.count(Contribution.contribution_id)).filter(
                Contribution.payment_status == 'Paid'
            )
            revenue_query = db.session.query(func.sum(Contribution.amount)).filter(
                Contribution.payment_status == 'Paid'
            )
        
        historical_paid = historical_query.scalar() or 0
        total_revenue = revenue_query.scalar() or 0
        
        # Property statistics
        try:
            total_homes = db.session.query(func.count(Property.property_id)).filter(
                Property.property_type == 'Home'
            ).scalar() or 0
        except Exception as e:
            print(f"Error fetching homes: {e}")
            total_homes = 0
        
        try:
            total_farms = db.session.query(func.count(Property.property_id)).filter(
                Property.property_type == 'Farm'
            ).scalar() or 0
        except Exception as e:
            print(f"Error fetching farms: {e}")
            total_farms = 0
        
        try:
            total_hectares = db.session.query(func.sum(Property.acre)).filter(
                Property.property_type == 'Farm'
            ).scalar() or 0
        except Exception as e:
            print(f"Error fetching hectares: {e}")
            total_hectares = 0
            
        # If no properties exist, get total count for debugging
        total_properties = db.session.query(func.count(Property.property_id)).scalar() or 0
        print(f"Debug: Total properties: {total_properties}, Homes: {total_homes}, Farms: {total_farms}, Hectares: {total_hectares}")
        
            # Recent payments
        try:
            recent_payments_query = db.session.query(
                Contribution, Member.full_name
            ).join(Member, Contribution.member_id == Member.member_id).filter(
                Contribution.payment_status == 'Paid'
            ).order_by(Contribution.payment_date.desc())
            
            if period in ['current_month', 'last_month', 'last_3_months', 'last_6_months', 'current_year'] and start_date:
                recent_payments_query = recent_payments_query.filter(
                    Contribution.payment_date >= start_date,
                    Contribution.payment_date <= end_date
                )
            
            # Always limit to 10 most recent payments after applying date filter
            recent_payments_query = recent_payments_query.limit(10)
            recent_payments_data = recent_payments_query.all()
            print(f"Debug: Found {len(recent_payments_data)} recent payments")
            
        except Exception as e:
            print(f"Error fetching recent payments: {e}")
            recent_payments_data = []
            
        recent_payments = []
        
        for contribution, member_name in recent_payments_data:
            try:
                recent_payments.append({
                    'member_name': member_name,
                    'amount': float(contribution.amount),
                    'payment_date': contribution.payment_date.isoformat() if contribution.payment_date else None,
                    'payment_method': getattr(contribution, 'payment_method', 'Cash'),
                    'payment_status': contribution.payment_status
                })
            except Exception as e:
                print(f"Error processing payment record: {e}")
                continue
                
        # If no recent payments found, get total contribution count for debugging
        total_contributions = db.session.query(func.count(Contribution.contribution_id)).scalar() or 0
        print(f"Debug: Total contributions in DB: {total_contributions}")
        
        return jsonify({
            'totalMembers': total_members,
            'totalAdults': total_adults,
            'totalMaleAdults': total_male_adults,  # Add male adult count
            'totalFemaleAdults': total_female_adults,  # Add female adult count
            'currentPaid': current_paid,
            'currentNotPaid': current_not_paid,
            'historicalPaid': historical_paid,
            'totalRevenue': float(total_revenue),
            'totalHomes': total_homes,
            'totalFarms': total_farms,
            'totalHectares': float(total_hectares),
            'totalEmployed': total_employed,
            'totalNotEmployed': total_not_employed,
            'totalFarmers': total_farmers,
            'totalEducated': total_educated,
            'totalBachelors': total_bachelors,
            'totalMasters': total_masters,
            'totalPHDs': total_phds,
            'totalSchooled': total_schooled,
            'totalNotEducated': total_not_educated,
            'recentPayments': recent_payments,
            'period': period
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Payment Amounts Management Endpoints
@contributions_bp.route('/payment-amounts', methods=['GET'])
@jwt_required()
def get_payment_amounts():
    """Get all active payment amounts"""
    payment_amounts = PaymentAmount.query.filter_by(is_active=True).order_by(PaymentAmount.amount).all()
    return jsonify([{
        'id': pa.amount_id,
        'amount': pa.amount,
        'description': pa.description,
        'is_default': pa.is_default,
        'created_date': pa.created_date.isoformat() if pa.created_date else None
    } for pa in payment_amounts])

@contributions_bp.route('/payment-amounts', methods=['POST'])
@jwt_required()
def add_payment_amount():
    """Add a new payment amount"""
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    amount = data.get('amount')
    description = data.get('description')
    is_default = data.get('is_default', False)
    
    if amount is None or amount == '' or not description:
        return jsonify({'message': 'Amount and description are required'}), 400
    
    # Convert amount to float and validate
    try:
        amount_float = float(amount)
        if amount_float <= 0:
            return jsonify({'message': 'Amount must be greater than 0'}), 400
    except (ValueError, TypeError):
        return jsonify({'message': 'Amount must be a valid number'}), 400
    
    try:
        # If setting as default, remove default from others
        if is_default:
            PaymentAmount.query.filter_by(is_default=True).update({'is_default': False})
        
        new_amount = PaymentAmount(
            amount=amount_float,
            description=description,
            is_default=is_default
        )
        
        db.session.add(new_amount)
        db.session.commit()
        
        return jsonify({
            'message': 'Payment amount added successfully',
            'payment_amount': {
                'id': new_amount.amount_id,
                'amount': new_amount.amount,
                'description': new_amount.description,
                'is_default': new_amount.is_default,
                'created_date': new_amount.created_date.isoformat() if new_amount.created_date else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/payment-amounts/<int:amount_id>', methods=['PUT'])
@jwt_required()
def update_payment_amount(amount_id):
    """Update a payment amount"""
    payment_amount = PaymentAmount.query.get_or_404(amount_id)
    data = request.json
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        if 'amount' in data:
            try:
                amount_float = float(data['amount'])
                if amount_float <= 0:
                    return jsonify({'message': 'Amount must be greater than 0'}), 400
                payment_amount.amount = amount_float
            except (ValueError, TypeError):
                return jsonify({'message': 'Amount must be a valid number'}), 400
        
        if 'description' in data:
            payment_amount.description = data['description']
        
        if 'is_default' in data and data['is_default']:
            # Remove default from others
            PaymentAmount.query.filter_by(is_default=True).update({'is_default': False})
            payment_amount.is_default = True
        elif 'is_default' in data and not data['is_default']:
            payment_amount.is_default = False
        
        db.session.commit()
        
        return jsonify({
            'message': 'Payment amount updated successfully',
            'payment_amount': {
                'id': payment_amount.amount_id,
                'amount': payment_amount.amount,
                'description': payment_amount.description,
                'is_default': payment_amount.is_default,
                'created_date': payment_amount.created_date.isoformat() if payment_amount.created_date else None
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/payment-amounts/<int:amount_id>', methods=['DELETE'])
@jwt_required()
def delete_payment_amount(amount_id):
    """Delete a payment amount (soft delete by setting is_active to False)"""
    payment_amount = PaymentAmount.query.get_or_404(amount_id)
    
    try:
        payment_amount.is_active = False
        db.session.commit()
        return jsonify({'message': 'Payment amount deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500

@contributions_bp.route('/payment-amounts/default', methods=['GET'])
@jwt_required()
def get_default_payment_amount():
    """Get the default payment amount"""
    default_amount = PaymentAmount.query.filter_by(is_default=True, is_active=True).first()
    if default_amount:
        return jsonify({
            'id': default_amount.amount_id,
            'amount': default_amount.amount,
            'description': default_amount.description,
            'is_default': default_amount.is_default,
            'created_date': default_amount.created_date.isoformat() if default_amount.created_date else None
        })
    else:
        return jsonify({'message': 'No default payment amount set'}), 404


@contributions_bp.route('/member-report/<int:member_id>', methods=['GET'])
@jwt_required()
def get_member_payment_report(member_id):
    """Get detailed payment report for a specific member"""
    try:
        member = Member.query.get_or_404(member_id)
        
        # Get the year parameter, default to current year
        year_param = request.args.get('year')
        target_year = int(year_param) if year_param and year_param.isdigit() else datetime.now().year
        
        # Get all contributions for this member
        contributions = Contribution.query.filter_by(member_id=member_id).order_by(Contribution.payment_date.desc()).all()
        
        # Format contributions data
        contributions_data = []
        paid_months = set()  # Track which months have been paid
        
        for contribution in contributions:
            # Format contribution data
            contribution_data = {
                'id': contribution.contribution_id,
                'amount': float(contribution.amount),
                'payment_date': contribution.payment_date.isoformat() if contribution.payment_date else None,
                'payment_status': contribution.payment_status,
                'payment_method': contribution.payment_method,
                'notes': contribution.notes,
                'coverage_months': contribution.coverage_months,
                'coverage_start_date': contribution.coverage_start_date.isoformat() if contribution.coverage_start_date else None,
                'coverage_end_date': contribution.coverage_end_date.isoformat() if contribution.coverage_end_date else None
            }
            
            # Check if this contribution should be included in the target year
            # Include it if:
            # 1. It has coverage dates that overlap with the target year, OR
            # 2. It was paid in the target year (for payments without coverage dates)
            include_contribution = False
            
            if contribution.coverage_start_date and contribution.coverage_end_date:
                # Check if coverage dates overlap with target year
                start_date = contribution.coverage_start_date
                end_date = contribution.coverage_end_date
                
                # Include if coverage period overlaps with target year
                if start_date.year <= target_year and end_date.year >= target_year:
                    include_contribution = True
            elif contribution.payment_date:
                # For payments without coverage dates, check payment date
                payment_date = contribution.payment_date.date()
                if payment_date.year == target_year:
                    include_contribution = True
            
            # Skip contributions that don't overlap with target year
            if not include_contribution:
                continue
            
            # Track paid months based on coverage dates - only for target year
            if contribution.coverage_start_date and contribution.coverage_end_date:
                # Add all months in the coverage period to paid_months for target year only
                start_date = contribution.coverage_start_date
                end_date = contribution.coverage_end_date
                
                # Only consider payments that overlap with the target year
                if start_date.year <= target_year and end_date.year >= target_year:
                    # Adjust start and end dates to be within target year
                    adjusted_start = start_date
                    adjusted_end = end_date
                    
                    # If start date is before target year, adjust to start of target year
                    if start_date.year < target_year:
                        adjusted_start = start_date.replace(year=target_year, month=1, day=1)
                    # If start date is after target year, skip this contribution
                    elif start_date.year > target_year:
                        continue
                        
                    # If end date is after target year, adjust to end of target year
                    if end_date.year > target_year:
                        adjusted_end = end_date.replace(year=target_year, month=12, day=31)
                    # If end date is before target year, skip this contribution
                    elif end_date.year < target_year:
                        continue
                    
                    # Iterate through each month in the coverage period for target year
                    current = adjusted_start
                    while current <= adjusted_end:
                        paid_months.add(current.month)
                        # Move to next month
                        if current.month == 12:
                            current = current.replace(year=current.year + 1, month=1, day=1)
                        else:
                            current = current.replace(month=current.month + 1)
                            
            elif contribution.coverage_months and contribution.coverage_months > 0:
                # If we only have coverage months, use payment date as start
                if contribution.payment_date:
                    payment_date = contribution.payment_date.date()
                    
                    # Only consider payments from the target year
                    if payment_date.year == target_year:
                        # Calculate the actual coverage period based on coverage_months
                        # Start from the payment date
                        current = payment_date
                        
                        # Add coverage_months number of months
                        months_added = 0
                        temp_date = current
                        while months_added < contribution.coverage_months:
                            # Only add months from the target year
                            if temp_date.year == target_year:
                                paid_months.add(temp_date.month)
                                months_added += 1
                            else:
                                # If we've moved to the next year, stop adding months
                                break
                                
                            # Move to next month
                            if temp_date.month == 12:
                                # Move to next year
                                temp_date = temp_date.replace(year=temp_date.year + 1, month=1, day=1)
                            else:
                                if temp_date.day > 28:  # Handle month-end edge cases
                                    temp_date = temp_date.replace(day=28)
                                temp_date = temp_date.replace(month=temp_date.month + 1)
            
            contributions_data.append(contribution_data)
        
        # Calculate all months in a year (1-12)
        all_months = set(range(1, 13))
        remaining_months = sorted(list(all_months - paid_months))
        paid_months_list = sorted(list(paid_months))
        
        # Convert month numbers to month names
        month_names = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ]
        
        paid_month_names = [month_names[m-1] for m in paid_months_list]
        remaining_month_names = [month_names[m-1] for m in remaining_months]
        
        # Calculate payment statistics for the target year only
        total_paid = sum(c['amount'] for c in contributions_data)
        total_payments = len(contributions_data)
        
        # Get the member's preferred payment amount
        preferred_amount = member.preferred_payment_amount or 0
        
        # Calculate expected annual amount (preferred amount * 12 months)
        expected_annual_amount = preferred_amount * 12
        
        # Calculate remaining amount for the year
        remaining_amount = expected_annual_amount - total_paid
        
        # Ensure remaining amount is not negative
        if remaining_amount < 0:
            remaining_amount = 0
        
        return jsonify({
            'member': {
                'id': member.member_id,
                'full_name': member.full_name,
                'age': member.age,
                'email': member.email,
                'phone_number': member.phone_number,
                'address': member.address,
                'join_date': member.join_date.isoformat() if member.join_date else None,
                'country': member.country,
                'education_status': member.education_status,
                'relationship_status': member.relationship_status,
                'occupation_type': member.occupation_type,
                'gender': member.gender,
                'preferred_payment_amount': member.preferred_payment_amount
            },
            'contributions': contributions_data,
            'paid_months': paid_month_names,
            'remaining_months': remaining_month_names,
            'target_year': target_year,
            'financial_summary': {
                'expected_annual_amount': float(expected_annual_amount),
                'total_paid': float(total_paid),
                'remaining_amount': float(remaining_amount)
            },
            'statistics': {
                'total_paid': float(total_paid),
                'total_payments': total_payments,
                'average_payment': float(total_paid / total_payments) if total_payments > 0 else 0
            }
        })
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@contributions_bp.route('/search-members', methods=['GET'])
@jwt_required()
def search_members():
    """Search members by full name"""
    try:
        query = request.args.get('query', '').strip()
        
        if not query:
            return jsonify([])
        
        # Search members by full name
        members = Member.query.filter(Member.full_name.ilike(f'%{query}%')).all()
        
        members_data = []
        for member in members:
            # Get payment summary for each member
            payment_count = Contribution.query.filter_by(member_id=member.member_id).count()
            total_paid = db.session.query(func.sum(Contribution.amount)).filter_by(member_id=member.member_id).scalar() or 0
            
            members_data.append({
                'id': member.member_id,
                'full_name': member.full_name,
                'age': member.age,
                'email': member.email,
                'phone_number': member.phone_number,
                'address': member.address,
                'payment_count': payment_count,
                'total_paid': float(total_paid)
            })
        
        return jsonify(members_data)
    except Exception as e:
        return jsonify({'message': str(e)}), 500