import mysql.connector
import os

try:
    # Connect to the MySQL database
    conn = mysql.connector.connect(
        host='localhost',
        user='root',
        password='abdicanab25',
        database='trible'
    )
    cursor = conn.cursor()
    
    # Add gender column to members table
    cursor.execute("ALTER TABLE members ADD COLUMN gender VARCHAR(10)")
    print("Successfully added gender column to members table")
    
    # Commit changes
    conn.commit()
    
except mysql.connector.Error as e:
    if "duplicate column name" in str(e).lower():
        print("Gender column already exists")
    else:
        print(f"Error adding gender column: {e}")
        
except Exception as e:
    print(f"Unexpected error: {e}")

finally:
    # Close connection
    if 'conn' in locals() and conn.is_connected():
        cursor.close()
        conn.close()