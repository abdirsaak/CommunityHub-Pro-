import pymysql
import sys
import os

# Database connection parameters
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'abdicanab25',
    'database': 'trible',
    'charset': 'utf8mb4'
}

def run_migration():
    try:
        # Connect to database
        connection = pymysql.connect(**DB_CONFIG)
        cursor = connection.cursor()
        
        print("Connected to database successfully")
        
        # Add country column
        print("Adding country column to members table...")
        cursor.execute("ALTER TABLE members ADD COLUMN country VARCHAR(50) DEFAULT 'Somali'")
        print("✓ Country column added successfully")
        
        # Update existing records
        print("Updating existing records...")
        cursor.execute("UPDATE members SET country = 'Somali' WHERE country IS NULL")
        print("✓ Existing records updated")
        
        # Verify the column was added
        print("Verifying column structure...")
        cursor.execute("DESCRIBE members")
        columns = cursor.fetchall()
        print("Current table structure:")
        for column in columns:
            print(f"  {column[0]}: {column[1]} {column[2]} {column[3]} {column[4]} {column[5]}")
        
        # Commit changes
        connection.commit()
        print("✓ Migration completed successfully")
        
    except Exception as e:
        print(f"Error during migration: {e}")
        if connection:
            connection.rollback()
    finally:
        if connection:
            cursor.close()
            connection.close()

if __name__ == "__main__":
    run_migration()