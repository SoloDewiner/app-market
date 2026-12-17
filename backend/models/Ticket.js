const mongoose = require('mongoose');

// Ticket status enum
const TICKET_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  ARCHIVED: 'archived'
};

// Ticket priority enum
const TICKET_PRIORITY = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent'
};

// Ticket category enum
const TICKET_CATEGORY = {
  TECHNICAL: 'technical',
  FINANCIAL: 'financial',
  SERVICES: 'services',
  ADMINISTRATION: 'administration',
  OTHER: 'other'
};

const ticketSchema = new mongoose.Schema({
  // User who created/owns the ticket
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Ticket subject/title
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  
  // Current status
  status: {
    type: String,
    enum: Object.values(TICKET_STATUS),
    default: TICKET_STATUS.OPEN,
    index: true
  },
  
  // Priority level
  priority: {
    type: String,
    enum: Object.values(TICKET_PRIORITY),
    default: TICKET_PRIORITY.NORMAL
  },
  
  // Category/Department
  category: {
    type: String,
    enum: Object.values(TICKET_CATEGORY),
    default: TICKET_CATEGORY.OTHER,
    index: true
  },
  
  // Admin/Owner who last handled the ticket
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Admin who created the ticket (for tickets created by admin for users)
  createdByAdminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Private admin ticket (only visible to owner and the admin who created it)
  isPrivateAdminTicket: {
    type: Boolean,
    default: false
  },
  
  // Tagged invoice/subscription for context (support multiple)
  taggedInvoiceIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  }],
  taggedInvoiceNumbers: [{
    type: String
  }],
  taggedSubscriptionIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription'
  }],
  taggedProductNames: [{
    type: String
  }],
  // Legacy single fields for backward compatibility
  taggedInvoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    default: null
  },
  taggedInvoiceNumber: {
    type: String,
    default: null
  },
  taggedSubscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    default: null
  },
  taggedProductName: {
    type: String,
    default: null
  },
  
  // Count of unread messages for the user
  unreadCountUser: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Count of unread messages for admins
  unreadCountAdmin: {
    type: Number,
    default: 1, // New ticket starts with 1 unread for admin
    min: 0
  },
  
  // Last message preview for list display
  lastMessagePreview: {
    type: String,
    default: '',
    maxlength: 100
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
  },
  closedAt: {
    type: Date,
    default: null
  },
  archivedAt: {
    type: Date,
    default: null
  },
  lastMessageAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Compound indexes for efficient querying
ticketSchema.index({ userId: 1, status: 1 });
ticketSchema.index({ userId: 1, createdAt: -1 });
ticketSchema.index({ status: 1, lastMessageAt: -1 });
ticketSchema.index({ closedAt: 1, status: 1 }); // For auto-archive processing

// Update updatedAt before saving
ticketSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

/**
 * Process ticket status based on revival period
 * Called before returning ticket data to ensure status is current
 */
ticketSchema.methods.processStatus = async function(revivalDays = 3) {
  if (this.status === TICKET_STATUS.CLOSED && this.closedAt) {
    const now = new Date();
    const closedDate = new Date(this.closedAt);
    const daysSinceClosed = (now - closedDate) / (1000 * 60 * 60 * 24);
    
    if (daysSinceClosed >= revivalDays) {
      this.status = TICKET_STATUS.ARCHIVED;
      this.archivedAt = now;
      await this.save();
    }
  }
  return this;
};

/**
 * Check if ticket can receive new messages
 */
ticketSchema.methods.canReceiveMessages = function() {
  return this.status !== TICKET_STATUS.ARCHIVED;
};

/**
 * Revive a closed ticket (when new message is sent during revival period)
 */
ticketSchema.methods.revive = async function() {
  if (this.status === TICKET_STATUS.CLOSED) {
    this.status = TICKET_STATUS.OPEN;
    this.closedAt = null;
    await this.save();
    return true;
  }
  return false;
};

/**
 * Close the ticket
 */
