const Ticket = require('../models/Ticket');
const TicketMessage = require('../models/TicketMessage');
const User = require('../models/User');
const SystemSettings = require('../models/SystemSettings');
const Notification = require('../models/Notification');
const AdminActivity = require('../models/AdminActivity');
const { TICKET_STATUS, TICKET_PRIORITY, TICKET_CATEGORY } = require('../models/Ticket');
const { SENDER_ROLE } = require('../models/TicketMessage');
const { NOTIFICATION_CODES } = require('../models/Notification');
const { 
  validateMessageContent, 
  validateTicketSubject, 
  hasSuspiciousPatterns 
} = require('../utils/sanitize');

/**
 * Get support settings from SystemSettings
 */
async function getSupportSettings() {
  const settings = await SystemSettings.getSettings();
  return {
    enabled: settings.supportEnabled,
    minBalance: settings.supportMinBalance,
    maxTicketsPerMonth: settings.supportMaxTicketsPerMonth,
    revivalDays: settings.supportTicketRevivalDays,
    maxMessageLength: settings.supportMaxMessageLength,
    maxSubjectLength: settings.supportMaxSubjectLength
  };
}

/**
 * Check if user can create tickets (balance and limit checks)
 */
async function canUserCreateTicket(userId, settings) {
  const user = await User.findById(userId);
  if (!user) {
    return { allowed: false, reason: 'User not found' };
  }
  
  // Check balance requirement
  const balance = await user.calculateBalance();
  if (settings.minBalance > 0 && balance < settings.minBalance) {
    return { 
      allowed: false, 
      reason: `Minimum balance of $${settings.minBalance.toFixed(2)} required to create tickets. Your balance: $${balance.toFixed(2)}` 
    };
  }
  
  // Check monthly ticket limit
  const ticketsThisMonth = await Ticket.countUserTicketsThisMonth(userId);
  if (ticketsThisMonth >= settings.maxTicketsPerMonth) {
    return { 
      allowed: false, 
      reason: `Monthly ticket limit reached (${settings.maxTicketsPerMonth} tickets per month)` 
    };
  }
  
  return { allowed: true, reason: null, balance, ticketsThisMonth };
}

/**
 * Determine sender role based on user roles
 */
function getSenderRole(user) {
  if (user.roles.includes('owner')) return SENDER_ROLE.OWNER;
  if (user.roles.includes('admin')) return SENDER_ROLE.ADMIN;
  return SENDER_ROLE.USER;
}

/**
 * Check if user is admin or owner
 */
function isAdminOrOwner(user) {
  return user.roles.includes('owner') || (user.roles.includes('admin') && user.adminActive !== false);
}

/**
 * Process ticket statuses before returning (auto-archive check)
 */
async function processTicketStatuses(tickets, revivalDays) {
  const now = new Date();
  const cutoffDate = new Date(now.getTime() - revivalDays * 24 * 60 * 60 * 1000);
  
  for (const ticket of tickets) {
    if (ticket.status === TICKET_STATUS.CLOSED && ticket.closedAt) {
      const closedDate = new Date(ticket.closedAt);
      if (closedDate <= cutoffDate) {
        ticket.status = TICKET_STATUS.ARCHIVED;
        ticket.archivedAt = now;
        // Update in database
        await Ticket.findByIdAndUpdate(ticket._id, {
          status: TICKET_STATUS.ARCHIVED,
          archivedAt: now
        });
      }
    }
  }
  
  return tickets;
}

// ============ CONTROLLER METHODS ============

/**
 * Get tickets for current user or all tickets for admin
 */
