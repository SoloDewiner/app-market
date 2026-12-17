const mongoose = require('mongoose');

// Notification templates - codes map to title/message templates
// Frontend will use these codes to render the notification
const NOTIFICATION_CODES = {
  // Subscription events
  SUB_ACTIVATED: 'sub_activated',
  SUB_CANCELLED: 'sub_cancelled',
  SUB_CANCELLED_END_PERIOD: 'sub_cancelled_end_period',
  SUB_RENEWED: 'sub_renewed',
  SUB_EXPIRED: 'sub_expired',
  
  // Payment events
  PAYMENT_COMPLETED: 'payment_completed',
  PAYMENT_FAILED: 'payment_failed',
  REFUND_PROCESSED: 'refund_processed',
  
  // Security events
  LOGIN_NEW_DEVICE: 'login_new_device',
  PASSWORD_CHANGED: 'password_changed',
  TWO_FA_ENABLED: 'two_fa_enabled',
  TWO_FA_DISABLED: 'two_fa_disabled',
  
  // System events
  ACCOUNT_VERIFIED: 'account_verified',
  WELCOME: 'welcome',
  
  // Support ticket events (shown in system notifications)
  TICKET_CREATED: 'ticket_created',
  TICKET_CLOSED: 'ticket_closed',
  TICKET_ARCHIVED: 'ticket_archived',
  
  // Owner-specific global notifications
  OWNER_NEW_USER: 'owner_new_user',
  OWNER_NEW_SUBSCRIPTION: 'owner_new_subscription',
  OWNER_SUBSCRIPTION_CANCELLED: 'owner_subscription_cancelled',
  OWNER_NEW_TICKET: 'owner_new_ticket',
  OWNER_URGENT_TICKET: 'owner_urgent_ticket',
  OWNER_PAYMENT_RECEIVED: 'owner_payment_received',
  OWNER_ADMIN_PROMOTED: 'owner_admin_promoted',
  OWNER_ADMIN_DEMOTED: 'owner_admin_demoted'
};

const notificationSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Notification code - short identifier for the notification type
  code: {
    type: String,
    required: true,
    index: true
  },
  
  // Read status
  read: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Link/action - where to navigate when clicked
  link: {
    type: String,
    default: null
  },
  
  // Minimal data needed to render the notification
  // e.g., { productName: 'VPN Pro', planName: 'Basic', amount: 9.99 }
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for efficient querying
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });

// Static method to get notifications for a user with pagination
notificationSchema.statics.getForUser = async function(userId, options = {}) {
  // Trigger cleanup for this user asynchronously
  this.cleanup(userId).catch(err => console.error('Error cleaning up notifications:', err));

  const { page = 1, limit = 20, unreadOnly = false } = options;
  const skip = (page - 1) * limit;
  
  const query = { userId };
  if (unreadOnly) {
    query.read = false;
  }
  
  const [notifications, total, unreadCount] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
    this.countDocuments({ userId, read: false })
  ]);
  
  return {
    notifications,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    },
    unreadCount
  };
};

// Static method to mark notifications as read
notificationSchema.statics.markAsRead = async function(userId, notificationIds = null) {
  const query = { userId };
  if (notificationIds && notificationIds.length > 0) {
    query._id = { $in: notificationIds };
  }
  
  const result = await this.updateMany(query, { $set: { read: true } });
  return result.modifiedCount;
};

// Static method to create a notification using code-based system
notificationSchema.statics.createNotification = async function(userId, code, notifData = {}) {
  const notification = new this({
    userId,
    code,
    link: notifData.link || null,
    data: notifData.data || {}
  });
  
  await notification.save();
  console.log(`[Notification] Created notification ${code} for user ${userId}`);
  return notification;
};

// Static method to cleanup old notifications (keep last 100 per user or last 30 days)
notificationSchema.statics.cleanup = async function(userId = null) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  // Delete notifications older than 30 days that are read
  const query = { 
    createdAt: { $lt: thirtyDaysAgo },
    read: true
  };
  if (userId) {
    query.userId = userId;
  }
  
  const result = await this.deleteMany(query);
  return result.deletedCount;
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({ userId, read: false });
};

// Static method to notify all owners
notificationSchema.statics.notifyOwners = async function(code, notifData = {}) {
  try {
    // Import User model here to avoid circular dependency
    const User = require('./User');
    
    // Find all users with owner role
    const owners = await User.find({ roles: 'owner', isActive: true }).select('_id');
    
    if (owners.length === 0) {
      console.log('[Notification] No active owners found to notify');
      return [];
    }
    
    // Create notifications for all owners
    const notifications = await Promise.all(
      owners.map(owner => 
        this.createNotification(owner._id, code, notifData)
      )
    );
    
    console.log(`[Notification] Notified ${owners.length} owner(s) with code: ${code}`);
    return notifications;
  } catch (error) {
    console.error('[Notification] Error notifying owners:', error);
    return [];
  }
};

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
module.exports.NOTIFICATION_CODES = NOTIFICATION_CODES;
