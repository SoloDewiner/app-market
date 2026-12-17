const mongoose = require('mongoose');

// Sender role for styling purposes
const SENDER_ROLE = {
  USER: 'user',
  ADMIN: 'admin',
  OWNER: 'owner',
  SYSTEM: 'system'
};

const ticketMessageSchema = new mongoose.Schema({
  // Reference to parent ticket
  ticketId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ticket',
    required: true,
    index: true
  },
  
  // Sender user (null for system messages)
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Sender role for display styling
  senderRole: {
    type: String,
    enum: Object.values(SENDER_ROLE),
    required: true
  },
  
  // Message content (sanitized before save)
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 5000 // Hard limit, configurable limit checked in controller
  },
  
  // System message flag
  isSystemMessage: {
    type: Boolean,
    default: false
  },
  
  // Read status tracking
  readByUser: {
    type: Boolean,
    default: false
  },
  readByAdmin: {
    type: Boolean,
    default: false
  },
  
  // Timestamp
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Compound indexes
ticketMessageSchema.index({ ticketId: 1, createdAt: 1 });
ticketMessageSchema.index({ ticketId: 1, readByUser: 1 });
ticketMessageSchema.index({ ticketId: 1, readByAdmin: 1 });

/**
 * Get messages for a ticket with pagination
 */
ticketMessageSchema.statics.getForTicket = async function(ticketId, options = {}) {
  const { 
    page = 1, 
    limit = 50,
    beforeDate = null 
  } = options;
  
  const skip = (page - 1) * limit;
  const query = { ticketId };
  
  if (beforeDate) {
    query.createdAt = { $lt: new Date(beforeDate) };
  }
  
  const [messages, total] = await Promise.all([
    this.find(query)
      .populate('senderId', 'email displayName selectedIcon selectedIconId profilePicture roles')
      .sort({ createdAt: 1 }) // Oldest first for chat display
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(query)
  ]);
  
  return {
    messages,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  };
};

/**
 * Get new messages since a timestamp
 */
ticketMessageSchema.statics.getNewMessages = async function(ticketId, sinceDate) {
  return this.find({
    ticketId,
    createdAt: { $gt: new Date(sinceDate) }
  })
    .populate('senderId', 'email displayName selectedIcon selectedIconId profilePicture roles')
    .sort({ createdAt: 1 })
    .lean();
};

/**
 * Mark messages as read by user
 */
ticketMessageSchema.statics.markAsReadByUser = async function(ticketId) {
  const result = await this.updateMany(
    { ticketId, readByUser: false, senderRole: { $ne: SENDER_ROLE.USER } },
    { $set: { readByUser: true } }
  );
  
  // Update ticket unread count
  const Ticket = mongoose.model('Ticket');
  await Ticket.findByIdAndUpdate(ticketId, { unreadCountUser: 0 });
  
  return result.modifiedCount;
};

/**
 * Mark messages as read by admin
 */
ticketMessageSchema.statics.markAsReadByAdmin = async function(ticketId) {
  const result = await this.updateMany(
    { ticketId, readByAdmin: false, senderRole: SENDER_ROLE.USER },
    { $set: { readByAdmin: true } }
  );
  
  // Update ticket unread count
  const Ticket = mongoose.model('Ticket');
  await Ticket.findByIdAndUpdate(ticketId, { unreadCountAdmin: 0 });
  
  return result.modifiedCount;
};

/**
 * Create a message and update ticket
 */
ticketMessageSchema.statics.createMessage = async function(ticketId, senderId, senderRole, content, isSystem = false) {
  const Ticket = mongoose.model('Ticket');
  
  // Create the message
  const message = new this({
    ticketId,
    senderId: isSystem ? null : senderId,
    senderRole,
    content,
    isSystemMessage: isSystem,
    readByUser: senderRole === SENDER_ROLE.USER,
    readByAdmin: senderRole !== SENDER_ROLE.USER
  });
  
  await message.save();
  
  // Update ticket
  const updateData = {
    lastMessageAt: new Date(),
    lastMessagePreview: content.substring(0, 100)
  };
  
  // Increment unread count for the other party
  if (senderRole === SENDER_ROLE.USER) {
    updateData.$inc = { unreadCountAdmin: 1 };
  } else if (!isSystem) {
    updateData.$inc = { unreadCountUser: 1 };
  }
  
  await Ticket.findByIdAndUpdate(ticketId, updateData);
  
  // Populate sender info before returning
  await message.populate('senderId', 'email displayName selectedIcon selectedIconId profilePicture roles');
  
  return message;
};

/**
 * Create a system message
 */
ticketMessageSchema.statics.createSystemMessage = async function(ticketId, content) {
  return this.createMessage(ticketId, null, SENDER_ROLE.SYSTEM, content, true);
};

/**
 * Delete all messages for a ticket
 */
ticketMessageSchema.statics.deleteForTicket = async function(ticketId) {
  const result = await this.deleteMany({ ticketId });
  return result.deletedCount;
};

/**
 * Count unread messages for user in a ticket
 */
ticketMessageSchema.statics.countUnreadForUser = async function(ticketId) {
  return this.countDocuments({
    ticketId,
    readByUser: false,
    senderRole: { $ne: SENDER_ROLE.USER }
  });
};

/**
 * Count unread messages for admin in a ticket
 */
ticketMessageSchema.statics.countUnreadForAdmin = async function(ticketId) {
  return this.countDocuments({
    ticketId,
    readByAdmin: false,
    senderRole: SENDER_ROLE.USER
  });
};

const TicketMessage = mongoose.model('TicketMessage', ticketMessageSchema);

module.exports = TicketMessage;
module.exports.SENDER_ROLE = SENDER_ROLE;
