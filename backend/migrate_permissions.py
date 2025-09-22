from app import create_app
from app.models import db, Admin

app = create_app()

def migrate_permissions():
    with app.app_context():
        # Update all admins
        admins = Admin.query.all()
        for admin in admins:
            if admin.is_main_admin:
                # Main admin gets full access
                admin.permissions = 'full_access'
            else:
                # Regular admins get read and write by default
                admin.permissions = 'read,write'
        
        db.session.commit()
        print("Admin permissions migrated successfully to new system")

if __name__ == '__main__':
    migrate_permissions()