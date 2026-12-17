const mongoose = require('mongoose');

const usageTrackingSchema = new mongoose.Schema({
  // Tracking identification
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductSubscription',
    required: true
  },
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
  
  // Usage event details
  eventType: {
    type: String,
    required: true,
    maxlength: 50
  },
  eventData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Metrics affected by this event
  metrics: [{
    name: { type: String, required: true },
    value: { type: Number, required: true },
    unit: { type: String, required: true },
    operation: { type: String, enum: ['increment', 'decrement', 'set'], default: 'increment' }
  }],
  
  // Request context
  context: {
    ipAddress: { type: String },
    userAgent: { type: String },
    apiEndpoint: { type: String },
    requestId: { type: String },
    sessionId: { type: String }
  },
  
  // Billing period association
  billingPeriod: {
    start: { type: Date, required: true },
    end: { type: Date, required: true }
  },
  
  // Processing status
  processed: {
    type: Boolean,
    default: false
  },
  processedAt: {
    type: Date
  },
  
  // Timestamp
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for performance
usageTrackingSchema.index({ subscriptionId: 1, timestamp: -1 });
usageTrackingSchema.index({ userId: 1, timestamp: -1 });
usageTrackingSchema.index({ productId: 1, timestamp: -1 });
usageTrackingSchema.index({ eventType: 1, timestamp: -1 });
usageTrackingSchema.index({ 'billingPeriod.start': 1, 'billingPeriod.end': 1 });
usageTrackingSchema.index({ processed: 1, timestamp: 1 });

// Static method to track usage
usageTrackingSchema.statics.trackUsage = async function(subscriptionId, eventType, metrics, context = {}) {
  const subscription = await mongoose.model('ProductSubscription').findById(subscriptionId);
  if (!subscription) {
    throw new Error('Subscription not found');
  }
  
  const usage = new this({
    subscriptionId,
    userId: subscription.userId,
    productId: subscription.productId,
    eventType,
    metrics,
    context,
    billingPeriod: {
      start: subscription.usage.currentPeriodStart,
      end: subscription.usage.currentPeriodEnd
    }
  });
  
  await usage.save();
  
  // Update subscription usage metrics
  for (const metric of metrics) {
    subscription.updateUsage(metric.name, 
      subscription.getCurrentUsage(metric.name) + metric.value, 
      metric.unit
    );
  }
  
  await subscription.save();
  return usage;
};

// Static method to get usage summary for a period
usageTrackingSchema.statics.getUsageSummary = function(subscriptionId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        subscriptionId: new mongoose.Types.ObjectId(subscriptionId),
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    { $unwind: '$metrics' },
    {
      $group: {
        _id: '$metrics.name',
        totalValue: { $sum: '$metrics.value' },
        count: { $sum: 1 },
        unit: { $first: '$metrics.unit' }
      }
    }
  ]);
};

module.exports = mongoose.model('UsageTracking', usageTrackingSchema);
