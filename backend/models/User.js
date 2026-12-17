const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    trim: true
  },
  // Preferred predefined icon key for the user's profile (from an allowed catalog)
  selectedIcon: {
    type: String,
    trim: true,
    default: null
  },
  // Short identifier for predefined profile icon (e.g., 'icon-01')
  selectedIconId: {
    type: String,
    trim: true,
    default: null
  },
  profilePicture: {
    type: String, // URL to the profile picture
    trim: true
  },
  roles: {
    type: [String],
    enum: ['user', 'admin', 'owner'],
    default: ['user']
  },
  twoFactorSecret: {
    type: String,
    default: null
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  tempTwoFactorSecret: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  adminActive: {
    type: Boolean,
    default: true
  },
  // DEPRECATED: Balance is now calculated from payments
  // This field is kept for backward compatibility but should not be used
  balanceUSD: {
    type: Number,
    default: 0,
    min: 0
  },
  lastLogin: {
    type: Date,
    default: null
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

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  
  try {
    // Hash the password with bcrypt
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Update updatedAt before saving
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Method to check if user has a specific role
userSchema.methods.hasRole = function(role) {
  return this.roles.includes(role);
};

// Method to check if user has any of the specified roles
userSchema.methods.hasAnyRole = function(roles) {
  return roles.some(role => this.roles.includes(role));
};

// Method to check if user can access admin functionality
userSchema.methods.canAccessAdmin = function() {
  // Owners always have admin access regardless of adminActive status
  if (this.hasRole('owner')) {
    return true;
  }
  // Regular admins need adminActive to be true
  return this.hasRole('admin') && this.adminActive;
};

// Method to check if user can access user functionality  
userSchema.methods.canAccessUser = function() {
  // Owners always have user access regardless of isActive status
  if (this.hasRole('owner')) {
    return true;
  }
  // Regular users need isActive to be true
  return this.isActive;
};

// Method to calculate balance from payments
// Balance = (payments + gifts + refunds) - (subscriptions)
// - Payments, gifts, and refunds INCREASE balance
// - Subscriptions DECREASE balance
userSchema.methods.calculateBalance = async function() {
  const Payment = mongoose.model('Payment');
  
  // Get all completed payments that ADD to balance (payment, gift, refund)
  const creditsResult = await Payment.aggregate([
    {
      $match: {
        userId: this._id,
        status: 'completed',
        type: { $in: ['payment', 'gift', 'refund'] }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: { $ifNull: ['$sourceAmount', '$amount'] } }
      }
    }
  ]);
  
  // Get all completed subscriptions that DEDUCT from balance
  const debitsResult = await Payment.aggregate([
    {
      $match: {
        userId: this._id,
        status: 'completed',
        type: 'subscription'
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: { $ifNull: ['$sourceAmount', '$amount'] } }
      }
    }
  ]);
  
  const totalCredits = creditsResult.length > 0 ? (creditsResult[0].total || 0) : 0;
  const totalDebits = debitsResult.length > 0 ? (debitsResult[0].total || 0) : 0;
  
  return Math.max(0, totalCredits - totalDebits);
};

module.exports = mongoose.model('User', userSchema);
