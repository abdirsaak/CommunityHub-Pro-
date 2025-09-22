from app import create_app
from app.models import db, Admin

app = create_app()

def migrate_permissions():
    with app.app_context():
        # Update all admins
        admins = Admin.query.all()
        for admin in admins:
            if admin.is_main_admin:
                # Main admin gets full access to everything
                admin.permissions = 'dashboard:full_access,members:full_access,properties:full_access,contributions:full_access,communication:full_access,admin:full_access'
            else:
                # Convert existing permissions to new format
                old_permissions = admin.permissions.split(',')
                new_permissions = []
                
                for perm in old_permissions:
                    perm = perm.strip()
                    if perm and ':' not in perm:  # Only convert if not already in new format
                        new_permissions.append(f'{perm}:read')
                
                if new_permissions:
                    admin.permissions = ','.join(new_permissions)
                else:
                    # Default permissions if none exist
                    admin.permissions = 'dashboard:read,members:read,properties:read'
        
        db.session.commit()
        print("Admin permissions migrated to new format successfully")

if __name__ == '__main__':
    migrate_permissions()