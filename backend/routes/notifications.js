const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

// All routes require authentication
router.use(authenticateToken);

// Get notifications for current user
router.get('/', notificationController.getNotifications);

// Get unread count
router.get('/unread-count', notificationController.getUnreadCount);

// Mark all or specific notifications as read
router.post('/mark-read', notificationController.markAsRead);

// Mark single notification as read
router.patch('/:id/read', notificationController.markOneAsRead);

// Delete a notification
router.delete('/:id', notificationController.deleteNotification);

// Clear all read notifications
router.delete('/clear/read', notificationController.clearRead);

module.exports = router;
