const mongoose = require('mongoose');

const adminActivitySchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      // Ticket actions
      'ticket_created',
      'ticket_closed',
      'ticket_deleted',
      'ticket_message_sent',
      
      // User actions
      'user_created',
      'user_updated',
      'user_deleted',
      'user_role_changed',
      'user_status_changed',
      'user_data_viewed',
      'user_access_enabled',
      'user_access_disabled',
      
      // Admin actions
      'admin_promoted',
      'admin_demoted',
      'admin_activated',
      'admin_deactivated',
      'admin_access_enabled',
      'admin_access_disabled',
      
      // Product actions
      'product_created',
      'product_updated',
      'product_deleted',
      
      // Subscription actions
      'subscription_created',
      'subscription_cancelled',
      'subscription_modified',
      
      // Payment actions
      'payment_refunded',
      'payment_adjusted',
      
      // System actions
      'settings_updated',
      'system_maintenance'
    ]
  },
  description: {
    type: String,
    required: true
  },
  targetType: {
    type: String,
    enum: ['user', 'ticket', 'product', 'subscription', 'payment', 'admin', 'system'],
    required: true
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  targetName: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient querying
adminActivitySchema.index({ createdAt: -1 });
adminActivitySchema.index({ action: 1, createdAt: -1 });

// Static method to log activity
adminActivitySchema.statics.log = async function(data) {
  try {
    const activity = new this({
      adminId: data.adminId,
      action: data.action,
      description: data.description,
      targetType: data.targetType,
      targetId: data.targetId,
      targetName: data.targetName,
      metadata: data.metadata || {},
      ipAddress: data.ipAddress,
      userAgent: data.userAgent
    });
    
    await activity.save();
    return activity;
  } catch (error) {
    console.error('Error logging admin activity:', error);
    return null;
  }
};

// Static method to get recent activity
adminActivitySchema.statics.getRecent = async function(options = {}) {
  const { limit = 10, adminId = null, action = null, targetType = null } = options;
  
  const query = {};
  if (adminId) query.adminId = adminId;
  if (action) query.action = action;
  if (targetType) query.targetType = targetType;
  
  const activities = await this.find(query)
    .populate('adminId', 'email displayName')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  
  return activities;
};

// Format activity for display
adminActivitySchema.methods.toDisplayFormat = function() {
  const timeAgo = this.getTimeAgo();
  
  return {
    id: this._id,
    time: timeAgo,
    action: this.description,
    actor: this.adminId?.displayName || this.adminId?.email || 'Unknown Admin',
    status: this.getStatusFromAction(),
    targetType: this.targetType,
    targetId: this.targetId,
    targetName: this.targetName,
    createdAt: this.createdAt
  };
};

// Get time ago string
adminActivitySchema.methods.getTimeAgo = function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return this.createdAt.toLocaleDateString();
};

// Get status based on action type
adminActivitySchema.methods.getStatusFromAction = function() {
  const actionStatusMap = {
    'ticket_created': 'info',
    'ticket_closed': 'success',
    'ticket_deleted': 'warning',
    'ticket_message_sent': 'info',
    'user_created': 'success',
    'user_updated': 'info',
    'user_deleted': 'warning',
    'user_role_changed': 'info',
    'user_status_changed': 'info',
    'user_data_viewed': 'info',
    'user_access_enabled': 'success',
    'user_access_disabled': 'warning',
    'admin_promoted': 'success',
    'admin_demoted': 'warning',
    'admin_activated': 'success',
    'admin_deactivated': 'warning',
    'admin_access_enabled': 'success',
    'admin_access_disabled': 'warning',
    'product_created': 'success',
    'product_updated': 'info',
    'product_deleted': 'warning',
    'subscription_created': 'success',
    'subscription_cancelled': 'warning',
    'subscription_modified': 'info',
    'payment_refunded': 'warning',
    'payment_adjusted': 'info',
    'settings_updated': 'info',
    'system_maintenance': 'warning'
  };
  
  return actionStatusMap[this.action] || 'info';
};

const AdminActivity = mongoose.model('AdminActivity', adminActivitySchema);

module.exports = AdminActivity;
