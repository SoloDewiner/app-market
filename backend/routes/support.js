const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const { authenticateToken, requireActiveAdmin, requireOwner } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// === READ-ONLY ROUTES (accessible by inactive admins) ===

// Get support access status for current user
router.get('/access-status', supportController.getAccessStatus);

// Get unread message count
router.get('/unread-count', supportController.getUnreadCount);

// Get ticket categories
router.get('/categories', supportController.getCategories);

// Search users (admin only - read operation)
router.get('/users/search', supportController.searchUsers);

// Get all tickets (user sees own, admin sees all)
router.get('/tickets', supportController.getTickets);

// Get single ticket with messages
router.get('/tickets/:id', supportController.getTicket);

// Get new messages since timestamp (for polling)
router.get('/tickets/:id/messages/new', supportController.getNewMessages);

// === WRITE ROUTES (require active admin for admin actions) ===

// Create new ticket (users can always create, admins need active status to create for others)
router.post('/tickets', supportController.createTicket);

// Send message to ticket (users can always send to their tickets)
router.post('/tickets/:id/messages', supportController.sendMessage);

// Close ticket (admin/owner only - requires active admin)
router.put('/tickets/:id/close', requireActiveAdmin, supportController.closeTicket);

// Delete ticket (owner only)
router.delete('/tickets/:id', requireOwner, supportController.deleteTicket);

module.exports = router;
