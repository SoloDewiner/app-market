const mongoose = require('mongoose');

const loginActivitySchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Login attempt details
  success: {
    type: Boolean,
    required: true,
    default: true
  },
  
  // Failure reason (if applicable)
  failureReason: {
    type: String,
    enum: ['invalid_password', 'invalid_2fa', 'account_disabled', 'account_not_found', null],
    default: null
  },
  
  // IP address
  ipAddress: {
    type: String,
    required: true
  },
  
  // User agent string
  userAgent: {
    type: String,
    default: null
  },
  
  // Parsed browser info
  browser: {
    name: { type: String, default: 'Unknown' },
    version: { type: String, default: '' }
  },
  
  // Parsed OS info
  os: {
    name: { type: String, default: 'Unknown' },
    version: { type: String, default: '' }
  },
  
  // Device type
  deviceType: {
    type: String,
    enum: ['desktop', 'mobile', 'tablet', 'unknown'],
    default: 'unknown'
  },
  
  // Location info (from IP geolocation)
  location: {
    country: { type: String, default: 'Unknown' },
    countryCode: { type: String, default: '' },
    city: { type: String, default: '' },
    region: { type: String, default: '' }
  },
  
  // Timestamp
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for efficient querying
loginActivitySchema.index({ userId: 1, timestamp: -1 });
loginActivitySchema.index({ userId: 1, success: 1 });
loginActivitySchema.index({ timestamp: -1 });

// Static method to get recent login activity for a user
loginActivitySchema.statics.getRecentActivity = async function(userId, limit = 10) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

// Static method to get login statistics for a user
loginActivitySchema.statics.getUserStats = async function(userId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const stats = await this.aggregate([
    { 
      $match: { 
        userId: new mongoose.Types.ObjectId(userId),
        timestamp: { $gte: thirtyDaysAgo }
      } 
    },
    {
      $group: {
        _id: '$success',
        count: { $sum: 1 }
      }
    }
  ]);
  
  const result = {
    totalLogins: 0,
    successfulLogins: 0,
    failedLogins: 0
  };
  
  stats.forEach(stat => {
    if (stat._id === true) {
      result.successfulLogins = stat.count;
    } else {
      result.failedLogins = stat.count;
    }
    result.totalLogins += stat.count;
  });
  
  return result;
};

// Static method to clean up old records (keep last 100 per user or last 90 days)
loginActivitySchema.statics.cleanupOldRecords = async function(userId = null) {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  
  const query = { timestamp: { $lt: ninetyDaysAgo } };
  if (userId) {
    query.userId = userId;
  }
  
  const result = await this.deleteMany(query);
  return result.deletedCount;
};

module.exports = mongoose.model('LoginActivity', loginActivitySchema);
