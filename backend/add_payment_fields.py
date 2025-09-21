#!/usr/bin/env python3
"""
Migration script to add payment_method and notes columns to contributions table
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from sqlalchemy import text

def add_payment_fields():
    app = create_app()
    
    with app.app_context():
        try:
            # Check if payment_method column exists
            result = db.session.execute(text("SHOW COLUMNS FROM contributions LIKE 'payment_method'")).fetchall()
            
            if not result:
                print("Adding payment_method column to contributions table...")
                db.session.execute(text("ALTER TABLE contributions ADD COLUMN payment_method VARCHAR(50) DEFAULT 'Cash'"))
                db.session.commit()
                print("✅ payment_method column added successfully!")
            else:
                print("✅ payment_method column already exists!")
            
            # Check if notes column exists
            result = db.session.execute(text("SHOW COLUMNS FROM contributions LIKE 'notes'")).fetchall()
            
            if not result:
                print("Adding notes column to contributions table...")
                db.session.execute(text("ALTER TABLE contributions ADD COLUMN notes TEXT"))
                db.session.commit()
                print("✅ notes column added successfully!")
            else:
                print("✅ notes column already exists!")
            
            # Update existing records to have default payment_method if NULL
            db.session.execute(text("UPDATE contributions SET payment_method = 'Cash' WHERE payment_method IS NULL"))
            db.session.commit()
            print("✅ Updated existing records with default payment_method")
            
        except Exception as e:
            print(f"❌ Error updating contributions table: {e}")
            db.session.rollback()
            return False
    
    return True

if __name__ == "__main__":
    print("🔧 Adding payment fields to contributions table...")
    success = add_payment_fields()
    if success:
        print("✅ Database update completed successfully!")
    else:
        print("❌ Database update failed!")
        sys.exit(1)