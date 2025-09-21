#!/usr/bin/env python3
"""
Migration script to update payment_date from Date to DateTime
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models import Contribution
from datetime import datetime
import random

def migrate_payment_dates():
    app = create_app()
    
    with app.app_context():
        try:
            contributions = db.session.query(Contribution).all()
            print(f"Found {len(contributions)} contributions to migrate")
            
            for contrib in contributions:
                # If payment_date is already a datetime, skip
                if hasattr(contrib.payment_date, 'hour'):
                    print(f"Contribution {contrib.contribution_id} already has datetime")
                    continue
                
                # Convert date to datetime with random time during the day
                if contrib.payment_date:
                    # Add random time during business hours (9 AM to 5 PM)
                    random_hour = random.randint(9, 17)
                    random_minute = random.randint(0, 59)
                    random_second = random.randint(0, 59)
                    
                    # Create datetime with the original date and random time
                    new_datetime = datetime.combine(
                        contrib.payment_date, 
                        datetime.min.time().replace(
                            hour=random_hour, 
                            minute=random_minute, 
                            second=random_second
                        )
                    )
                    
                    print(f"Updating contribution {contrib.contribution_id}: {contrib.payment_date} -> {new_datetime}")
                    contrib.payment_date = new_datetime
            
            db.session.commit()
            print("✅ Migration completed successfully!")
            
            # Verify the migration
            print("\n📊 Verification:")
            for contrib in db.session.query(Contribution).all():
                print(f"  Contribution {contrib.contribution_id}: {contrib.payment_date} (type: {type(contrib.payment_date)})")
                
        except Exception as e:
            db.session.rollback()
            print(f"❌ Migration failed: {e}")
            return False
    
    return True

if __name__ == "__main__":
    print("🔄 Starting payment_date migration...")
    migrate_payment_dates()