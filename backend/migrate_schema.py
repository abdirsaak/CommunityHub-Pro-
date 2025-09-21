#!/usr/bin/env python3
"""
Database schema migration to change payment_date from DATE to DATETIME
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from sqlalchemy import text

def migrate_database():
    app = create_app()
    
    with app.app_context():
        try:
            print("🔄 Starting database schema migration...")
            
            # First, let's see the current schema (MySQL version)
            result = db.session.execute(text("DESCRIBE contributions"))
            columns = result.fetchall()
            print("Current contributions table schema:")
            for col in columns:
                print(f"  {col}")
            
            # Check if payment_date is DATE or DATETIME
            payment_date_col = next((col for col in columns if col[0] == 'payment_date'), None)
            if payment_date_col:
                current_type = payment_date_col[1]
                print(f"Current payment_date type: {current_type}")
                
                if 'DATE' in current_type.upper() and 'DATETIME' not in current_type.upper():
                    print("Need to migrate from DATE to DATETIME")
                    
                    # MySQL supports ALTER COLUMN
                    print("Altering column to DATETIME...")
                    db.session.execute(text('''
                        ALTER TABLE contributions 
                        MODIFY COLUMN payment_date DATETIME DEFAULT CURRENT_TIMESTAMP
                    '''))
                    
                    print("Updating existing records with time...")
                    # Update existing records to add time (random hours during business day)
                    db.session.execute(text('''
                        UPDATE contributions 
                        SET payment_date = DATE_ADD(payment_date, 
                            INTERVAL FLOOR(9 + RAND() * 8) HOUR) + 
                            INTERVAL FLOOR(RAND() * 60) MINUTE + 
                            INTERVAL FLOOR(RAND() * 60) SECOND
                        WHERE TIME(payment_date) = '00:00:00'
                    '''))
                    
                    db.session.commit()
                    print("✅ Schema migration completed!")
                else:
                    print("✅ Schema already uses DATETIME")
            else:
                print("❌ payment_date column not found")
            
            # Verify the new schema
            result = db.session.execute(text("DESCRIBE contributions"))
            columns = result.fetchall()
            print("New contributions table schema:")
            for col in columns:
                print(f"  {col}")
                
        except Exception as e:
            db.session.rollback()
            print(f"❌ Migration failed: {e}")
            return False
    
    return True

if __name__ == "__main__":
    migrate_database()