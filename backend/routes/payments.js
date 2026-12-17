const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/auth');

// Public routes (webhook must be public for Plisio to call it)
router.post('/webhook', paymentController.handleWebhook);

// Protected routes (require authentication)
router.use(authenticateToken);

// Get user balance
router.get('/balance', paymentController.getBalance);

// Calculate fee for adding funds
router.get('/calculate-fee', paymentController.calculateFee);

// Create new invoice
router.post('/create-invoice', paymentController.createInvoice);

// Get payment history with pagination and search
router.get('/history', paymentController.getPaymentHistory);

// Get payment statistics
router.get('/stats', paymentController.getPaymentStats);

// Get supported cryptocurrencies
router.get('/currencies', paymentController.getSupportedCurrencies);

// Get single payment details
router.get('/:id', paymentController.getPaymentDetails);

// Cancel pending invoice
router.post('/:id/cancel', paymentController.cancelInvoice);

// Download receipt
router.get('/:id/receipt', paymentController.downloadReceipt);

// Admin route to expire old invoices (can be called by cron job)
router.post('/admin/expire-invoices', paymentController.expireOldInvoices);

// Owner route to add balance to a user (gift)
router.post('/admin/add-balance', paymentController.addUserBalance);

// Debug route to check pending invoices
router.get('/debug/pending-invoices', async (req, res) => {
  try {
    const Payment = require('../models/Payment');
    const userId = req.user.id;
    
    // Get all pending invoices for the user
    const pendingInvoices = await Payment.find({
      userId,
      status: { $in: ['new', 'pending', 'pending_internal'] }
    });
    
    const now = new Date();
    
    res.json({
      currentTime: now.toISOString(),
      totalPending: pendingInvoices.length,
      invoices: pendingInvoices.map(inv => ({
        id: inv._id,
        status: inv.status,
        createdAt: inv.createdAt,
        expireAt: inv.expireAt,
        isExpired: inv.expireAt ? now > new Date(inv.expireAt) : false,
        daysOld: inv.createdAt ? Math.floor((now - new Date(inv.createdAt)) / (1000 * 60 * 60 * 24)) : null
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
