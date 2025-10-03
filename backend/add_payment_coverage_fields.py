#!/usr/bin/env python3
"""
Migration script to add payment coverage fields to contributions table
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from sqlalchemy import text

def add_payment_coverage_fields():
    app = create_app()
    
    with app.app_context():
        try:
            # Check if coverage_months column exists
            result = db.session.execute(text("SHOW COLUMNS FROM contributions LIKE 'coverage_months'")).fetchall()
            
            if not result:
                print("Adding coverage_months column to contributions table...")
                db.session.execute(text("ALTER TABLE contributions ADD COLUMN coverage_months INT DEFAULT 1"))
                db.session.commit()
                print("✅ coverage_months column added successfully!")
            else:
                print("✅ coverage_months column already exists!")
            
            # Check if coverage_start_date column exists
            result = db.session.execute(text("SHOW COLUMNS FROM contributions LIKE 'coverage_start_date'")).fetchall()
            
            if not result:
                print("Adding coverage_start_date column to contributions table...")
                db.session.execute(text("ALTER TABLE contributions ADD COLUMN coverage_start_date DATE"))
                db.session.commit()
                print("✅ coverage_start_date column added successfully!")
            else:
                print("✅ coverage_start_date column already exists!")
            
            # Check if coverage_end_date column exists
            result = db.session.execute(text("SHOW COLUMNS FROM contributions LIKE 'coverage_end_date'")).fetchall()
            
            if not result:
                print("Adding coverage_end_date column to contributions table...")
                db.session.execute(text("ALTER TABLE contributions ADD COLUMN coverage_end_date DATE"))
                db.session.commit()
                print("✅ coverage_end_date column added successfully!")
            else:
                print("✅ coverage_end_date column already exists!")
            
        except Exception as e:
            print(f"❌ Error updating contributions table: {e}")
            db.session.rollback()
            return False
    
    return True

if __name__ == "__main__":
    print("🔧 Adding payment coverage fields to contributions table...")
    success = add_payment_coverage_fields()
    if success:
        print("✅ Database update completed successfully!")
    else:
        print("❌ Database update failed!")
        sys.exit(1)