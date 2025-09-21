#!/usr/bin/env python3

import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.config import create_app, db
from app.models import Admin

def setup_main_admin():
    app = create_app()
    
    with app.app_context():
        try:
            # Find the first admin (assume it's the main admin)
            main_admin = Admin.query.first()
            
            if main_admin:
                # Update the main admin with all permissions
                main_admin.permissions = 'dashboard,members,properties,contributions,communication,admin'
                main_admin.is_main_admin = True
                
                db.session.commit()
                print(f"Successfully updated main admin: {main_admin.username}")
                print(f"Permissions: {main_admin.permissions}")
                print(f"Is main admin: {main_admin.is_main_admin}")
            else:
                print("No admin found in database. Please create an admin first.")
                
        except Exception as e:
            print(f"Error updating main admin: {e}")
            db.session.rollback()

if __name__ == '__main__':
    setup_main_admin()