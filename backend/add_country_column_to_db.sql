-- SQL script to add country column to existing members table
-- Run this script directly against your MySQL database

ALTER TABLE members ADD COLUMN country VARCHAR(50) DEFAULT 'Somali';

-- Update any existing records to have the default value if they don't already have it
UPDATE members SET country = 'Somali' WHERE country IS NULL;

-- Verify the column was added
DESCRIBE members;