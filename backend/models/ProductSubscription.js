const mongoose = require('mongoose');

const productSubscriptionSchema = new mongoose.Schema({
  // Subscription identification
  subscriptionId: {
    type: String,
    required: true,
    unique: true,
    default: () => `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  },
  
  // User and product association
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductPlan',
    required: true
  },
  
  // Subscription status and lifecycle
  status: {
    type: String,
    enum: ['active', 'cancelled', 'expired', 'suspended', 'pending', 'trial'],
    default: 'pending'
  },
  
  // Billing and payment information
  billing: {
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD', uppercase: true },
    billingCycle: { type: String, enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'one_time'], required: true },
    
    // Payment method
    paymentMethod: {
      type: { type: String, enum: ['credit_card', 'paypal', 'bank_transfer', 'crypto', 'manual'] },
      details: {
        last4: String,
        brand: String,
        expiryMonth: Number,
        expiryYear: Number,
        paypalEmail: String,
        cryptoAddress: String
      }
    },
    
    // Billing dates
    nextBillingDate: { type: Date },
    lastBillingDate: { type: Date },
    billingDayOfMonth: { type: Number, min: 1, max: 31 }
  },
  
  // Subscription period
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  
  // Trial information
  trial: {
    isTrialPeriod: { type: Boolean, default: false },
    trialStartDate: { type: Date },
    trialEndDate: { type: Date },
    trialDays: { type: Number, min: 0 }
  },
  
  // Usage tracking
  usage: {
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: { type: Date },
    
    // Usage metrics for the current period
    metrics: [{
      name: { type: String, required: true }, // e.g., 'api_calls', 'storage_used'
      value: { type: Number, default: 0 },
      limit: { type: Number }, // -1 for unlimited
      unit: { type: String, required: true },
      lastUpdated: { type: Date, default: Date.now }
    }],
    
    // Usage history
    history: [{
      period: {
        start: { type: Date, required: true },
        end: { type: Date, required: true }
      },
      metrics: [{
        name: String,
        value: Number,
        unit: String
      }],
      createdAt: { type: Date, default: Date.now }
    }]
  },
  
  // Access tokens and authentication
  access: {
    tokens: [{
      token: { type: String, required: true },
      type: { type: String, enum: ['api_key', 'jwt', 'oauth'], default: 'api_key' },
      expiresAt: { type: Date },
      lastUsed: { type: Date },
      isActive: { type: Boolean, default: true },
      permissions: [{ type: String }],
      createdAt: { type: Date, default: Date.now }
    }],
    
    // IP restrictions
    allowedIPs: [{ type: String }],
    
    // Session management
    maxSessions: { type: Number, default: 1 },
    activeSessions: [{
      sessionId: String,
      ipAddress: String,
      userAgent: String,
      startedAt: { type: Date, default: Date.now },
      lastActivity: { type: Date, default: Date.now }
    }]
  },
  
  // Subscription modifications
  modifications: [{
    type: { type: String, enum: ['upgrade', 'downgrade', 'pause', 'resume', 'cancel'], required: true },
    fromPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductPlan' },
    toPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductPlan' },
    effectiveDate: { type: Date, required: true },
    reason: { type: String, maxlength: 500 },
    prorationAmount: { type: Number, default: 0 },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Cancellation information
  cancellation: {
    cancelledAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, maxlength: 500 },
    cancelAtPeriodEnd: { type: Boolean, default: true },
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String }
  },
  
  // Renewal and retention
  renewal: {
    autoRenew: { type: Boolean, default: true },
    renewalAttempts: { type: Number, default: 0 },
    lastRenewalAttempt: { type: Date },
    renewalFailureReason: { type: String },
    
    // Retention offers
    retentionOffers: [{
      offerType: { type: String, enum: ['discount', 'free_period', 'upgrade'] },
      value: { type: Number },
      description: { type: String },
      validUntil: { type: Date },
      used: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    }]
  },
  
  // Integration and webhook data
  integration: {
    externalSubscriptionId: { type: String }, // ID from payment processor
    webhookEvents: [{
      event: { type: String, required: true },
      data: { type: mongoose.Schema.Types.Mixed },
      processedAt: { type: Date, default: Date.now },
      success: { type: Boolean, default: true },
      error: { type: String }
    }],
    
    // Custom integration fields
    customFields: [{
      key: { type: String, required: true },
      value: { type: mongoose.Schema.Types.Mixed },
      type: { type: String, enum: ['string', 'number', 'boolean', 'date'] }
    }]
  },
  
  // Notes and communication
  notes: [{
    content: { type: String, required: true, maxlength: 1000 },
    type: { type: String, enum: ['internal', 'customer_facing'], default: 'internal' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Audit fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for performance
productSubscriptionSchema.index({ userId: 1, status: 1 });
productSubscriptionSchema.index({ productId: 1, status: 1 });
productSubscriptionSchema.index({ subscriptionId: 1 });
productSubscriptionSchema.index({ status: 1, 'billing.nextBillingDate': 1 });
productSubscriptionSchema.index({ 'trial.trialEndDate': 1, status: 1 });
productSubscriptionSchema.index({ endDate: 1, status: 1 });

// Update updatedAt before saving
productSubscriptionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for days remaining
productSubscriptionSchema.virtual('daysRemaining').get(function() {
  if (!this.endDate) return null;
  const now = new Date();
  const diffTime = this.endDate - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for trial days remaining
productSubscriptionSchema.virtual('trialDaysRemaining').get(function() {
  if (!this.trial.isTrialPeriod || !this.trial.trialEndDate) return 0;
  const now = new Date();
  const diffTime = this.trial.trialEndDate - now;
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
});

// Method to check if subscription is active
productSubscriptionSchema.methods.isActive = function() {
  return ['active', 'trial'].includes(this.status) && 
         (!this.endDate || this.endDate > new Date());
};

// Method to check if in trial period
productSubscriptionSchema.methods.isInTrial = function() {
  return this.trial.isTrialPeriod && 
         this.trial.trialEndDate && 
         this.trial.trialEndDate > new Date();
};

// Method to get current usage for a metric
productSubscriptionSchema.methods.getCurrentUsage = function(metricName) {
  const metric = this.usage.metrics.find(m => m.name === metricName);
  return metric ? metric.value : 0;
};

// Method to update usage
productSubscriptionSchema.methods.updateUsage = function(metricName, value, unit) {
  const metric = this.usage.metrics.find(m => m.name === metricName);
  if (metric) {
    metric.value = value;
    metric.lastUpdated = new Date();
  } else {
    this.usage.metrics.push({
      name: metricName,
      value: value,
      unit: unit,
      lastUpdated: new Date()
    });
  }
};

// Method to check if usage limit exceeded
productSubscriptionSchema.methods.isUsageLimitExceeded = function(metricName) {
  const metric = this.usage.metrics.find(m => m.name === metricName);
  if (!metric || metric.limit === -1) return false; // No limit or unlimited
  return metric.value >= metric.limit;
};

// Method to get active access token
productSubscriptionSchema.methods.getActiveToken = function(tokenType = 'api_key') {
  return this.access.tokens.find(token => 
    token.isActive && 
    token.type === tokenType && 
    (!token.expiresAt || token.expiresAt > new Date())
  );
};

// Method to generate new access token
productSubscriptionSchema.methods.generateAccessToken = function(tokenType = 'api_key', expirationDays = 30) {
  const token = {
    token: `${tokenType}_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`,
    type: tokenType,
    expiresAt: expirationDays > 0 ? new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000) : null,
    isActive: true,
    createdAt: new Date()
  };
  
  this.access.tokens.push(token);
  return token.token;
};

// Method to cancel subscription
productSubscriptionSchema.methods.cancel = function(reason, cancelAtPeriodEnd = true, cancelledBy = null) {
  this.status = cancelAtPeriodEnd ? 'active' : 'cancelled';
  this.cancellation = {
    cancelledAt: new Date(),
    cancelledBy: cancelledBy,
    reason: reason,
    cancelAtPeriodEnd: cancelAtPeriodEnd
  };
  
  if (!cancelAtPeriodEnd) {
    this.endDate = new Date();
  }
};

// Static method to find expiring subscriptions
productSubscriptionSchema.statics.findExpiring = function(days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    status: { $in: ['active', 'trial'] },
    endDate: { $lte: futureDate, $gte: new Date() }
  });
};

// Static method to find subscriptions needing renewal
productSubscriptionSchema.statics.findNeedingRenewal = function() {
  return this.find({
    status: 'active',
    'renewal.autoRenew': true,
    'billing.nextBillingDate': { $lte: new Date() }
  });
};

module.exports = mongoose.model('ProductSubscription', productSubscriptionSchema);