ticketSchema.methods.closeTicket = async function() {
  if (this.status === TICKET_STATUS.OPEN) {
    this.status = TICKET_STATUS.CLOSED;
    this.closedAt = new Date();
    await this.save();
    return true;
  }
  return false;
};

/**
 * Get tickets for a user with pagination
 */
ticketSchema.statics.getForUser = async function(userId, options = {}) {
  const { 
    page = 1, 
    limit = 20, 
    status = null,
    sortBy = 'lastMessageAt',
    sortOrder = -1 
  } = options;
  
  const skip = (page - 1) * limit;
  const query = { userId };
  
  if (status && Object.values(TICKET_STATUS).includes(status)) {
    query.status = status;
  }
  
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder;
  
  const [tickets, total] = await Promise.all([
    this.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(query)
  ]);
  
  return {
    tickets,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  };
};

/**
 * Get all tickets for admin view with pagination
 * Handles private admin tickets visibility:
 * - Owner sees all tickets
 * - Admins only see: non-private tickets + their own private tickets
 */
ticketSchema.statics.getAllForAdmin = async function(options = {}) {
  const { 
    page = 1, 
    limit = 20, 
    status = null,
    category = null,
    userId = null,
    sortBy = 'lastMessageAt',
    sortOrder = -1,
    search = '',
    requestingUser = null // The admin/owner making the request
  } = options;
  
  const skip = (page - 1) * limit;
  const query = {};
  
  // Handle private admin ticket visibility
  if (requestingUser) {
    const isOwner = requestingUser.roles && requestingUser.roles.includes('owner');
    if (!isOwner) {
      // Non-owner admins can only see:
      // 1. Non-private tickets
      // 2. Their own private tickets (where they are the userId)
      query.$or = [
        { isPrivateAdminTicket: { $ne: true } },
        { isPrivateAdminTicket: true, userId: requestingUser._id }
      ];
    }
    // Owner sees all tickets (no filter needed)
  }
  
  if (status && Object.values(TICKET_STATUS).includes(status)) {
    query.status = status;
  }
  
  if (category && Object.values(TICKET_CATEGORY).includes(category)) {
    query.category = category;
  }
  
  if (userId) {
    query.userId = userId;
  }
  
  if (search) {
    query.subject = { $regex: search, $options: 'i' };
  }
  
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder;
  
  const [tickets, total] = await Promise.all([
    this.find(query)
      .populate('userId', 'email displayName roles')
      .populate('assignedTo', 'email displayName')
      .populate('createdByAdminId', 'email displayName')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(query)
  ]);
  
  return {
    tickets,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  };
};

/**
 * Count tickets created by user this month
 */
ticketSchema.statics.countUserTicketsThisMonth = async function(userId) {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  
  return this.countDocuments({
    userId,
    createdAt: { $gte: startOfMonth }
  });
};

/**
 * Get total unread count for user (across all their tickets)
 */
ticketSchema.statics.getUnreadCountForUser = async function(userId) {
  const result = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: null, total: { $sum: '$unreadCountUser' } } }
  ]);
  return result.length > 0 ? result[0].total : 0;
};

/**
 * Get total unread count for admins (across all tickets)
 */
ticketSchema.statics.getUnreadCountForAdmin = async function() {
  const result = await this.aggregate([
    { $group: { _id: null, total: { $sum: '$unreadCountAdmin' } } }
  ]);
  return result.length > 0 ? result[0].total : 0;
};

/**
 * Process all closed tickets and archive if past revival period
 */
ticketSchema.statics.processAutoArchive = async function(revivalDays = 3) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - revivalDays);
  
  const result = await this.updateMany(
    {
      status: TICKET_STATUS.CLOSED,
      closedAt: { $lte: cutoffDate }
    },
    {
      $set: {
        status: TICKET_STATUS.ARCHIVED,
        archivedAt: new Date()
      }
    }
  );
  
  return result.modifiedCount;
};

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = Ticket;
module.exports.TICKET_STATUS = TICKET_STATUS;
module.exports.TICKET_PRIORITY = TICKET_PRIORITY;
module.exports.TICKET_CATEGORY = TICKET_CATEGORY;
