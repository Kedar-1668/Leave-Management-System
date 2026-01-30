const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const authController = {
    // Register new user
    register: async (req, res) => {
        try {
            const { email, password, name, role, manager_id } = req.body;

            // Check if user already exists
            const [existingUser] = await db.query(
                'SELECT id FROM users WHERE email = ?',
                [email]
            );

            if (existingUser.length > 0) {
                return res.status(400).json({ error: 'Email already registered' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert new user
            const [result] = await db.query(
                'INSERT INTO users (email, password, name, role, manager_id) VALUES (?, ?, ?, ?, ?)',
                [email, hashedPassword, name, role || 'employee', manager_id || null]
            );

            // Create leave balances for new employee
            if (role === 'employee' || !role) {
                const currentYear = new Date().getFullYear();
                await db.query(`
                    INSERT INTO leave_balances (user_id, leave_type_id, total_days, used_days, remaining_days, year)
                    SELECT ?, id, 
                        CASE 
                            WHEN name = 'Vacation' THEN 20
                            WHEN name = 'Sick Leave' THEN 10
                            WHEN name = 'Personal Leave' THEN 5
                            WHEN name = 'Emergency Leave' THEN 3
                        END,
                        0,
                        CASE 
                            WHEN name = 'Vacation' THEN 20
                            WHEN name = 'Sick Leave' THEN 10
                            WHEN name = 'Personal Leave' THEN 5
                            WHEN name = 'Emergency Leave' THEN 3
                        END,
                        ?
                    FROM leave_types
                `, [result.insertId, currentYear]);
            }

            res.status(201).json({
                success: true,
                message: 'User registered successfully',
                userId: result.insertId
            });
        } catch (error) {
            console.error('Register error:', error);
            res.status(500).json({ error: 'Server error during registration' });
        }
    },

    // Login
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            // Get user from database
            const [users] = await db.query(
                'SELECT id, email, password, name, role, manager_id FROM users WHERE email = ?',
                [email]
            );

            if (users.length === 0) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const user = users[0];

            // Check password
            const isValidPassword = await bcrypt.compare(password, user.password);

            if (!isValidPassword) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Generate JWT token
            const token = jwt.sign(
                { 
                    id: user.id, 
                    email: user.email, 
                    role: user.role,
                    name: user.name
                },
                process.env.JWT_SECRET,
                { expiresIn: '24h' }
            );

            res.json({
                success: true,
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    manager_id: user.manager_id
                }
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Server error during login' });
        }
    },

    // Get current user profile
    getProfile: async (req, res) => {
        try {
            const [users] = await db.query(
                `SELECT u.id, u.email, u.name, u.role, u.manager_id, m.name as manager_name
                 FROM users u
                 LEFT JOIN users m ON u.manager_id = m.id
                 WHERE u.id = ?`,
                [req.user.id]
            );

            if (users.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ success: true, user: users[0] });
        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    }
};

module.exports = authController;
