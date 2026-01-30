const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
    console.log('🚀 Starting Database Setup...\n');

    let connection;
    
    try {
        // First, connect without selecting a database
        console.log('📡 Connecting to MySQL server...');
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || ''
        });
        
        console.log('Connected to MySQL server!\n');

        // Create database
        console.log('Creating database...');
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'leave_management'}`);
        console.log('Database created/verified!\n');

        // Use the database
        await connection.query(`USE ${process.env.DB_NAME || 'leave_management'}`);

        // Create users table
        console.log('👥 Creating users table...');
        await connection.query(`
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
            )
        `);
        console.log('Users table created!\n');

        // Create leave_types table
        console.log('Creating leave_types table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS leave_types (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(50) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Leave types table created!\n');

        // Create leave_balances table
        console.log('Creating leave_balances table...');
        await connection.query(`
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
            )
        `);
        console.log('Leave balances table created!\n');

        // Create leave_requests table
        console.log('Creating leave_requests table...');
        await connection.query(`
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
            )
        `);
        console.log('Leave requests table created!\n');

        // Check if leave types already exist
        const [existingTypes] = await connection.query('SELECT COUNT(*) as count FROM leave_types');
        
        if (existingTypes[0].count === 0) {
            console.log('Inserting default leave types...');
            await connection.query(`
                INSERT INTO leave_types (name, description) VALUES
                ('Vacation', 'Annual vacation leave'),
                ('Sick Leave', 'Medical or health-related leave'),
                ('Personal Leave', 'Personal matters leave'),
                ('Emergency Leave', 'Emergency situations leave')
            `);
            console.log('Leave types inserted!\n');
        } else {
            console.log('ℹLeave types already exist, skipping...\n');
        }

        // Check if users already exist
        const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM users');
        
        if (existingUsers[0].count === 0) {
            const bcrypt = require('bcryptjs');
            
            console.log('Creating default users...');
            
            // Hash passwords
            const managerPassword = await bcrypt.hash('manager123', 10);
            const employeePassword = await bcrypt.hash('employee123', 10);
            
            // Insert manager
            const [managerResult] = await connection.query(
                'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
                ['manager@company.com', managerPassword, 'Admin', 'manager']
            );
            console.log('Manager created: manager@company.com / manager123');
            
            const managerId = managerResult.insertId;
            
            // Insert employees
            await connection.query(
                'INSERT INTO users (email, password, name, role, manager_id) VALUES (?, ?, ?, ?, ?)',
                ['employee1@company.com', employeePassword, 'Alice Employee', 'employee', managerId]
            );
            console.log('Employee created: employee1@company.com / employee123');
            
            await connection.query(
                'INSERT INTO users (email, password, name, role, manager_id) VALUES (?, ?, ?, ?, ?)',
                ['employee2@company.com', employeePassword, 'Bob Employee', 'employee', managerId]
            );
            console.log('Employee created: employee2@company.com / employee123');
            
            await connection.query(
                'INSERT INTO users (email, password, name, role, manager_id) VALUES (?, ?, ?, ?, ?)',
                ['employee3@company.com', employeePassword, 'Carol Employee', 'employee', managerId]
            );
            console.log('Employee created: employee3@company.com / employee123\n');
        } else {
            console.log('Users already exist, skipping user creation...\n');
        }

        // Create leave balances for employees
        console.log('Setting up leave balances...');
        const currentYear = new Date().getFullYear();
        
        const [employees] = await connection.query(
            "SELECT id FROM users WHERE role = 'employee'"
        );
        
        const [leaveTypes] = await connection.query('SELECT id, name FROM leave_types');
        
        for (const employee of employees) {
            for (const leaveType of leaveTypes) {
                // Check if balance already exists
                const [existing] = await connection.query(
                    'SELECT id FROM leave_balances WHERE user_id = ? AND leave_type_id = ? AND year = ?',
                    [employee.id, leaveType.id, currentYear]
                );
                
                if (existing.length === 0) {
                    let totalDays;
                    switch (leaveType.name) {
                        case 'Vacation': totalDays = 20; break;
                        case 'Sick Leave': totalDays = 10; break;
                        case 'Personal Leave': totalDays = 5; break;
                        case 'Emergency Leave': totalDays = 3; break;
                        default: totalDays = 0;
                    }
                    
                    await connection.query(
                        `INSERT INTO leave_balances (user_id, leave_type_id, total_days, used_days, remaining_days, year)
                         VALUES (?, ?, ?, 0, ?, ?)`,
                        [employee.id, leaveType.id, totalDays, totalDays, currentYear]
                    );
                }
            }
        }
        console.log('Leave balances set up!\n');

        console.log('Database setup completed successfully!\n');
        console.log('==========================================');
        console.log('Test Credentials:');
        console.log('==========================================');
        console.log('Manager:  manager@company.com / manager123');
        console.log('Employee: employee1@company.com / employee123');
        console.log('Employee: employee2@company.com / employee123');
        console.log('Employee: employee3@company.com / employee123');
        console.log('==========================================\n');
        console.log('You can now run: npm start');

    } catch (error) {
        console.error('Error during database setup:', error.message);
        console.error('\nPlease check:');
        console.error('1. MySQL/MariaDB is installed and running');
        console.error('2. Credentials in .env file are correct');
        console.error('3. MySQL user has permission to create databases');
        
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('\n  Access denied! Check your MySQL username and password in .env file');
        } else if (error.code === 'ECONNREFUSED') {
            console.error('\n  Cannot connect to MySQL! Make sure MySQL server is running');
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// Run setup
setupDatabase();
