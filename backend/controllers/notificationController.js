const Notification = require('../models/Notification');

/**
 * Get notifications for the current user
 */
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, unreadOnly = false } = req.query;
    
    const result = await Notification.getForUser(userId, {
      page: parseInt(page),
      limit: Math.min(parseInt(limit), 50), // Cap at 50
      unreadOnly: unreadOnly === 'true'
    });
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

/**
 * Get unread notification count
 */
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user._id;
    const count = await Notification.getUnreadCount(userId);
    
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
};

/**
 * Mark notifications as read
 */
exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    const { notificationIds } = req.body;
    
    // If notificationIds is provided, mark only those; otherwise mark all
    const ids = Array.isArray(notificationIds) ? notificationIds : null;
    const count = await Notification.markAsRead(userId, ids);
    
    res.json({ 
      message: 'Notifications marked as read',
      markedCount: count
    });
  } catch (error) {
    console.error('Error marking notifications as read:', error);
    res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
};

/**
 * Mark a single notification as read
 */
exports.markOneAsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { $set: { read: true } },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    res.json({ 
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
};

/**
 * Delete a notification
 */
exports.deleteNotification = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    
    const notification = await Notification.findOneAndDelete({ _id: id, userId });
    
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
};

/**
 * Clear all read notifications
 */
exports.clearRead = async (req, res) => {
  try {
    const userId = req.user._id;
    
    const result = await Notification.deleteMany({ userId, read: true });
    
    res.json({ 
      message: 'Read notifications cleared',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications' });
  }
};

/**
 * Create a notification (internal use / admin)
 */
exports.createNotification = async (userId, data) => {
  try {
    return await Notification.createNotification(userId, data);
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

module.exports = exports;
