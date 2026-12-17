const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema({
  // User data limits
  displayNameMaxLength: {
    type: Number,
    default: 50,
    min: 10,
    max: 100
  },
  emailMaxLength: {
    type: Number,
    default: 254,
    min: 50,
    max: 320
  },
  
  // Additional system settings that owners might want to configure
  maxLoginAttempts: {
    type: Number,
    default: 5,
    min: 1,
    max: 20
  },
  lockoutDuration: {
    type: Number,
    default: 30, // minutes
    min: 1,
    max: 1440 // 24 hours
  },
  sessionTimeout: {
    type: Number,
    default: 60, // minutes
    min: 5,
    max: 1440 // 24 hours
  },
  logoutCountdown: {
    type: Number,
    default: 5, // seconds
    min: 1,
    max: 30 // seconds
  },
  
  // Audit and logging settings
  enableAuditLogging: {
    type: Boolean,
    default: true
  },
  retentionPeriod: {
    type: Number,
    default: 90, // days
    min: 7,
    max: 365
  },
  
  // Security settings
  enableTwoFactorAuth: {
    type: Boolean,
    default: true
  },
  
  // User registration settings
  enableUserRegistration: {
    type: Boolean,
    default: true
  },
  requireEmailVerification: {
    type: Boolean,
    default: true
  },
  
  // Maintenance mode
  maintenanceMode: {
    type: Boolean,
    default: false
  },
  maintenanceMessage: {
    type: String,
    default: 'The system is currently under maintenance. Please try again later.'
  },
  
  // API rate limiting
  apiRateLimit: {
    type: Number,
    default: 1000, // requests per hour
    min: 100,
    max: 10000
  },
  
  // Backup settings
  backupFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    default: 'daily'
  },
  
  // Support Ticket Settings
  supportEnabled: {
    type: Boolean,
    default: true
  },
  supportMinBalance: {
    type: Number,
    default: 0, // Minimum USD balance to create tickets (0 = no restriction)
    min: 0,
    max: 10000
  },
  supportMaxTicketsPerMonth: {
    type: Number,
    default: 10, // Max tickets per user per month
    min: 1,
    max: 100
  },
  supportTicketRevivalDays: {
    type: Number,
    default: 3, // Days before closed ticket becomes archived
    min: 1,
    max: 30
  },
  supportMaxMessageLength: {
    type: Number,
    default: 2000, // Max characters per message
    min: 100,
    max: 5000
  },
  supportMaxSubjectLength: {
    type: Number,
    default: 200, // Max characters for ticket subject
    min: 20,
    max: 500
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt before saving
systemSettingsSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Ensure only one settings document exists
systemSettingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = new this();
    await settings.save();
  }
  return settings;
};

// Update settings
systemSettingsSchema.statics.updateSettings = async function(updates) {
  let settings = await this.findOne();
  if (!settings) {
    settings = new this(updates);
  } else {
    Object.assign(settings, updates);
  }
  await settings.save();
  return settings;
};

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
