#!/usr/bin/env python3
"""
Migration script to add payment_amounts table
"""

import mysql.connector
from datetime import datetime

def add_payment_amounts_table():
    """Add payment_amounts table and insert default values"""
    try:
        # Connect to database
        connection = mysql.connector.connect(
            host='localhost',
            user='root',
            password='abdicanab25',
            database='trible'
        )
        cursor = connection.cursor()
        
        print("Connected to database successfully!")
        
        # Create payment_amounts table
        create_table_query = """
        CREATE TABLE IF NOT EXISTS payment_amounts (
            amount_id INT AUTO_INCREMENT PRIMARY KEY,
            amount DECIMAL(10,2) NOT NULL,
            description VARCHAR(100) NOT NULL,
            is_active TINYINT(1) DEFAULT 1 NOT NULL,
            is_default TINYINT(1) DEFAULT 0 NOT NULL,
            created_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
        
        cursor.execute(create_table_query)
        print("✓ payment_amounts table created successfully!")
        
        # Check if any payment amounts exist
        cursor.execute("SELECT COUNT(*) FROM payment_amounts WHERE is_active = 1")
        count = cursor.fetchone()[0]
        
        if count == 0:
            # Insert default payment amounts
            default_amounts = [
                (50.00, 'Basic Contribution', True, True),   # Default amount
                (100.00, 'Standard Contribution', True, False),
                (150.00, 'Premium Contribution', True, False),
                (200.00, 'Family Contribution', True, False),
                (250.00, 'Business Contribution', True, False)
            ]
            
            insert_query = """
            INSERT INTO payment_amounts (amount, description, is_active, is_default)
            VALUES (%s, %s, %s, %s)
            """
            
            cursor.executemany(insert_query, default_amounts)
            print(f"✓ Inserted {len(default_amounts)} default payment amounts!")
        else:
            print(f"✓ Found {count} existing payment amounts, skipping default insertion")
        
        # Commit changes
        connection.commit()
        print("✓ All changes committed successfully!")
        
        # Display current payment amounts
        cursor.execute("""
            SELECT amount_id, amount, description, is_active, is_default, created_date
            FROM payment_amounts 
            ORDER BY amount
        """)
        
        amounts = cursor.fetchall()
        print("\n📋 Current Payment Amounts:")
        print("ID | Amount | Description           | Active | Default | Created")
        print("-" * 70)
        for amount in amounts:
            print(f"{amount[0]:<2} | ${amount[1]:<5} | {amount[2]:<20} | {amount[3]:<6} | {amount[4]:<7} | {amount[5]}")
        
    except mysql.connector.Error as error:
        print(f"❌ Error: {error}")
        if connection:
            connection.rollback()
    
    finally:
        if connection and connection.is_connected():
            cursor.close()
            connection.close()
            print("\n✓ Database connection closed")

if __name__ == "__main__":
    print("🚀 Adding payment_amounts table...")
    add_payment_amounts_table()
    print("✅ Migration completed!")