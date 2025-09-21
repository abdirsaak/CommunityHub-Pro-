#!/usr/bin/env python3
"""
Script to debug property data in the database
"""
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models import Member, Property, Contribution
from sqlalchemy import func

def debug_data():
    app = create_app()
    
    with app.app_context():
        try:
            print("=== DATABASE DEBUG INFO ===")
            
            # Check properties
            properties = db.session.query(Property).all()
            print(f"\nTotal Properties: {len(properties)}")
            
            for prop in properties:
                print(f"  ID: {prop.property_id}, Type: '{prop.property_type}', Location: {prop.location}, Acre: {prop.acre}, Width: {prop.width}, Length: {prop.length}")
            
            # Check property types specifically
            homes = db.session.query(Property).filter(Property.property_type == 'Home').all()
            farms = db.session.query(Property).filter(Property.property_type == 'Farm').all()
            
            print(f"\nHomes (property_type == 'Home'): {len(homes)}")
            print(f"Farms (property_type == 'Farm'): {len(farms)}")
            
            # Check all unique property types
            unique_types = db.session.query(Property.property_type).distinct().all()
            print(f"\nUnique property types in database: {[t[0] for t in unique_types]}")
            
            # Check contributions
            contributions = db.session.query(Contribution).all()
            print(f"\nTotal Contributions: {len(contributions)}")
            
            for contrib in contributions:
                print(f"  Member ID: {contrib.member_id}, Amount: {contrib.amount}, Date: {contrib.payment_date}, Status: {contrib.payment_status}")
            
            # Check members
            members = db.session.query(Member).all()
            print(f"\nTotal Members: {len(members)}")
            
            for member in members:
                print(f"  ID: {member.member_id}, Name: {member.full_name}, Age: {member.age}, Paid: {member.has_paid}")
            
        except Exception as e:
            print(f"❌ Error debugging data: {e}")
            return False
    
    return True

if __name__ == "__main__":
    print("🔍 Debugging database data...")
    debug_data()