#!/usr/bin/env python3
"""
Script to remove specific payment record
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models import Contribution, Member
from datetime import datetime

def remove_payment():
    app = create_app()
    
    with app.app_context():
        try:
            # Find the specific payment record
            # Looking for ABDIRISAK NUR, $5, Mobile Money payment
            member = db.session.query(Member).filter(Member.full_name == 'ABDIRISAK NUR').first()
            
            if not member:
                print("❌ Member 'ABDIRISAK NUR' not found")
                return False
            
            # Find the $5 Mobile Money payment
            payment = db.session.query(Contribution).filter(
                Contribution.member_id == member.member_id,
                Contribution.amount == 5.0,
                Contribution.payment_method == 'Mobile Money',
                Contribution.payment_status == 'Paid'
            ).first()
            
            if payment:
                print(f"Found payment: ID {payment.contribution_id}, Amount: ${payment.amount}, Method: {payment.payment_method}, Date: {payment.payment_date}")
                
                # Delete the payment
                db.session.delete(payment)
                db.session.commit()
                
                print("✅ Payment record deleted successfully!")
                
                # Show remaining payments for verification
                remaining_payments = db.session.query(Contribution).filter(
                    Contribution.member_id == member.member_id
                ).order_by(Contribution.payment_date.desc()).all()
                
                print(f"\n📋 Remaining payments for {member.full_name}:")
                for p in remaining_payments:
                    print(f"  ${p.amount} - {p.payment_method} - {p.payment_date} - {p.payment_status}")
                    
            else:
                print("❌ Specific payment not found")
                
                # Show all payments for this member
                all_payments = db.session.query(Contribution).filter(
                    Contribution.member_id == member.member_id
                ).all()
                
                print(f"\n📋 All payments for {member.full_name}:")
                for p in all_payments:
                    print(f"  ID: {p.contribution_id}, ${p.amount} - {p.payment_method} - {p.payment_date} - {p.payment_status}")
                
        except Exception as e:
            db.session.rollback()
            print(f"❌ Error removing payment: {e}")
            return False
    
    return True

if __name__ == "__main__":
    print("🗑️ Removing specific payment record...")
    remove_payment()