#!/usr/bin/env python3
"""
Migration script to add cycle_unit column to payment_config table
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from sqlalchemy import text

def update_payment_config_table():
    app = create_app()
    
    with app.app_context():
        try:
            # Check if cycle_unit column exists (MySQL syntax)
            result = db.session.execute(text("SHOW COLUMNS FROM payment_config LIKE 'cycle_unit'")).fetchall()
            
            if not result:
                print("Adding cycle_unit column to payment_config table...")
                db.session.execute(text("ALTER TABLE payment_config ADD COLUMN cycle_unit VARCHAR(10) DEFAULT 'days'"))
                db.session.commit()
                print("✅ cycle_unit column added successfully!")
            else:
                print("✅ cycle_unit column already exists!")
            
            # Update existing records to have default cycle_unit if NULL
            db.session.execute(text("UPDATE payment_config SET cycle_unit = 'days' WHERE cycle_unit IS NULL"))
            db.session.commit()
            print("✅ Updated existing records with default cycle_unit")
            
        except Exception as e:
            print(f"❌ Error updating payment_config table: {e}")
            db.session.rollback()
            return False
    
    return True

if __name__ == "__main__":
    print("🔧 Updating payment_config table...")
    success = update_payment_config_table()
    if success:
        print("✅ Database update completed successfully!")
    else:
        print("❌ Database update failed!")
        sys.exit(1)