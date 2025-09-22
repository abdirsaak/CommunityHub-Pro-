from datetime import datetime, time, timedelta
from app import create_app
from app.models import db, Contribution, Member

app = create_app()

def check_contributions():
    with app.app_context():
        # Test single day (22/09/2025)
        start_date = datetime(2025, 9, 22).date()
        end_date = start_date
        
        print(f"\nChecking contributions for single day {start_date}:")
        contributions = db.session.query(
            Member.full_name,
            Contribution.payment_date,
            Contribution.amount,
            Contribution.payment_status
        ).join(Contribution).filter(
            Contribution.payment_date >= start_date,
            Contribution.payment_date <= end_date,
            Contribution.payment_status == 'Paid'
        ).all()

        for name, date, amount, status in contributions:
            print(f"Name: {name}, Date: {date}, Amount: ${amount}, Status: {status}")

        # Test two days (21/09/2025 - 22/09/2025)
        start_date = datetime(2025, 9, 21).date()
        end_date = datetime(2025, 9, 22).date()
        
        print(f"\nChecking contributions for date range {start_date} to {end_date}:")
        contributions = db.session.query(
            Member.full_name,
            Contribution.payment_date,
            Contribution.amount,
            Contribution.payment_status
        ).join(Contribution).filter(
            Contribution.payment_date >= start_date,
            Contribution.payment_date <= end_date + timedelta(days=1),
            Contribution.payment_status == 'Paid'
        ).all()

        for name, date, amount, status in contributions:
            print(f"Name: {name}, Date: {date}, Amount: ${amount}, Status: {status}")

if __name__ == '__main__':
    check_contributions()