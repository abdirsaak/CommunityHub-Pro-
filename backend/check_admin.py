#!/usr/bin/env python3
"""
Admin credential checker and reset script
"""

from app.config import create_app
from app.models import db, Admin

def check_and_reset_admin():
    """Check admin credentials and reset if needed"""
    app = create_app()
    
    with app.app_context():
        try:
            # Get all admins
            admins = Admin.query.all()
            print(f"Found {len(admins)} admin(s) in database:")
            
            for admin in admins:
                print(f"- ID: {admin.admin_id}, Username: {admin.username}, Email: {admin.email}")
                
                # Test password
                if admin.check_password('admin123'):
                    print(f"  ✓ Password 'admin123' is correct for {admin.username}")
                else:
                    print(f"  ✗ Password 'admin123' is WRONG for {admin.username}")
                    print(f"  → Resetting password to 'admin123'")
                    admin.set_password('admin123')
                    db.session.commit()
                    print(f"  ✓ Password reset successfully")
            
            # If no admin exists, create one
            if len(admins) == 0:
                print("No admin found. Creating default admin...")
                admin = Admin(
                    username='admin',
                    full_name='Administrator',
                    email='admin@tribal.com',
                    permissions='read,write,delete'
                )
                admin.set_password('admin123')
                db.session.add(admin)
                db.session.commit()
                print("✓ Default admin created successfully")
            
            print("\nTesting login...")
            admin = Admin.query.filter_by(username='admin').first()
            if admin and admin.check_password('admin123'):
                print("✓ Login test successful!")
                print(f"Admin details: {admin.username} / {admin.full_name}")
            else:
                print("✗ Login test failed!")
                
        except Exception as e:
            print(f"Error: {str(e)}")

if __name__ == '__main__':
    check_and_reset_admin()