const db = require('../config/database');

const leaveController = {
    // Submit leave request
    submitLeave: async (req, res) => {
        try {
            const { leave_type_id, start_date, end_date, reason } = req.body;
            const user_id = req.user.id;

            // Calculate total days
            const start = new Date(start_date);
            const end = new Date(end_date);
            const total_days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

            if (total_days <= 0) {
                return res.status(400).json({ error: 'Invalid date range' });
            }

            // Check leave balance
            const currentYear = new Date().getFullYear();
            const [balances] = await db.query(
                `SELECT remaining_days FROM leave_balances 
                 WHERE user_id = ? AND leave_type_id = ? AND year = ?`,
                [user_id, leave_type_id, currentYear]
            );

            if (balances.length === 0) {
                return res.status(400).json({ error: 'Leave balance not found' });
            }

            if (balances[0].remaining_days < total_days) {
                return res.status(400).json({ 
                    error: `Insufficient leave balance. Available: ${balances[0].remaining_days} days` 
                });
            }

            // Check for overlapping leave requests
            const [overlapping] = await db.query(
                `SELECT id FROM leave_requests 
                 WHERE user_id = ? 
                 AND status IN ('pending', 'approved')
                 AND (
                     (start_date <= ? AND end_date >= ?) OR
                     (start_date <= ? AND end_date >= ?) OR
                     (start_date >= ? AND end_date <= ?)
                 )`,
                [user_id, start_date, start_date, end_date, end_date, start_date, end_date]
            );

            if (overlapping.length > 0) {
                return res.status(400).json({ error: 'You already have a leave request for these dates' });
            }

            // Insert leave request
            const [result] = await db.query(
                `INSERT INTO leave_requests (user_id, leave_type_id, start_date, end_date, total_days, reason, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
                [user_id, leave_type_id, start_date, end_date, total_days, reason]
            );

            res.status(201).json({
                success: true,
                message: 'Leave request submitted successfully',
                leaveRequestId: result.insertId
            });
        } catch (error) {
            console.error('Submit leave error:', error);
            res.status(500).json({ error: 'Server error while submitting leave request' });
        }
    },

    // Get all leave requests for current user
    getMyLeaves: async (req, res) => {
        try {
            const [leaves] = await db.query(
                `SELECT lr.*, lt.name as leave_type_name, u.name as approver_name
                 FROM leave_requests lr
                 JOIN leave_types lt ON lr.leave_type_id = lt.id
                 LEFT JOIN users u ON lr.approved_by = u.id
                 WHERE lr.user_id = ?
                 ORDER BY lr.created_at DESC`,
                [req.user.id]
            );

            res.json({ success: true, leaves });
        } catch (error) {
            console.error('Get my leaves error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Get pending leave requests (for managers)
    getPendingLeaves: async (req, res) => {
        try {
            const [leaves] = await db.query(
                `SELECT lr.*, lt.name as leave_type_name, u.name as employee_name, u.email as employee_email
                 FROM leave_requests lr
                 JOIN leave_types lt ON lr.leave_type_id = lt.id
                 JOIN users u ON lr.user_id = u.id
                 WHERE u.manager_id = ? AND lr.status = 'pending'
                 ORDER BY lr.created_at DESC`,
                [req.user.id]
            );

            res.json({ success: true, leaves });
        } catch (error) {
            console.error('Get pending leaves error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Get all leave requests (for managers)
    getAllLeaves: async (req, res) => {
        try {
            const { status, start_date, end_date } = req.query;
            
            let query = `
                SELECT lr.*, lt.name as leave_type_name, u.name as employee_name, u.email as employee_email
                FROM leave_requests lr
                JOIN leave_types lt ON lr.leave_type_id = lt.id
                JOIN users u ON lr.user_id = u.id
                WHERE u.manager_id = ?
            `;
            
            const params = [req.user.id];

            if (status) {
                query += ' AND lr.status = ?';
                params.push(status);
            }

            if (start_date && end_date) {
                query += ' AND lr.start_date >= ? AND lr.end_date <= ?';
                params.push(start_date, end_date);
            }

            query += ' ORDER BY lr.created_at DESC';

            const [leaves] = await db.query(query, params);

            res.json({ success: true, leaves });
        } catch (error) {
            console.error('Get all leaves error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Approve or reject leave request
    updateLeaveStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const { status, manager_comment } = req.body;
            const manager_id = req.user.id;

            if (!['approved', 'rejected'].includes(status)) {
                return res.status(400).json({ error: 'Invalid status' });
            }

            // Get leave request details
            const [leaves] = await db.query(
                `SELECT lr.*, u.manager_id 
                 FROM leave_requests lr
                 JOIN users u ON lr.user_id = u.id
                 WHERE lr.id = ?`,
                [id]
            );

            if (leaves.length === 0) {
                return res.status(404).json({ error: 'Leave request not found' });
            }

            const leave = leaves[0];

            // Check if this manager is the employee's manager
            if (leave.manager_id !== manager_id) {
                return res.status(403).json({ error: 'You are not authorized to approve this leave request' });
            }

            if (leave.status !== 'pending') {
                return res.status(400).json({ error: 'This leave request has already been processed' });
            }

            // Update leave request status
            await db.query(
                `UPDATE leave_requests 
                 SET status = ?, manager_comment = ?, approved_by = ?
                 WHERE id = ?`,
                [status, manager_comment || null, manager_id, id]
            );

            // Update leave balance if approved
            if (status === 'approved') {
                const currentYear = new Date().getFullYear();
                await db.query(
                    `UPDATE leave_balances 
                     SET used_days = used_days + ?,
                         remaining_days = remaining_days - ?
                     WHERE user_id = ? AND leave_type_id = ? AND year = ?`,
                    [leave.total_days, leave.total_days, leave.user_id, leave.leave_type_id, currentYear]
                );
            }

            res.json({
                success: true,
                message: `Leave request ${status} successfully`
            });
        } catch (error) {
            console.error('Update leave status error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Get leave balances
    getLeaveBalances: async (req, res) => {
        try {
            const currentYear = new Date().getFullYear();
            const [balances] = await db.query(
                `SELECT lb.*, lt.name as leave_type_name, lt.description
                 FROM leave_balances lb
                 JOIN leave_types lt ON lb.leave_type_id = lt.id
                 WHERE lb.user_id = ? AND lb.year = ?`,
                [req.user.id, currentYear]
            );

            res.json({ success: true, balances });
        } catch (error) {
            console.error('Get leave balances error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Get leave types
    getLeaveTypes: async (req, res) => {
        try {
            const [types] = await db.query('SELECT * FROM leave_types');
            res.json({ success: true, types });
        } catch (error) {
            console.error('Get leave types error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    // Get calendar data (all approved and pending leaves)
    // Get calendar data (approved, pending, rejected)
    getCalendar: async (req, res) => {
        try {
            let query = `
                SELECT lr.id, lr.start_date, lr.end_date, lr.total_days, lr.status,
                    u.name AS employee_name, u.id AS employee_id,
                    lt.name AS leave_type_name
                FROM leave_requests lr
                JOIN users u ON lr.user_id = u.id
                JOIN leave_types lt ON lr.leave_type_id = lt.id
                WHERE lr.status IN ('approved', 'pending', 'rejected')
            `;

            const params = [];

            if (req.user.role === 'employee') {
                // Employee → only their own leaves
                query += ' AND lr.user_id = ?';
                params.push(req.user.id);
            } else {
                // Manager → own leaves + team leaves
                query += `
                    AND (
                        u.manager_id = ?
                        OR u.id = ?
                    )
                `;
                params.push(req.user.id, req.user.id);
            }

            query += ' ORDER BY lr.start_date ASC';

            const [leaves] = await db.query(query, params);

            res.json({ success: true, leaves });
        } catch (error) {
            console.error('Get calendar error:', error);
            res.status(500).json({ error: 'Server error' });
        }
    }

};

module.exports = leaveController;
