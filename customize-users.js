const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// ============================================
// CUSTOMIZE YOUR USERS HERE
// ============================================

const USERS = {
    manager: {
        email: 'manager@mail.com',
        password: 'manager123',
        name: 'Kedar',  // ← CHANGE THIS NAME
        role: 'manager'
    },
    employees: [
        {
            email: 'emp1@gmail.com',
            password: 'employee123',
            name: 'Tushar'  // ← CHANGE THIS NAME
        },
        {
            email: 'emp2@gmail.com',
            password: 'employee1234',
            name: ''  // ← CHANGE THIS NAME
        },
        {
            email: 'emp3@gmail.com',
            password: 'employee12345',
            name: 'Lav Kush'  // ← CHANGE THIS NAME
        }
        // ADD MORE EMPLOYEES HERE:
        // {
        //     email: 'employee4@company.com',
        //     password: 'employee123',
        //     name: 'Your Name Here'
        // }
    ]
};

// ============================================
// NO NEED TO EDIT BELOW THIS LINE
// ============================================

async function createUsers() {
    let connection;
    
    try {
        console.log('\n👥 Creating/Updating Users...\n');
        
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'leave_management'
        });
        
        console.log('Connected to database\n');
        
        // Hash passwords
        const managerPassword = await bcrypt.hash(USERS.manager.password, 10);
        
        // Check if manager exists
        const [existingManager] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [USERS.manager.email]
        );
        
        let managerId;
        
        if (existingManager.length > 0) {
            // Update existing manager
            managerId = existingManager[0].id;
            await connection.query(
                'UPDATE users SET name = ?, password = ? WHERE id = ?',
                [USERS.manager.name, managerPassword, managerId]
            );
            console.log(`Updated Manager: ${USERS.manager.name}`);
            console.log(`   Email: ${USERS.manager.email}`);
            console.log(`   Password: ${USERS.manager.password}\n`);
        } else {
            // Create new manager
            const [result] = await connection.query(
                'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
                [USERS.manager.email, managerPassword, USERS.manager.name, 'manager']
            );
            managerId = result.insertId;
            console.log(`Created Manager: ${USERS.manager.name}`);
            console.log(`   Email: ${USERS.manager.email}`);
            console.log(`   Password: ${USERS.manager.password}\n`);
        }
        
        // Create/Update employees
        for (const employee of USERS.employees) {
            const employeePassword = await bcrypt.hash(employee.password, 10);
            
            const [existing] = await connection.query(
                'SELECT id FROM users WHERE email = ?',
                [employee.email]
            );
            
            if (existing.length > 0) {
                // Update existing employee
                await connection.query(
                    'UPDATE users SET name = ?, password = ?, manager_id = ? WHERE id = ?',
                    [employee.name, employeePassword, managerId, existing[0].id]
                );
                console.log(`Updated Employee: ${employee.name}`);
            } else {
                // Create new employee
                const [result] = await connection.query(
                    'INSERT INTO users (email, password, name, role, manager_id) VALUES (?, ?, ?, ?, ?)',
                    [employee.email, employeePassword, employee.name, 'employee', managerId]
                );
                
                console.log(`Created Employee: ${employee.name}`);
                
                // Create leave balances for new employee
                const currentYear = new Date().getFullYear();
                const [leaveTypes] = await connection.query('SELECT id, name FROM leave_types');
                
                for (const leaveType of leaveTypes) {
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
                         VALUES (?, ?, ?, 0, ?, ?)
                         ON DUPLICATE KEY UPDATE total_days = ?, remaining_days = ?`,
                        [result.insertId, leaveType.id, totalDays, totalDays, currentYear, totalDays, totalDays]
                    );
                }
            }
            
            console.log(`   Email: ${employee.email}`);
            console.log(`   Password: ${employee.password}\n`);
        }
        
        console.log('==========================================');
        console.log('All users created/updated successfully!');
        console.log('==========================================\n');
        console.log('You can now login with:');
        console.log(`Manager: ${USERS.manager.email} / ${USERS.manager.password}`);
        console.log(`Employees: Use their respective emails and passwords\n`);
        
    } catch (error) {
        console.error(' Error:', error.message);
        
        if (error.code === 'ER_NO_SUCH_TABLE') {
            console.error('\nDatabase tables not found!');
            console.error('Please run: node setup-database.js first\n');
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

createUsers();
