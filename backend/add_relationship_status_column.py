import sys
from app.config import create_app
from app.models import db
from sqlalchemy import text

def add_relationship_status_column():
    app = create_app()
    
    with app.app_context():
        try:
            # Add the relationship_status column to the members table
            db.session.execute(text('''
                ALTER TABLE members 
                ADD COLUMN relationship_status VARCHAR(20) DEFAULT NULL
            '''))
            db.session.commit()
            print("Successfully added relationship_status column to members table")
        except Exception as e:
            if "Duplicate column name" in str(e):
                print("Column relationship_status already exists")
            else:
                print(f"Error adding column: {e}")
                sys.exit(1)

if __name__ == "__main__":
    add_relationship_status_column()