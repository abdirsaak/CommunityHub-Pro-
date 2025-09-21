#!/usr/bin/env python3
"""
Database initialization script for the Tribal Management System.
This script creates all necessary database tables and initializes the admin user.
"""

from app.config import create_app
from app.models import db, Admin, Member, Property, Contribution
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def init_database():
    """Initialize the database with all tables and default admin user."""
    app = create_app()
    
    with app.app_context():
        try:
            # Create all database tables
            logger.info("Creating database tables...")
            db.create_all()
            logger.info("Database tables created successfully!")
            
            # Check if admin exists, if not create default admin
            admin = Admin.query.first()
            if not admin:
                admin = Admin(
                    username='admin',
                    full_name='Administrator',
                    email='admin@tribal.com',
                    permissions='read,write,delete'
                )
                admin.set_password('admin123')  # Change this password in production
                db.session.add(admin)
                db.session.commit()
                logger.info("Default admin created: username 'admin', password 'admin123'")
            else:
                logger.info("Admin user already exists")
                
            # Verify tables exist
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            expected_tables = ['admins', 'members', 'properties', 'contributions']
            
            for table in expected_tables:
                if table in tables:
                    logger.info(f"✓ Table '{table}' exists")
                else:
                    logger.error(f"✗ Table '{table}' missing!")
                    
            logger.info("Database initialization completed successfully!")
            
        except Exception as e:
            logger.error(f"Error during database initialization: {str(e)}")
            raise

if __name__ == '__main__':
    init_database()