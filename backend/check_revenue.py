from datetime import datetime, timedelta
from app import create_app
from app.models import db, Contribution

app = create_app()

def check_revenue():
    with app.app_context():
        # Get current date
        end_date = datetime.utcnow().date()
        
        # Calculate last month's range
        if end_date.month == 1:
            start_date = end_date.replace(year=end_date.year-1, month=12, day=1)
            end_date_last_month = end_date.replace(year=end_date.year-1, month=12, day=31)
        else:
            start_date = end_date.replace(month=end_date.month-1, day=1)
            # Get last day of previous month
            import calendar
            last_day = calendar.monthrange(end_date.year, end_date.month-1)[1]
            end_date_last_month = end_date.replace(month=end_date.month-1, day=last_day)

        # Check last month's revenue
        last_month_revenue = db.session.query(db.func.sum(Contribution.amount)).filter(
            Contribution.payment_date >= start_date,
            Contribution.payment_date <= end_date_last_month,
            Contribution.payment_status == 'Paid'
        ).scalar() or 0

        print(f"\nLast Month Revenue (from {start_date} to {end_date_last_month}): ${last_month_revenue}")

        # Check contributions in last month
        contributions = db.session.query(
            Contribution.payment_date,
            Contribution.amount,
            Contribution.payment_status
        ).filter(
            Contribution.payment_date >= start_date,
            Contribution.payment_date <= end_date_last_month,
            Contribution.payment_status == 'Paid'
        ).all()

        print("\nDetailed Last Month Contributions:")
        for payment_date, amount, status in contributions:
            print(f"Date: {payment_date}, Amount: ${amount}, Status: {status}")

        # Check last 3 months revenue for comparison
        three_months_start = end_date.replace(day=1) - timedelta(days=90)
        three_months_revenue = db.session.query(db.func.sum(Contribution.amount)).filter(
            Contribution.payment_date >= three_months_start,
            Contribution.payment_date <= end_date,
            Contribution.payment_status == 'Paid'
        ).scalar() or 0

        print(f"\nLast 3 Months Revenue (from {three_months_start} to {end_date}): ${three_months_revenue}")

        # Show recent contributions for last 3 months
        recent_contributions = db.session.query(
            Contribution.payment_date,
            Contribution.amount,
            Contribution.payment_status
        ).filter(
            Contribution.payment_date >= three_months_start,
            Contribution.payment_date <= end_date,
            Contribution.payment_status == 'Paid'
        ).order_by(Contribution.payment_date.desc()).all()

        print("\nDetailed Last 3 Months Contributions:")
        for payment_date, amount, status in recent_contributions:
            print(f"Date: {payment_date}, Amount: ${amount}, Status: {status}")

if __name__ == '__main__':
    check_revenue()