-- Migration script to add country column to existing members table
-- This should be run on existing databases to add the country column

ALTER TABLE members ADD COLUMN country VARCHAR(50) DEFAULT 'Somali';

-- Update any existing records to have the default value if they don't already have it
UPDATE members SET country = 'Somali' WHERE country IS NULL;