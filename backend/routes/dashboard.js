const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

// User dashboard overview
router.get('/overview', authenticateToken, dashboardController.getUserDashboardOverview);

// User balance history
router.get('/balance-history', authenticateToken, dashboardController.getBalanceHistory);

// Admin dashboard overview
router.get('/admin-overview', authenticateToken, dashboardController.getAdminDashboardOverview);

// Get specific admin's activity (owner only or self)
router.get('/admin-activity/:adminId', authenticateToken, dashboardController.getAdminActivityById);

module.exports = router;
