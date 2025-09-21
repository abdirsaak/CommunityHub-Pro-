#!/usr/bin/env python3
"""
Script to add sample data for testing dashboard functionality
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models import Member, Property, Contribution
from datetime import datetime, date

def add_sample_data():
    app = create_app()
    
    with app.app_context():
        try:
            # Check if we already have some data
            member_count = db.session.query(Member).count()
            property_count = db.session.query(Property).count()
            contribution_count = db.session.query(Contribution).count()
            
            print(f"Current data: {member_count} members, {property_count} properties, {contribution_count} contributions")
            
            # Add sample properties if none exist
            if property_count == 0:
                print("Adding sample properties...")
                
                # Add some homes
                homes = [
                    Property(property_type='Home', location='Downtown', area=120.5, value=250000),
                    Property(property_type='Home', location='Suburbia', area=180.0, value=350000),
                    Property(property_type='Home', location='City Center', area=95.0, value=200000),
                ]
                
                # Add some farms
                farms = [
                    Property(property_type='Farm', location='Rural Area A', area=50.0, value=500000),
                    Property(property_type='Farm', location='Rural Area B', area=75.5, value=750000),
                    Property(property_type='Farm', location='Rural Area C', area=100.0, value=1000000),
                ]
                
                for prop in homes + farms:
                    db.session.add(prop)
                
                db.session.commit()
                print(f"✅ Added {len(homes)} homes and {len(farms)} farms")
            
            # Add sample contributions if we have members but no contributions
            if member_count > 0 and contribution_count == 0:
                print("Adding sample contributions...")
                
                # Get some members
                members = db.session.query(Member).filter(Member.age >= 15).limit(5).all()
                
                if members:
                    # Add some sample contributions
                    for i, member in enumerate(members[:3]):  # First 3 members get contributions
                        contribution = Contribution(
                            member_id=member.member_id,
                            amount=100.0 + (i * 25),  # $100, $125, $150
                            payment_date=date.today(),
                            payment_status='Paid',
                            payment_method='Cash',
                            notes=f'Sample payment for {member.full_name}',
                            admin_id=1  # Assuming admin ID 1 exists
                        )
                        db.session.add(contribution)
                        
                        # Mark member as paid
                        member.has_paid = True
                    
                    db.session.commit()
                    print(f"✅ Added {len(members[:3])} sample contributions")
            
            # Final count
            final_property_count = db.session.query(Property).count()
            final_contribution_count = db.session.query(Contribution).count()
            
            print(f"Final data: {final_property_count} properties, {final_contribution_count} contributions")
            
        except Exception as e:
            print(f"❌ Error adding sample data: {e}")
            db.session.rollback()
            return False
    
    return True

if __name__ == "__main__":
    print("🔧 Adding sample data for dashboard testing...")
    success = add_sample_data()
    if success:
        print("✅ Sample data added successfully!")
    else:
        print("❌ Failed to add sample data!")
        sys.exit(1)