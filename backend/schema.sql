CREATE DATABASE IF NOT EXISTS trible CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE trible;

DROP TABLE IF EXISTS contributions;
DROP TABLE IF EXISTS properties;
DROP TABLE IF EXISTS members;
DROP TABLE IF EXISTS admins;

CREATE TABLE admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    permissions VARCHAR(255) DEFAULT 'read,write'
);

CREATE TABLE members (
    member_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone_number VARCHAR(20),
    address VARCHAR(255),
    join_date DATE DEFAULT (CURRENT_DATE),
    has_paid TINYINT(1) DEFAULT 0,
    occupation_type VARCHAR(50),
    member_image_url VARCHAR(255),
    country VARCHAR(50) DEFAULT 'Somali'
);

CREATE TABLE properties (
    property_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    property_type VARCHAR(50) NOT NULL,
    location VARCHAR(255),
    width DECIMAL(10,2),
    length DECIMAL(10,2),
    acre DECIMAL(10,2),
    description TEXT,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE
);

CREATE TABLE contributions (
    contribution_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE DEFAULT (CURRENT_DATE),
    payment_status VARCHAR(50) DEFAULT 'Paid',
    admin_id INT NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
);