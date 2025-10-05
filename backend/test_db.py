import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from app.config import create_app, db
from app.models import Member

app = create_app()

with app.app_context():
    try:
        print("Total members:", Member.query.count())
        first_member = Member.query.first()
        if first_member:
            print("First member:", first_member.full_name)
            print("First member country:", getattr(first_member, 'country', 'Not found'))
        else:
            print("No members found")
    except Exception as e:
        print("Error querying members:", str(e))
        import traceback
        traceback.print_exc()