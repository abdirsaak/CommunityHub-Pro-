from app.config import create_app
from app.models import Admin, db

app = create_app()

with app.app_context():
    # Check if admin exists
    if not Admin.query.first():
        admin = Admin(
            username='admin',
            full_name='Administrator',
            email='admin@tribal.com',
            permissions='read,write,delete'
        )
        admin.set_password('admin123')  # Change this password
        db.session.add(admin)
        db.session.commit()
        print("Default admin created: username 'admin', password 'admin123'")
    else:
        print("Admin already exists")