exports.getTickets = async (req, res) => {
  try {
    const settings = await getSupportSettings();
    if (!settings.enabled) {
      return res.status(503).json({ error: 'Support system is currently disabled' });
    }
    
    const { page = 1, limit = 20, status, category, sortBy = 'lastMessageAt', sortOrder = -1, search = '' } = req.query;
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    let result;
    if (isAdmin) {
      // Admin sees all tickets (with private ticket filtering)
      result = await Ticket.getAllForAdmin({
        page: parseInt(page),
        limit: Math.min(parseInt(limit), 50),
        status: status || null,
        category: category || null,
        sortBy,
        sortOrder: parseInt(sortOrder),
        search,
        requestingUser: user // Pass user for private ticket visibility
      });
    } else {
      // User sees only their tickets
      result = await Ticket.getForUser(user._id, {
        page: parseInt(page),
        limit: Math.min(parseInt(limit), 50),
        status: status || null,
        sortBy,
        sortOrder: parseInt(sortOrder)
      });
    }
    
    // Process ticket statuses (auto-archive)
    result.tickets = await processTicketStatuses(result.tickets, settings.revivalDays);
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Failed to fetch tickets' });
  }
};

/**
 * Get single ticket with messages
 */
exports.getTicket = async (req, res) => {
  try {
    const settings = await getSupportSettings();
    if (!settings.enabled) {
      return res.status(503).json({ error: 'Support system is currently disabled' });
    }
    
    const { id } = req.params;
    const { messagePage = 1, messageLimit = 50 } = req.query;
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    // Find ticket
    let ticket = await Ticket.findById(id)
      .populate('userId', 'email displayName selectedIcon selectedIconId profilePicture')
      .populate('assignedTo', 'email displayName');
    
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Check access
    if (!isAdmin && ticket.userId._id.toString() !== user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Process status (auto-archive check)
    await ticket.processStatus(settings.revivalDays);
    
    // Get messages
    const messagesResult = await TicketMessage.getForTicket(id, {
      page: parseInt(messagePage),
      limit: Math.min(parseInt(messageLimit), 100)
    });
    
    // Mark messages as read and update ticket unread count
    if (isAdmin) {
      await TicketMessage.markAsReadByAdmin(id);
      await Ticket.findByIdAndUpdate(id, { unreadCountAdmin: 0 });
    } else {
      await TicketMessage.markAsReadByUser(id);
      await Ticket.findByIdAndUpdate(id, { unreadCountUser: 0 });
    }
    
    res.json({
      ticket: ticket.toObject(),
      messages: messagesResult.messages,
      pagination: messagesResult.pagination,
      settings: {
        maxMessageLength: settings.maxMessageLength,
        revivalDays: settings.revivalDays
      }
    });
  } catch (error) {
    console.error('Error fetching ticket:', error);
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
};

/**
 * Create new ticket
 * Supports multiple userIds for creating separate tickets for each user
 */
exports.createTicket = async (req, res) => {
  try {
    const settings = await getSupportSettings();
    if (!settings.enabled) {
      return res.status(503).json({ error: 'Support system is currently disabled' });
    }
    
    const { 
      subject, 
      message, 
      priority = 'normal', 
      category = 'other', 
      userId: targetUserId,
      userIds: targetUserIds, // Support multiple users
      // Support both single and multiple tagged items
      taggedInvoiceId,
      taggedInvoiceNumber,
      taggedInvoiceIds,
      taggedInvoiceNumbers,
      taggedSubscriptionId,
      taggedProductName,
      taggedSubscriptionIds,
      taggedProductNames
    } = req.body;
    const user = req.user;
    const isOwner = user.roles.includes('owner');
    const isAdmin = isAdminOrOwner(user);
    const isActiveAdmin = user.roles.includes('admin') && user.adminActive !== false;
    
    // Validate subject
    const subjectValidation = validateTicketSubject(subject, settings.maxSubjectLength);
    if (!subjectValidation.valid) {
      return res.status(400).json({ error: subjectValidation.error });
    }
    
    // Validate message
    const messageValidation = validateMessageContent(message, settings.maxMessageLength);
    if (!messageValidation.valid) {
      return res.status(400).json({ error: messageValidation.error });
    }
    
    // Log suspicious content
    if (hasSuspiciousPatterns(subject) || hasSuspiciousPatterns(message)) {
      console.warn(`[Support] Suspicious content detected from user ${user._id}: ${subject}`);
    }
    
    // Collect target user IDs (support both single and multiple)
    let targetIds = [];
    if (targetUserIds && Array.isArray(targetUserIds) && targetUserIds.length > 0) {
      targetIds = targetUserIds;
    } else if (targetUserId) {
      targetIds = [targetUserId];
    }
    
    // If admin/owner is creating tickets for users
    if (isAdmin && targetIds.length > 0) {
      // Inactive admins cannot create tickets for others
      if (!isOwner && !isActiveAdmin) {
        return res.status(403).json({ 
          error: 'Your admin access is currently disabled. You cannot create tickets for other users.',
          code: 'ADMIN_INACTIVE'
        });
      }
      
      // Validate all target users
      const targetUsers = await User.find({ _id: { $in: targetIds } });
      if (targetUsers.length !== targetIds.length) {
        return res.status(404).json({ error: 'One or more target users not found' });
      }
      
      // Check restrictions for non-owner admins
      if (isActiveAdmin && !isOwner) {
        for (const targetUser of targetUsers) {
          // Admins cannot create tickets for other admins or owner
          if (targetUser.roles.includes('owner') || targetUser.roles.includes('admin')) {
            return res.status(403).json({ 
              error: 'Admins cannot create tickets for other admins or the owner. Only regular users are allowed.' 
            });
          }
        }
      }
      
      // Create separate tickets for each user
      const createdTickets = [];
      const senderRole = getSenderRole(user);
      
      for (const targetId of targetIds) {
        const targetUser = targetUsers.find(u => u._id.toString() === targetId.toString());
        
        // Create ticket with support for multiple tagged items
        const ticket = new Ticket({
          userId: targetId,
          createdByAdminId: user._id, // Track who created it
          subject: subjectValidation.subject,
          priority: Object.values(TICKET_PRIORITY).includes(priority) ? priority : TICKET_PRIORITY.NORMAL,
          category: Object.values(TICKET_CATEGORY).includes(category) ? category : TICKET_CATEGORY.OTHER,
          lastMessagePreview: messageValidation.content.substring(0, 100),
          // Multiple tagged items (arrays)
          taggedInvoiceIds: taggedInvoiceIds || (taggedInvoiceId ? [taggedInvoiceId] : []),
          taggedInvoiceNumbers: taggedInvoiceNumbers || (taggedInvoiceNumber ? [taggedInvoiceNumber] : []),
          taggedSubscriptionIds: taggedSubscriptionIds || (taggedSubscriptionId ? [taggedSubscriptionId] : []),
          taggedProductNames: taggedProductNames || (taggedProductName ? [taggedProductName] : []),
          // Legacy single fields for backward compatibility
          taggedInvoiceId: taggedInvoiceId || (taggedInvoiceIds && taggedInvoiceIds[0]) || null,
          taggedInvoiceNumber: taggedInvoiceNumber || (taggedInvoiceNumbers && taggedInvoiceNumbers[0]) || null,
          taggedSubscriptionId: taggedSubscriptionId || (taggedSubscriptionIds && taggedSubscriptionIds[0]) || null,
          taggedProductName: taggedProductName || (taggedProductNames && taggedProductNames[0]) || null
        });
        
        await ticket.save();
        
        // Create initial message
        await TicketMessage.createMessage(
          ticket._id,
          user._id,
          senderRole,
          messageValidation.content
        );
        
        // Create notification for the target user
        await Notification.createNotification(targetId, NOTIFICATION_CODES.TICKET_CREATED, {
          link: `/dashboard/support/${ticket._id}`,
          data: { 
            ticketId: ticket._id.toString(), 
            subject: subjectValidation.subject,
            createdBy: user.displayName || user.email
          }
        });
        
        await ticket.populate('userId', 'email displayName');
        createdTickets.push(ticket.toObject());
        
        // Log admin activity
        await AdminActivity.log({
          adminId: user._id,
          action: 'ticket_created',
          description: `Created ticket for ${targetUser.displayName || targetUser.email}: "${subjectValidation.subject}"`,
          targetType: 'ticket',
          targetId: ticket._id,
          targetName: subjectValidation.subject,
          metadata: {
            userId: targetId,
            userEmail: targetUser.email,
            priority,
            category
          },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
      }
      
      return res.status(201).json({
        message: `${createdTickets.length} ticket(s) created successfully`,
        tickets: createdTickets,
        ticket: createdTickets[0] // For backward compatibility
      });
    }
    
    // Regular user creating ticket for themselves OR admin creating for themselves
    const ticketOwnerId = user._id;
    
    // Check if user can create ticket
    const canCreate = await canUserCreateTicket(ticketOwnerId, settings);
    if (!canCreate.allowed) {
      return res.status(403).json({ error: canCreate.reason });
    }
    
    // Determine if this is a private admin-to-owner ticket
    // Admin creating for themselves = private ticket only visible to owner
    const isPrivateAdminTicket = isActiveAdmin && !isOwner;
    
    // Create ticket with support for multiple tagged items
    const ticket = new Ticket({
      userId: ticketOwnerId,
      subject: subjectValidation.subject,
      priority: Object.values(TICKET_PRIORITY).includes(priority) ? priority : TICKET_PRIORITY.NORMAL,
      category: Object.values(TICKET_CATEGORY).includes(category) ? category : TICKET_CATEGORY.OTHER,
      lastMessagePreview: messageValidation.content.substring(0, 100),
      isPrivateAdminTicket, // Mark as private if admin creates for themselves
      // Multiple tagged items (arrays)
      taggedInvoiceIds: taggedInvoiceIds || (taggedInvoiceId ? [taggedInvoiceId] : []),
      taggedInvoiceNumbers: taggedInvoiceNumbers || (taggedInvoiceNumber ? [taggedInvoiceNumber] : []),
      taggedSubscriptionIds: taggedSubscriptionIds || (taggedSubscriptionId ? [taggedSubscriptionId] : []),
      taggedProductNames: taggedProductNames || (taggedProductName ? [taggedProductName] : []),
      // Legacy single fields for backward compatibility
      taggedInvoiceId: taggedInvoiceId || (taggedInvoiceIds && taggedInvoiceIds[0]) || null,
      taggedInvoiceNumber: taggedInvoiceNumber || (taggedInvoiceNumbers && taggedInvoiceNumbers[0]) || null,
      taggedSubscriptionId: taggedSubscriptionId || (taggedSubscriptionIds && taggedSubscriptionIds[0]) || null,
      taggedProductName: taggedProductName || (taggedProductNames && taggedProductNames[0]) || null
    });
    
    await ticket.save();
    
    // Create initial message
    const senderRole = getSenderRole(user);
    await TicketMessage.createMessage(
      ticket._id,
      user._id,
      senderRole,
      messageValidation.content
    );
    
    // Populate and return
    await ticket.populate('userId', 'email displayName');
    
    // Notify owners about new tickets (especially urgent ones)
    const notifyCode = priority === 'urgent' 
      ? NOTIFICATION_CODES.OWNER_URGENT_TICKET 
      : NOTIFICATION_CODES.OWNER_NEW_TICKET;
    
    // Don't notify owner about their own tickets
    if (!isOwner) {
      Notification.notifyOwners(notifyCode, {
        link: `/dashboard/support/${ticket._id}`,
        data: {
          ticketId: ticket._id.toString(),
          subject: subjectValidation.subject,
          userName: user.displayName || user.email,
          priority
        }
      }).catch(err => console.error('Error notifying owners:', err));
    }
    
    res.status(201).json({
      message: 'Ticket created successfully',
      ticket: ticket.toObject()
    });
  } catch (error) {
    console.error('Error creating ticket:', error);
    res.status(500).json({ error: 'Failed to create ticket' });
  }
};

/**
 * Send message to ticket
 */
exports.sendMessage = async (req, res) => {
  try {
    const settings = await getSupportSettings();
    if (!settings.enabled) {
      return res.status(503).json({ error: 'Support system is currently disabled' });
    }
    
    const { id } = req.params;
    const { content } = req.body;
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    // Find ticket
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Check access
    if (!isAdmin && ticket.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Process status first
    await ticket.processStatus(settings.revivalDays);
    
    // Check if ticket can receive messages
    if (!ticket.canReceiveMessages()) {
      return res.status(400).json({ error: 'This ticket is archived and cannot receive new messages' });
    }
    
    // For non-admins, check balance requirement for sending messages
    if (!isAdmin) {
      const balance = await user.calculateBalance();
      if (settings.minBalance > 0 && balance < settings.minBalance) {
        return res.status(403).json({ 
          error: `Minimum balance of $${settings.minBalance.toFixed(2)} required to send messages` 
        });
      }
    }
    
    // Validate message
    const messageValidation = validateMessageContent(content, settings.maxMessageLength);
    if (!messageValidation.valid) {
      return res.status(400).json({ error: messageValidation.error });
    }
    
    // Log suspicious content
    if (hasSuspiciousPatterns(content)) {
      console.warn(`[Support] Suspicious message content from user ${user._id} in ticket ${id}`);
    }
    
    // If ticket was closed, revive it
    if (ticket.status === TICKET_STATUS.CLOSED) {
      await ticket.revive();
      // Add system message about revival
      await TicketMessage.createSystemMessage(
        ticket._id,
        'Ticket has been reopened due to new message.'
      );
    }
    
    // Create message
    const senderRole = getSenderRole(user);
    const message = await TicketMessage.createMessage(
      ticket._id,
      user._id,
      senderRole,
      messageValidation.content
    );
    
    res.status(201).json({
      message: 'Message sent successfully',
      ticketMessage: message.toObject()
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

/**
 * Close ticket (admin/owner only)
 */
exports.closeTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    
    if (!isAdminOrOwner(user)) {
      return res.status(403).json({ error: 'Only admins can close tickets' });
    }
    
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    if (ticket.status === TICKET_STATUS.ARCHIVED) {
      return res.status(400).json({ error: 'Ticket is already archived' });
    }
    
    if (ticket.status === TICKET_STATUS.CLOSED) {
      return res.status(400).json({ error: 'Ticket is already closed' });
    }
    
    // Close ticket
    await ticket.closeTicket();
    
    // Add system message
    await TicketMessage.createSystemMessage(
      ticket._id,
      `Ticket closed by ${user.displayName || user.email}.`
    );
    
    // Notify ticket owner
    await Notification.createNotification(ticket.userId, NOTIFICATION_CODES.TICKET_CLOSED, {
      link: '/dashboard/support',
      data: { ticketId: ticket._id.toString(), subject: ticket.subject }
    });
    
    // Log admin activity
    await AdminActivity.log({
      adminId: user._id,
      action: 'ticket_closed',
      description: `Closed ticket: "${ticket.subject}"`,
      targetType: 'ticket',
      targetId: ticket._id,
      targetName: ticket.subject,
      metadata: {
        userId: ticket.userId,
        previousStatus: 'open'
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json({ message: 'Ticket closed successfully', ticket: ticket.toObject() });
  } catch (error) {
    console.error('Error closing ticket:', error);
    res.status(500).json({ error: 'Failed to close ticket' });
  }
};

/**
 * Delete ticket (owner only)
 */
exports.deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    
    if (!user.roles.includes('owner')) {
      return res.status(403).json({ error: 'Only the owner can delete tickets' });
    }
    
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Store ticket info before deletion for logging
    const ticketSubject = ticket.subject;
    const ticketUserId = ticket.userId;
    
    // Delete all messages first
    await TicketMessage.deleteForTicket(id);
    
    // Delete ticket
    await Ticket.findByIdAndDelete(id);
    
    // Log admin activity
    await AdminActivity.log({
      adminId: user._id,
      action: 'ticket_deleted',
      description: `Deleted ticket: "${ticketSubject}"`,
      targetType: 'ticket',
      targetId: id,
      targetName: ticketSubject,
      metadata: {
        userId: ticketUserId
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    res.json({ message: 'Ticket and all messages deleted successfully' });
  } catch (error) {
    console.error('Error deleting ticket:', error);
    res.status(500).json({ error: 'Failed to delete ticket' });
  }
};

/**
 * Get unread count for current user
 */
exports.getUnreadCount = async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    let unreadCount;
    if (isAdmin) {
      unreadCount = await Ticket.getUnreadCountForAdmin();
    } else {
      unreadCount = await Ticket.getUnreadCountForUser(user._id);
    }
    
    res.json({ unreadCount });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
};

/**
 * Get new messages since timestamp (for polling)
 */
exports.getNewMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const { since } = req.query;
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Check access
    if (!isAdmin && ticket.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const messages = await TicketMessage.getNewMessages(id, since || new Date(0));
    
    // Mark as read and update ticket unread count
    if (isAdmin) {
      await TicketMessage.markAsReadByAdmin(id);
      await Ticket.findByIdAndUpdate(id, { unreadCountAdmin: 0 });
    } else {
      await TicketMessage.markAsReadByUser(id);
      await Ticket.findByIdAndUpdate(id, { unreadCountUser: 0 });
    }
    
    res.json({ messages, ticketStatus: ticket.status });
  } catch (error) {
    console.error('Error fetching new messages:', error);
    res.status(500).json({ error: 'Failed to fetch new messages' });
  }
};

/**
 * Get support access status for current user
 */
exports.getAccessStatus = async (req, res) => {
  try {
    const settings = await getSupportSettings();
    const user = req.user;
    const isAdmin = isAdminOrOwner(user);
    
    if (!settings.enabled) {
      return res.json({
        enabled: false,
        canCreateTicket: false,
        reason: 'Support system is currently disabled',
        isAdmin
      });
    }
    
    if (isAdmin) {
      return res.json({
        enabled: true,
        canCreateTicket: true,
        isAdmin: true,
        settings: {
          maxMessageLength: settings.maxMessageLength,
          maxSubjectLength: settings.maxSubjectLength
        }
      });
    }
    
    const canCreate = await canUserCreateTicket(user._id, settings);
    
    res.json({
      enabled: true,
      canCreateTicket: canCreate.allowed,
      reason: canCreate.reason,
      balance: canCreate.balance,
      ticketsThisMonth: canCreate.ticketsThisMonth,
      maxTicketsPerMonth: settings.maxTicketsPerMonth,
      minBalance: settings.minBalance,
      isAdmin: false,
      settings: {
        maxMessageLength: settings.maxMessageLength,
        maxSubjectLength: settings.maxSubjectLength
      }
    });
  } catch (error) {
    console.error('Error fetching access status:', error);
    res.status(500).json({ error: 'Failed to fetch access status' });
  }
};

/**
 * Search users for admin ticket creation
 */
exports.searchUsers = async (req, res) => {
  try {
    const user = req.user;
    
    if (!isAdminOrOwner(user)) {
      return res.status(403).json({ error: 'Only admins can search users' });
    }
    
    const { q = '', limit = 10 } = req.query;
    
    if (!q || q.length < 2) {
      return res.json({ users: [] });
    }
    
    const searchRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    
    const users = await User.find({
      $or: [
        { email: searchRegex },
        { displayName: searchRegex }
      ],
      isActive: true
    })
    .select('_id email displayName')
    .limit(Math.min(parseInt(limit), 20))
    .lean();
    
    res.json({ users });
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
};

/**
 * Get ticket categories
 */
exports.getCategories = async (req, res) => {
  try {
    res.json({ 
      categories: Object.values(TICKET_CATEGORY).map(cat => ({
        value: cat,
        label: cat.charAt(0).toUpperCase() + cat.slice(1)
      }))
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
};

module.exports = exports;
