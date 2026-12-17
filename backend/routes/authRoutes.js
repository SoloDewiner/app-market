const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Import controllers
const authController = require('../controllers/authController');
const profileController = require('../controllers/profileController');
const twoFactorController = require('../controllers/twoFactorController');
const userManagementController = require('../controllers/userManagementController');
const adminManagementController = require('../controllers/adminManagementController');
const analyticsController = require('../controllers/analyticsController');

// Authentication routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/validate', authenticateToken, authController.validate);
router.post('/logout', authenticateToken, authController.logout);

// Profile routes
router.get('/profile-icons', authenticateToken, profileController.getProfileIcons);
router.get('/profile', authenticateToken, authorizeRoles('user'), profileController.getProfile);
router.put('/profile', authenticateToken, profileController.updateProfile);
router.put('/password', authenticateToken, profileController.changePassword);

// 2FA routes
router.post('/2fa/setup', authenticateToken, twoFactorController.setup);
router.post('/2fa/confirm', authenticateToken, twoFactorController.confirm);
router.post('/2fa/disable', authenticateToken, twoFactorController.disable);

// Login activity route
const loginActivityService = require('../services/loginActivityService');
router.get('/login-activity', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const activity = await loginActivityService.getRecentActivity(req.user._id, limit);
    const stats = await loginActivityService.getLoginStats(req.user._id);
    
    res.json({
      activity: activity.map(item => ({
        id: item._id,
        success: item.success,
        failureReason: item.failureReason,
        ipAddress: item.ipAddress,
        browser: item.browser,
        os: item.os,
        deviceType: item.deviceType,
        location: item.location,
        timestamp: item.timestamp
      })),
      stats
    });
  } catch (error) {
    console.error('Error fetching login activity:', error);
    res.status(500).json({ error: 'Failed to fetch login activity' });
  }
});

// User management routes (Admin/Owner)
router.get('/users', authenticateToken, authorizeRoles('admin', 'owner'), userManagementController.getUsers);
// Search routes must be defined BEFORE :userId routes to avoid parameter matching issues
router.get('/users/search', authenticateToken, authorizeRoles('owner'), userManagementController.searchUsersForPromotion);
router.get('/users/search-all', authenticateToken, authorizeRoles('admin', 'owner'), userManagementController.searchAllUsers);
router.put('/users/:userId/status', authenticateToken, authorizeRoles('admin', 'owner'), userManagementController.updateUserStatus);
router.delete('/users/:userId', authenticateToken, authorizeRoles('admin', 'owner'), userManagementController.deleteUser);
router.get('/users/:userId/details', authenticateToken, authorizeRoles('admin', 'owner'), userManagementController.getUserDetails);

// Admin management routes (Owner only)
router.get('/admins', authenticateToken, authorizeRoles('owner'), adminManagementController.getAdmins);
router.post('/admins', authenticateToken, authorizeRoles('owner'), adminManagementController.promoteToAdmin);
router.put('/admins/:adminId/status', authenticateToken, authorizeRoles('owner'), adminManagementController.updateAdminStatus);
router.delete('/admins/:adminId', authenticateToken, authorizeRoles('owner'), adminManagementController.deleteAdmin);
router.put('/admins/:adminId', authenticateToken, authorizeRoles('owner'), adminManagementController.updateAdminDetails);

// Analytics routes
router.get('/analytics', authenticateToken, authorizeRoles('admin', 'owner'), analyticsController.getAnalytics);

module.exports = router;
