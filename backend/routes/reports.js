const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// All routes require authentication and admin/owner role
router.use(authenticateToken);
router.use(authorizeRoles('admin', 'owner'));

// Get all reports
router.get('/', reportController.getReports);

// Get single report
router.get('/:reportId', reportController.getReport);

// Generate reports
router.post('/generate/revenue', reportController.generateRevenueReport);
router.post('/generate/users', reportController.generateUserReport);
router.post('/generate/products', reportController.generateProductReport);

// Delete report
router.delete('/:reportId', reportController.deleteReport);

module.exports = router;
