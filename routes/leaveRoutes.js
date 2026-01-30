const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leaveController');
const { auth, isManager } = require('../middleware/auth');

// Employee routes
router.post('/request', auth, leaveController.submitLeave);
router.get('/my-leaves', auth, leaveController.getMyLeaves);
router.get('/balances', auth, leaveController.getLeaveBalances);
router.get('/types', auth, leaveController.getLeaveTypes);
router.get('/calendar', auth, leaveController.getCalendar);

// Manager routes
router.get('/pending', auth, isManager, leaveController.getPendingLeaves);
router.get('/all', auth, isManager, leaveController.getAllLeaves);
router.put('/:id/status', auth, isManager, leaveController.updateLeaveStatus);

module.exports = router;
