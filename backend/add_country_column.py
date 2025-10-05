"""
Migration script to add country column to members table
"""
from app.config import db
from app.models import Member

def add_country_column():
    # This script is for documentation purposes only
    # The actual migration should be done using Flask-Migrate or similar tools
    # For now, we'll just print the SQL that would be needed
    
    print("ALTER TABLE members ADD COLUMN country VARCHAR(50) DEFAULT 'Somali';")
    
    # In a real migration, you would use:
    # with db.engine.connect() as conn:
    #     conn.execute("ALTER TABLE members ADD COLUMN country VARCHAR(50) DEFAULT 'Somali';")
    #     conn.commit()

if __name__ == "__main__":
    add_country_column()