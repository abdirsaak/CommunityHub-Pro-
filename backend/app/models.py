from app.config import db, bcrypt
from datetime import date, datetime

class Admin(db.Model):
    __tablename__ = 'admins'
    
    admin_id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    permissions = db.Column(db.String(255), default='dashboard:read,members:read,properties:read')
    is_main_admin = db.Column(db.Boolean, default=False)
    
    contributions = db.relationship('Contribution', backref='admin', lazy=True)
    
    def has_permission(self, page, level='read'):
        """Check if admin has specific permission level for a page"""
        if self.is_main_admin:
            return True
            
        permissions = self.permissions.split(',')
        for perm in permissions:
            if ':' in perm:
                p_page, p_level = perm.split(':')
                if p_page == page:
                    # Check permission level hierarchy
                    if p_level == 'full_access':
                        return True
                    if p_level == 'write' and level != 'full_access':
                        return True
                    if p_level == 'read' and level == 'read':
                        return True
        return False

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)

class Member(db.Model):
    __tablename__ = 'members'
    
    member_id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    email = db.Column(db.String(100), unique=True)
    phone_number = db.Column(db.String(20))
    address = db.Column(db.String(255))
    join_date = db.Column(db.Date, default=date.today)
    has_paid = db.Column(db.Boolean, default=False)
    occupation_type = db.Column(db.String(50))
    relationship_status = db.Column(db.String(20))
    education_status = db.Column(db.String(20))
    member_image_url = db.Column(db.String(255))
    country = db.Column(db.String(50), default='Somali')  # New country field with default value
    gender = db.Column(db.String(10))  # New gender field
    preferred_payment_amount = db.Column(db.Float)  # Member's preferred payment amount
    
    properties = db.relationship('Property', backref='member', lazy=True, cascade='all, delete-orphan')
    contributions = db.relationship('Contribution', backref='member', lazy=True, cascade='all, delete-orphan')

class Property(db.Model):
    __tablename__ = 'properties'
    
    property_id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('members.member_id'), nullable=False)
    property_type = db.Column(db.String(50), nullable=False)
    location = db.Column(db.String(255))
    width = db.Column(db.Float)
    length = db.Column(db.Float)
    acre = db.Column(db.Float)
    description = db.Column(db.Text)

class Contribution(db.Model):
    __tablename__ = 'contributions'
    
    contribution_id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('members.member_id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_date = db.Column(db.DateTime, default=datetime.utcnow)
    payment_status = db.Column(db.String(50), default='Paid')
    payment_method = db.Column(db.String(50), default='Cash')
    notes = db.Column(db.Text, nullable=True)
    admin_id = db.Column(db.Integer, db.ForeignKey('admins.admin_id'), nullable=False)
    coverage_months = db.Column(db.Integer, default=1)  # Number of months this payment covers
    coverage_start_date = db.Column(db.Date)  # Start date of coverage period
    coverage_end_date = db.Column(db.Date)    # End date of coverage period

class PaymentConfig(db.Model):
    __tablename__ = 'payment_config'
    
    config_id = db.Column(db.Integer, primary_key=True)
    cycle_days = db.Column(db.Integer, default=30, nullable=False)
    cycle_unit = db.Column(db.String(10), default='days', nullable=False)  # 'minutes', 'hours', 'days'
    last_reset_date = db.Column(db.DateTime, nullable=True)

class PaymentAmount(db.Model):
    __tablename__ = 'payment_amounts'
    
    amount_id = db.Column(db.Integer, primary_key=True)
    amount = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(100), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    is_default = db.Column(db.Boolean, default=False, nullable=False)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)