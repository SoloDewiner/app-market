const mongoose = require('mongoose');

const productPlanSchema = new mongoose.Schema({
  // Plan identification
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  planId: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9_-]+$/,
    maxlength: 50
  },
  
  // Product association
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  
  // Plan details
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  
  // Pricing configuration
  pricing: {
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      match: /^[A-Z]{3}$/
    },
    billingCycle: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'one_time'],
      required: true
    },
    
    // Trial configuration
    trialEnabled: { type: Boolean, default: false },
    trialDays: { type: Number, min: 0, max: 365 },
    
    // Setup fees
    setupFee: { type: Number, default: 0, min: 0 },
    
    // Discounts
    discounts: [{
      type: { type: String, enum: ['percentage', 'fixed'], required: true },
      value: { type: Number, required: true, min: 0 },
      description: { type: String, maxlength: 100 },
      validFrom: { type: Date },
      validUntil: { type: Date },
      active: { type: Boolean, default: true }
    }]
  },
  
  // Usage limits specific to this plan
  usageLimits: [{
    name: { type: String, required: true }, // e.g., 'api_calls', 'storage_gb', 'users'
    value: { type: Number, required: true, min: 0 }, // -1 for unlimited
    unit: { type: String, required: true },
    resetPeriod: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'] },
    overage: {
      allowed: { type: Boolean, default: false },
      rate: { type: Number, min: 0 }, // cost per unit over limit
      maxOverage: { type: Number, min: 0 } // maximum overage allowed
    }
  }],
  
  // Features included in this plan
  features: [{
    name: { type: String, required: true },
    description: { type: String },
    enabled: { type: Boolean, default: true },
    value: { type: mongoose.Schema.Types.Mixed }, // For feature-specific values
    category: { type: String } // For grouping features
  }],
  
  // Plan restrictions and requirements
  restrictions: {
    maxUsers: { type: Number, min: 1 }, // Maximum users for this plan
    geoRestrictions: [{ type: String }], // Country codes where plan is available
    userTypeRestrictions: [{ type: String, enum: ['individual', 'business', 'enterprise'] }],
    minimumCommitment: { type: Number, min: 1 }, // Minimum billing cycles
    
    // Custom restrictions
    customRestrictions: [{
      key: { type: String, required: true },
      value: { type: mongoose.Schema.Types.Mixed },
      description: { type: String }
    }]
  },
  
  // Plan visibility and availability
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived', 'coming_soon'],
    default: 'active'
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  isRecommended: {
    type: Boolean,
    default: false
  },
  
  // Ordering and display
  displayOrder: {
    type: Number,
    default: 0
  },
  
  // Plan metadata
  metadata: {
    color: { type: String, match: /^#[0-9A-Fa-f]{6}$/ }, // Hex color for UI
    icon: { type: String }, // Icon identifier or URL
    badge: { type: String, maxlength: 20 }, // e.g., "Popular", "Best Value"
    
    // Custom metadata for extensibility
    customFields: [{
      key: { type: String, required: true },
      value: { type: mongoose.Schema.Types.Mixed },
      type: { type: String, enum: ['string', 'number', 'boolean', 'date'] }
    }]
  },
  
  // Analytics
  analytics: {
    totalSubscriptions: { type: Number, default: 0 },
    activeSubscriptions: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 }, // Percentage
    averageLifetimeValue: { type: Number, default: 0 }
  },
  
  // Audit fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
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

// Compound indexes for performance
productPlanSchema.index({ productId: 1, planId: 1 }, { unique: true });
productPlanSchema.index({ productId: 1, status: 1, isPublic: 1 });
productPlanSchema.index({ status: 1, isPublic: 1, displayOrder: 1 });

// Update updatedAt before saving
productPlanSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for monthly equivalent pricing (for comparison)
productPlanSchema.virtual('monthlyEquivalent').get(function() {
  const multipliers = {
    daily: 30,
    weekly: 4.33,
    monthly: 1,
    quarterly: 1/3,
    yearly: 1/12,
    one_time: 0
  };
  
  return this.pricing.amount * (multipliers[this.pricing.billingCycle] || 0);
});

// Method to check if plan has a specific feature
productPlanSchema.methods.hasFeature = function(featureName) {
  return this.features.some(feature => 
    feature.name === featureName && feature.enabled
  );
};

// Method to get feature value
productPlanSchema.methods.getFeatureValue = function(featureName) {
  const feature = this.features.find(f => f.name === featureName && f.enabled);
  return feature ? feature.value : null;
};

// Method to check if plan has usage limit
productPlanSchema.methods.getUsageLimit = function(limitName) {
  return this.usageLimits.find(limit => limit.name === limitName);
};

// Method to calculate effective price after discounts
productPlanSchema.methods.getEffectivePrice = function(date = new Date()) {
  let effectivePrice = this.pricing.amount;
  
  // Apply active discounts
  const activeDiscounts = this.pricing.discounts.filter(discount => {
    if (!discount.active) return false;
    if (discount.validFrom && date < discount.validFrom) return false;
    if (discount.validUntil && date > discount.validUntil) return false;
    return true;
  });
  
  activeDiscounts.forEach(discount => {
    if (discount.type === 'percentage') {
      effectivePrice -= (effectivePrice * discount.value / 100);
    } else if (discount.type === 'fixed') {
      effectivePrice -= discount.value;
    }
  });
  
  return Math.max(0, effectivePrice);
};

// Static method to find plans by product
productPlanSchema.statics.findByProduct = function(productId, includeInactive = false) {
  const query = { productId };
  if (!includeInactive) {
    query.status = 'active';
  }
  return this.find(query).sort({ displayOrder: 1, createdAt: 1 });
};

module.exports = mongoose.model('ProductPlan', productPlanSchema);
