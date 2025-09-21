#!/usr/bin/env python3

import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.config import create_app, db
from app.models import Admin

def add_is_main_admin_column():
    app = create_app()
    
    with app.app_context():
        try:
            # Add the is_main_admin column to the admins table
            with db.engine.connect() as conn:
                conn.execute(db.text('ALTER TABLE admins ADD COLUMN is_main_admin BOOLEAN DEFAULT FALSE'))
                conn.commit()
            print("Successfully added is_main_admin column to admins table")
            
            # Update the first admin to be the main admin
            main_admin = Admin.query.first()
            if main_admin:
                main_admin.permissions = 'dashboard,members,properties,contributions,communication,admin'
                main_admin.is_main_admin = True
                db.session.commit()
                print(f"Successfully updated main admin: {main_admin.username}")
                print(f"Permissions: {main_admin.permissions}")
                print(f"Is main admin: {main_admin.is_main_admin}")
            else:
                print("No admin found in database.")
                
        except Exception as e:
            print(f"Error: {e}")
            db.session.rollback()

if __name__ == '__main__':
    add_is_main_admin_column()