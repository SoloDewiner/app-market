const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema({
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
      'user_access_enabled',
      'user_access_disabled',
      'admin_access_enabled',
      'admin_access_disabled',
      'user_created',
      'user_deleted',
      'user_updated',
      'admin_created',
      'admin_deleted',
      'admin_updated',
      'product_created',
      'product_updated',
      'product_deleted',
      'system_settings_updated',
      'login',
      'logout',
      'password_changed',
      'role_changed'
    ]
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  targetResourceId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  targetResourceType: {
    type: String,
    enum: ['User', 'Product', 'ProductPlan', 'ProductSubscription', 'Payment', 'SystemSettings']
  },
  description: {
    type: String,
    required: true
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
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
adminLogSchema.index({ adminId: 1, timestamp: -1 });
adminLogSchema.index({ targetUserId: 1, timestamp: -1 });
adminLogSchema.index({ action: 1, timestamp: -1 });

// Static method to create a log entry
adminLogSchema.statics.createLog = async function(logData) {
  try {
    const log = new this(logData);
    await log.save();
    return log;
  } catch (error) {
    console.error('Error creating admin log:', error);
    throw error;
  }
};

// Static method to get logs with pagination
adminLogSchema.statics.getLogs = async function(filters = {}, options = {}) {
  const {
    page = 1,
    limit = 50,
    sortBy = 'timestamp',
    sortOrder = 'desc'
  } = options;

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const query = this.find(filters)
    .populate('adminId', 'displayName email selectedIcon selectedIconUrl')
    .populate('targetUserId', 'displayName email')
    .sort(sort)
    .skip(skip)
    .limit(limit);

  const [logs, total] = await Promise.all([
    query.exec(),
    this.countDocuments(filters)
  ]);

  return {
    logs,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  };
};

const AdminLog = mongoose.model('AdminLog', adminLogSchema);

module.exports = AdminLog;
