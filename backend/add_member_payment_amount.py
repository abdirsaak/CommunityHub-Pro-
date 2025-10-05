#!/usr/bin/env python3
"""
Migration script to add preferred_payment_amount column to members table
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from sqlalchemy import text

def add_member_payment_amount():
    app = create_app()
    
    with app.app_context():
        try:
            # Check if preferred_payment_amount column exists
            result = db.session.execute(text("SHOW COLUMNS FROM members LIKE 'preferred_payment_amount'")).fetchall()
            
            if not result:
                print("Adding preferred_payment_amount column to members table...")
                db.session.execute(text("ALTER TABLE members ADD COLUMN preferred_payment_amount FLOAT"))
                db.session.commit()
                print("✅ preferred_payment_amount column added successfully!")
            else:
                print("✅ preferred_payment_amount column already exists!")
            
        except Exception as e:
            print(f"❌ Error updating members table: {e}")
            db.session.rollback()
            return False
    
    return True

if __name__ == "__main__":
    print("🔧 Adding preferred_payment_amount field to members table...")
    success = add_member_payment_amount()
    if success:
        print("✅ Database update completed successfully!")
    else:
        print("❌ Database update failed!")
        sys.exit(1)