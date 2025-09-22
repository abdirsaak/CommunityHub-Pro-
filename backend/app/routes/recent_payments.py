def get_recent_payments(period, start_date=None, end_date=None):
    """Get recent payments based on period filter"""
    recent_payments_query = db.session.query(
        Contribution, Member.full_name
    ).join(Member, Contribution.member_id == Member.member_id).filter(
        Contribution.payment_status == 'Paid'
    ).order_by(Contribution.payment_date.desc())
    
    # Only apply date filtering for specific periods
    if period != 'all' and start_date and end_date:
        recent_payments_query = recent_payments_query.filter(
            Contribution.payment_date >= start_date,
            Contribution.payment_date <= end_date
        )
    
    # Always limit to 10 most recent payments
    recent_payments_query = recent_payments_query.limit(10)
    
    try:
        recent_payments = []
        for contribution, member_name in recent_payments_query.all():
            recent_payments.append({
                'member_name': member_name,
                'amount': float(contribution.amount),
                'payment_date': contribution.payment_date.isoformat() if contribution.payment_date else None,
                'payment_method': getattr(contribution, 'payment_method', 'Cash'),
                'payment_status': contribution.payment_status
            })
        return recent_payments
    except Exception as e:
        print(f"Error processing recent payments: {e}")
        return []