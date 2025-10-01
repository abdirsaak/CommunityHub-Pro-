import sys
from app.config import create_app
from app.models import db
from sqlalchemy import text

def add_education_status_column():
    app = create_app()
    
    with app.app_context():
        try:
            # Add the education_status column to the members table
            db.session.execute(text('''
                ALTER TABLE members 
                ADD COLUMN education_status VARCHAR(20) DEFAULT NULL
            '''))
            db.session.commit()
            print("Successfully added education_status column to members table")
        except Exception as e:
            if "Duplicate column name" in str(e):
                print("Column education_status already exists")
            else:
                print(f"Error adding column: {e}")
                sys.exit(1)

if __name__ == "__main__":
    add_education_status_column()