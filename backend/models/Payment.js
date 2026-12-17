const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Transaction details
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Plisio transaction ID
  plisioTxnId: {
    type: String,
    required: false,
    index: true
  },
  
  // Invoice URL from Plisio
  invoiceUrl: {
    type: String,
    required: false
  },
  
  // Payment type: 
  // - 'payment': user adding funds (increases balance)
  // - 'refund': refund to user (increases balance)
  // - 'gift': gift/giveaway to user (increases balance)
  // - 'subscription': subscription purchase (decreases balance)
  type: {
    type: String,
    enum: ['payment', 'refund', 'gift', 'subscription'],
    default: 'payment',
    required: true,
    index: true
  },
  
  // Payment status
  status: {
    type: String,
    enum: ['new', 'pending', 'pending_internal', 'completed', 'expired', 'error', 'cancelled', 'mismatch'],
    default: 'new',
    required: true,
    index: true
  },
  
  // Amount details
  sourceAmount: {
    type: Number,
    required: true,
    min: 0
  },
  
  sourceCurrency: {
    type: String,
    default: 'USD',
    required: true
  },
  
  // Crypto details
  cryptoAmount: {
    type: Number,
    required: false,
    min: 0,
    default: 0
  },
  
  cryptoCurrency: {
    type: String,
    required: false,
    default: 'BTC'
  },
  
  // Fee details
  feeAmount: {
    type: Number,
    required: true,
    min: 0
  },
  
  feePercentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  
  // Total amount to be paid (sourceAmount + feeAmount)
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Invoice commission from Plisio
  invoiceCommission: {
    type: String,
    default: '0'
  },
  
  // Invoice sum from Plisio
  invoiceSum: {
    type: String,
    default: '0'
  },
  
  // Invoice total sum from Plisio
  invoiceTotalSum: {
    type: String,
    default: '0'
  },
  
  // Payment method
  method: {
    type: String,
    default: 'Cryptocurrency',
    required: true
  },
  
  // Description
  description: {
    type: String,
    required: true
  },
  
  // Order number
  orderNumber: {
    type: String,
    required: true,
    index: true
  },
  
  // Wallet hash for crypto payment
  walletHash: {
    type: String,
    default: null
  },
  
  // QR code for payment
  qrCode: {
    type: String,
    default: null
  },
  
  // Confirmation details
  confirmations: {
    type: Number,
    default: 0
  },
  
  expectedConfirmations: {
    type: Number,
    default: 1
  },
  
  // Transaction URLs (blockchain explorer)
  txUrls: {
    type: [String],
    default: []
  },
  
  // Source rate at time of creation
  sourceRate: {
    type: String,
    default: null
  },
  
  // Verify hash for webhook validation
  verifyHash: {
    type: String,
    default: null
  },
  
  // Expiration date
  expireAt: {
    type: Date,
    required: true,
    index: true
  },
  
  // Completion date
  completedAt: {
    type: Date,
    default: null
  },
  
  // Additional data from Plisio callbacks
  callbackData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Admin notes (for refunds, gifts, etc.)
  adminNotes: {
    type: String,
    default: null
  },
  
  // Created by (for refunds/gifts initiated by admin)
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for efficient querying
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ userId: 1, status: 1 });
paymentSchema.index({ userId: 1, type: 1 });
paymentSchema.index({ status: 1, expireAt: 1 });
paymentSchema.index({ createdAt: -1 });

// Update updatedAt before saving
paymentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for checking if invoice is expired
paymentSchema.virtual('isExpired').get(function() {
  return this.expireAt && new Date() > this.expireAt && this.status === 'new';
});

// Method to check if payment can be cancelled
paymentSchema.methods.canBeCancelled = function() {
  return ['new', 'pending'].includes(this.status);
};

// Method to get display status
paymentSchema.methods.getDisplayStatus = function() {
  if (this.isExpired && this.status !== 'expired') {
    return 'expired';
  }
  return this.status;
};

// Static method to get pending invoices count for a user
paymentSchema.statics.getPendingCount = async function(userId) {
  return this.countDocuments({
    userId,
    type: 'payment',
    status: { $in: ['new', 'pending', 'pending_internal'] }
  });
};

// Static method to expire old invoices
paymentSchema.statics.expireOldInvoices = async function(userId = null) {
  try {
    const now = new Date();
    console.log(`[DEBUG] expireOldInvoices - Current time: ${now.toISOString()}`);
    
    // Build query to find expired invoices
    const query = {
      status: { $in: ['new', 'pending', 'pending_internal'] },
      expireAt: { $lt: now }
    };
    
    // If userId is provided, only expire invoices for that user
    // Convert to ObjectId if it's a string to ensure proper matching
    if (userId) {
      query.userId = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
      console.log(`[DEBUG] expireOldInvoices - Querying for user: ${userId}`);
    }
    
    // First, let's see what invoices match our query
    const invoicesToExpire = await this.find(query);
    console.log(`[DEBUG] Found ${invoicesToExpire.length} invoices to expire`);
    invoicesToExpire.forEach(inv => {
      console.log(`[DEBUG] Invoice ${inv._id}: status=${inv.status}, expireAt=${inv.expireAt?.toISOString()}`);
    });
    
    // Update expired invoices
    const result = await this.updateMany(
      query,
      {
        $set: { status: 'expired' }
      }
    );
    
    console.log(`[DEBUG] Updated ${result.modifiedCount} invoices to expired status`);
    return result.modifiedCount;
  } catch (error) {
    console.error('Error expiring old invoices:', error);
    return 0;
  }
};

// Static method to get user statistics
paymentSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$sourceAmount' }
      }
    }
  ]);
  
  const result = {
    totalTransactions: 0,
    completedCount: 0,
    completedAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
    expiredCount: 0,
    failedCount: 0
  };
  
  stats.forEach(stat => {
    result.totalTransactions += stat.count;
    
    if (stat._id === 'completed') {
      result.completedCount = stat.count;
      result.completedAmount = stat.totalAmount;
    } else if (['new', 'pending', 'pending_internal'].includes(stat._id)) {
      result.pendingCount += stat.count;
      result.pendingAmount += stat.totalAmount;
    } else if (stat._id === 'expired') {
      result.expiredCount = stat.count;
    } else if (['error', 'cancelled'].includes(stat._id)) {
      result.failedCount += stat.count;
    }
  });
  
  return result;
};

module.exports = mongoose.model('Payment', paymentSchema);
