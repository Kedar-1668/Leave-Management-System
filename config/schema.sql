-- Create Database
CREATE DATABASE IF NOT EXISTS leave_management;
USE leave_management;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role ENUM('employee', 'manager') DEFAULT 'employee',
    manager_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Leave Types Table
CREATE TABLE IF NOT EXISTS leave_types (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leave Balances Table
CREATE TABLE IF NOT EXISTS leave_balances (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    leave_type_id INT NOT NULL,
    total_days DECIMAL(5,2) DEFAULT 0,
    used_days DECIMAL(5,2) DEFAULT 0,
    remaining_days DECIMAL(5,2) DEFAULT 0,
    year INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_leave_year (user_id, leave_type_id, year)
);

-- Leave Requests Table
CREATE TABLE IF NOT EXISTS leave_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    leave_type_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days DECIMAL(5,2) NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    manager_comment TEXT,
    approved_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert Default Leave Types
INSERT INTO leave_types (name, description) VALUES
('Vacation', 'Annual vacation leave'),
('Sick Leave', 'Medical or health-related leave'),
('Personal Leave', 'Personal matters leave'),
('Emergency Leave', 'Emergency situations leave');

-- Insert Sample Manager (password: manager123)
INSERT INTO users (email, password, name, role) VALUES
('manager@company.com', '$2a$10$8F3qYVZ9K3xX4XJ6kKZ.JeWKZ3xYJ6kKZ3xYJ6kKZ3xYJ6kKZ3xYJ', 'Admin', 'manager');

-- Insert Sample Employees (password: employee123)
INSERT INTO users (email, password, name, role, manager_id) VALUES
('emp1@gmail.com', '$2a$10$8F3qYVZ9K3xX4XJ6kKZ.JeWKZ3xYJ6kKZ3xYJ6kKZ3xYJ6kKZ3xYJ', 'Tushar', 'employee', 1),
('emp2@gmail.com', '$2a$10$8F3qYVZ9K3xX4XJ6kKZ.JeWKZ3xYJ6kKZ3xYJ6kKZ3xYJ6kKZ3xYJ', 'Rahul', 'employee', 1),
('emp3@gmail.com', '$2a$10$8F3qYVZ9K3xX4XJ6kKZ.JeWKZ3xYJ6kKZ3xYJ6kKZ3xYJ6kKZ3xYJ', 'Lav Kush', 'employee', 1);

-- Insert Leave Balances for Current Year
INSERT INTO leave_balances (user_id, leave_type_id, total_days, used_days, remaining_days, year)
SELECT u.id, lt.id, 
    CASE 
        WHEN lt.name = 'Vacation' THEN 20
        WHEN lt.name = 'Sick Leave' THEN 10
        WHEN lt.name = 'Personal Leave' THEN 5
        WHEN lt.name = 'Emergency Leave' THEN 3
    END as total_days,
    0 as used_days,
    CASE 
        WHEN lt.name = 'Vacation' THEN 20
        WHEN lt.name = 'Sick Leave' THEN 10
        WHEN lt.name = 'Personal Leave' THEN 5
        WHEN lt.name = 'Emergency Leave' THEN 3
    END as remaining_days,
    YEAR(CURDATE()) as year
FROM users u
CROSS JOIN leave_types lt
WHERE u.role = 'employee';
