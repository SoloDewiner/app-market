const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  // Basic product information
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9-]+$/, // Underscores are not allowed
    maxlength: 50
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  icon: {
    type: String,
    trim: true,
    default: null // URL to product icon
  },
  
  // Product type and delivery configuration
  productType: {
    type: String,
    enum: ['application', 'service', 'physical', 'digital_content', 'api_access', 'website_subscription'],
    required: false
  },
  
  // Delivery configuration (extensible for different product types)
  deliveryConfig: {
    // For applications
    downloadUrl: { type: String, trim: true },
    version: { type: String, trim: true },
    platform: { type: [String], enum: ['windows', 'mac', 'linux', 'ios', 'android', 'web'] },
    
    // For services/API access
    apiEndpoint: { type: String, trim: true },
    webhookUrl: { type: String, trim: true },
    redirectUrl: { type: String, trim: true },
    
    // For physical products
    shippingRequired: { type: Boolean, default: false },
    weight: { type: Number }, // in grams
    dimensions: {
      length: { type: Number },
      width: { type: Number },
      height: { type: Number }
    },
    
    // For digital content
    contentUrl: { type: String, trim: true },
    contentType: { type: String, enum: ['video', 'audio', 'document', 'software', 'course'] },
    
    // Custom fields for extensibility
    customFields: [{
      key: { type: String, required: true },
      value: { type: mongoose.Schema.Types.Mixed },
      type: { type: String, enum: ['string', 'number', 'boolean', 'date', 'url'] }
    }]
  },
  
  // Product status and visibility
  status: {
    type: String,
    enum: ['active', 'inactive', 'draft', 'archived'],
    default: 'draft'
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  
  // Categorization
  category: {
    type: String,
    trim: true,
    maxlength: 50
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 30
  }],
  
  // Pricing and subscription model
  pricingModel: {
    type: String,
    enum: ['subscription', 'one_time', 'usage_based', 'freemium'],
    required: false
  },
  
  // Usage limits and tracking
  usageLimits: {
    enabled: { type: Boolean, default: false },
    resetPeriod: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'] },
    limits: [{
      name: { type: String, required: true }, // e.g., 'api_calls', 'downloads', 'storage_gb'
      value: { type: Number, required: true },
      unit: { type: String, required: true } // e.g., 'requests', 'gb', 'users'
    }]
  },
  
  // Integration settings
  integrationSettings: {
    authenticationMethod: {
      type: String,
      enum: ['token', 'oauth', 'api_key', 'webhook', 'redirect'],
      default: 'token'
    },
    tokenExpirationDays: { type: Number, default: 30 },
    allowMultipleSessions: { type: Boolean, default: true },
    ipWhitelist: [{ type: String }],
    
    // Webhook configuration
    webhooks: [{
      event: { type: String, required: true }, // e.g., 'subscription_created', 'usage_limit_reached'
      url: { type: String, required: true },
      secret: { type: String },
      active: { type: Boolean, default: true }
    }]
  },
  
  // SEO and marketing
  seoSettings: {
    metaTitle: { type: String, maxlength: 60 },
    metaDescription: { type: String, maxlength: 160 },
    keywords: [{ type: String, maxlength: 50 }]
  },
  
  // Analytics and tracking
  analytics: {
    totalSubscriptions: { type: Number, default: 0 },
    activeSubscriptions: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    lastUsageUpdate: { type: Date, default: Date.now }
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

// Indexes for performance
productSchema.index({ username: 1 });
productSchema.index({ status: 1, isPublic: 1 });
productSchema.index({ productType: 1 });
productSchema.index({ category: 1 });
productSchema.index({ createdAt: -1 });

// Update updatedAt before saving
productSchema.pre('save', async function(next) {
  this.updatedAt = Date.now();

  if (this.isModified('username') || this.isNew) {
    let baseUsername = this.username
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    let finalUsername = baseUsername;
    let count = 1;

    // Check for uniqueness and append a number if necessary
    while (await mongoose.models.Product.findOne({ username: finalUsername, _id: { $ne: this._id } })) {
      finalUsername = `${baseUsername}-${count}`;
      count++;
    }
    this.username = finalUsername;
  }

  next();
});

// Virtual for public URL
productSchema.virtual('publicUrl').get(function() {
  return `/products/${this.username}`;
});

// Method to check if product supports usage tracking
productSchema.methods.supportsUsageTracking = function() {
  return this.usageLimits.enabled && this.usageLimits.limits.length > 0;
};

// Method to get active webhooks for an event
productSchema.methods.getActiveWebhooks = function(event) {
  return this.integrationSettings.webhooks.filter(webhook => 
    webhook.active && webhook.event === event
  );
};

// Static method to find by username
productSchema.statics.findByUsername = function(username) {
  return this.findOne({ username: username.toLowerCase() });
};

module.exports = mongoose.model('Product', productSchema);
