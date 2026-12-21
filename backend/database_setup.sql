-- Run in MySQL Workbench.
-- Safe to run repeatedly. It does not delete existing databases or rows.

CREATE DATABASE IF NOT EXISTS portfolio_db;
USE portfolio_db;

CREATE TABLE IF NOT EXISTS contact_messages (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    subject VARCHAR(200) DEFAULT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

-- Verify the database and table:
SELECT DATABASE();
SHOW TABLES;

-- View submitted messages:
SELECT * FROM contact_messages ORDER BY id DESC;
