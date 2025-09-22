from app import create_app
from app.models import db, Admin

app = create_app()

def update_admin_permissions():
    with app.app_context():
        # Update all admins
        admins = Admin.query.all()
        for admin in admins:
            if admin.is_main_admin:
                # Main admin gets all permissions
                admin.permissions = 'admin,dashboard,members,properties,contributions,communication'
            else:
                # Regular admins get basic permissions
                admin.permissions = 'dashboard,members,properties'
        
        db.session.commit()
        print("Admin permissions updated successfully")

if __name__ == '__main__':
    update_admin_permissions()